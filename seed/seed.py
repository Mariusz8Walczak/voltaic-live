"""Idempotent catalog seed for Voltaic Supply, through the Saleor GraphQL API only (no Django shell, no SQL).

Reads seed/catalog.json (built by build_catalog.py) and images from seed/images/. Every object is looked up first
(channel/category/attribute/product type by slug, warehouse/shipping zone/promotion by name, products by
externalReference) and only created when missing, so a second run reports "0 created" and changes nothing.

Env: SALEOR_API_URL (default http://localhost:8000/graphql/), SALEOR_ADMIN_EMAIL, SALEOR_ADMIN_PASSWORD.
Run:  docker compose run --rm seed     or     python seed/seed.py   (pip install httpx)
"""
from __future__ import annotations

import json
import mimetypes
import os
import sys
from pathlib import Path
from typing import Any

import httpx

HERE = Path(__file__).parent
API = os.environ.get("SALEOR_API_URL", "http://localhost:8000/graphql/")
CATALOG = json.loads((HERE / "catalog.json").read_text(encoding="utf-8"))

created: list[str] = []
existing = 0


class SaleorError(RuntimeError):
    pass


class Client:
    def __init__(self, url: str) -> None:
        self.url = url
        self.http = httpx.Client(timeout=120)
        self.token: str | None = None

    def _headers(self) -> dict[str, str]:
        h = {"Authorization": f"Bearer {self.token}"} if self.token else {}
        # Production: direct call to the API container while Saleor's PUBLIC_URL is https (see docker-compose.prod.yml).
        if os.environ.get("SALEOR_FORWARDED_PROTO"):
            h["X-Forwarded-Proto"] = os.environ["SALEOR_FORWARDED_PROTO"]
        return h

    def gql(self, query: str, variables: dict[str, Any] | None = None) -> dict[str, Any]:
        r = self.http.post(self.url, json={"query": query, "variables": variables or {}}, headers=self._headers())
        return self._result(r)

    def upload(self, query: str, variables: dict[str, Any], var_path: str, file: Path) -> dict[str, Any]:
        """GraphQL multipart request (Saleor supports the graphql-multipart-request-spec)."""
        ops = json.dumps({"query": query, "variables": variables})
        mapping = json.dumps({"0": [f"variables.{var_path}"]})
        mime = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        with file.open("rb") as fh:
            r = self.http.post(self.url, data={"operations": ops, "map": mapping}, files={"0": (file.name, fh, mime)}, headers=self._headers())
        return self._result(r)

    @staticmethod
    def _result(r: httpx.Response) -> dict[str, Any]:
        if r.status_code >= 400 and "application/json" not in r.headers.get("content-type", ""):
            raise SaleorError(f"HTTP {r.status_code}: {r.text[:300]}")
        body = r.json()
        if body.get("errors"):
            raise SaleorError(json.dumps(body["errors"])[:1500])
        data = body["data"]
        # Mutation payloads carry their own `errors` list.
        for value in data.values():
            if isinstance(value, dict) and value.get("errors"):
                raise SaleorError(json.dumps(value["errors"]))
        return data


def note_created(kind: str, name: str) -> None:
    created.append(f"{kind}: {name}")
    print(f"  + {kind} {name}")


def note_existing() -> None:
    global existing
    existing += 1


def editorjs(text: str) -> str:
    return json.dumps({"time": 0, "blocks": [{"id": "p1", "type": "paragraph", "data": {"text": text}}], "version": "2.24.3"})


# ---------------------------------------------------------------- channel, warehouse, shipping


def ensure_channel(c: Client) -> str:
    spec = CATALOG["channel"]
    ch = c.gql("query($s:String){ channel(slug:$s){ id currencyCode name } }", {"s": spec["slug"]})["channel"]
    if ch is None:
        ch = c.gql(
            """mutation($i:ChannelCreateInput!){ channelCreate(input:$i){ channel{ id currencyCode name } errors{ field message } } }""",
            {"i": {"name": spec["name"], "slug": spec["slug"], "currencyCode": spec["currencyCode"], "defaultCountry": spec["defaultCountry"]}},
        )["channelCreate"]["channel"]
        note_created("channel", spec["slug"])
    else:
        note_existing()
    if ch["currencyCode"] != spec["currencyCode"]:
        raise SaleorError(f"channel {spec['slug']} uses {ch['currencyCode']}, expected {spec['currencyCode']}")
    # Transaction flow: orders are paid through the payments app (transactionInitialize/Process); no unpaid orders.
    # Settings are declarative, so re-applying them is a no-op.
    c.gql(
        """mutation($id:ID!,$i:ChannelUpdateInput!){ channelUpdate(id:$id,input:$i){ errors{ field message } } }""",
        {"id": ch["id"], "i": {
            "name": spec["name"], "defaultCountry": spec["defaultCountry"],
            "orderSettings": {"markAsPaidStrategy": "TRANSACTION_FLOW", "allowUnpaidOrders": False, "automaticallyConfirmAllNewOrders": True},
            "paymentSettings": {"defaultTransactionFlowStrategy": "CHARGE"},
            "checkoutSettings": {"useLegacyErrorFlow": False},
        }},
    )
    return ch["id"]


def ensure_taxes(c: Client, channel_id: str) -> None:
    """US demo: shelf prices are net and no sales tax is charged (documented in README; a tax app is NEXT)."""
    cfgs = c.gql("{ taxConfigurations(first:20){ edges{ node{ id channel{ id } chargeTaxes pricesEnteredWithTax } } } }")["taxConfigurations"]["edges"]
    for e in cfgs:
        n = e["node"]
        if n["channel"]["id"] == channel_id and (n["chargeTaxes"] or n["pricesEnteredWithTax"]):
            c.gql(
                "mutation($id:ID!,$i:TaxConfigurationUpdateInput!){ taxConfigurationUpdate(id:$id,input:$i){ errors{ field message } } }",
                {"id": n["id"], "i": {"chargeTaxes": False, "pricesEnteredWithTax": False, "displayGrossPrices": False}},
            )
            note_created("tax configuration", "no sales tax (demo)")


def ensure_warehouse(c: Client, channel_id: str) -> str:
    spec = CATALOG["warehouse"]
    edges = c.gql("query($s:String){ warehouses(first:5, filter:{search:$s}){ edges{ node{ id slug } } } }", {"s": spec["name"]})["warehouses"]["edges"]
    wh = next((e["node"] for e in edges if e["node"]["slug"] == spec["slug"]), None)
    if wh is None:
        wh = c.gql(
            "mutation($i:WarehouseCreateInput!){ createWarehouse(input:$i){ warehouse{ id slug } errors{ field message } } }",
            {"i": {"name": spec["name"], "slug": spec["slug"], "email": "warehouse@voltaic.test", "address": spec["address"]}},
        )["createWarehouse"]["warehouse"]
        note_created("warehouse", spec["slug"])
    else:
        note_existing()
    linked = c.gql("query($id:ID!){ channel(id:$id){ warehouses{ id } } }", {"id": channel_id})["channel"]["warehouses"]
    if wh["id"] not in {w["id"] for w in linked}:
        c.gql("mutation($id:ID!,$w:[ID!]){ channelUpdate(id:$id,input:{addWarehouses:$w}){ errors{ field message } } }", {"id": channel_id, "w": [wh["id"]]})
        note_created("channel warehouse link", spec["slug"])
    return wh["id"]


def ensure_shipping(c: Client, channel_id: str, warehouse_id: str) -> None:
    spec = CATALOG["shippingZone"]
    edges = c.gql(
        "query($s:String){ shippingZones(first:20, filter:{search:$s}){ edges{ node{ id name shippingMethods{ id name } } } } }", {"s": spec["name"]}
    )["shippingZones"]["edges"]
    zone = next((e["node"] for e in edges if e["node"]["name"] == spec["name"]), None)
    if zone is None:
        zone = c.gql(
            """mutation($i:ShippingZoneCreateInput!){ shippingZoneCreate(input:$i){ shippingZone{ id name shippingMethods{ id name } } errors{ field message } } }""",
            {"i": {"name": spec["name"], "countries": spec["countries"], "addWarehouses": [warehouse_id], "addChannels": [channel_id]}},
        )["shippingZoneCreate"]["shippingZone"]
        note_created("shipping zone", spec["name"])
    else:
        note_existing()
    have = {m["name"] for m in zone["shippingMethods"]}
    for m in spec["methods"]:
        if m["name"] in have:
            note_existing()
            continue
        method = c.gql(
            """mutation($i:ShippingPriceInput!){ shippingPriceCreate(input:$i){ shippingMethod{ id } errors{ field message } } }""",
            {"i": {"shippingZone": zone["id"], "name": m["name"], "type": "PRICE", "minimumDeliveryDays": m["minDays"], "maximumDeliveryDays": m["maxDays"]}},
        )["shippingPriceCreate"]["shippingMethod"]
        c.gql(
            """mutation($id:ID!,$i:ShippingMethodChannelListingInput!){ shippingMethodChannelListingUpdate(id:$id,input:$i){ errors{ field message } } }""",
            {"id": method["id"], "i": {"addChannels": [{"channelId": channel_id, "price": m["price"]}]}},
        )
        note_created("shipping method", m["name"])


def detach_bootstrap_defaults(c: Client, channel_id: str, warehouse_id: str) -> None:
    """Saleor's migrations create a "Default" shipping zone (free "Default" method) and a "Default Warehouse" linked to
    the default channel. Detach them from our channel so checkout offers only the catalog's methods and stock."""
    spec = CATALOG["shippingZone"]
    zones = c.gql("{ shippingZones(first:50){ edges{ node{ id name channels{ id } } } } }")["shippingZones"]["edges"]
    for z in (e["node"] for e in zones):
        if z["name"] != spec["name"] and channel_id in {ch["id"] for ch in z["channels"]}:
            c.gql("mutation($id:ID!,$ch:[ID!]){ shippingZoneUpdate(id:$id,input:{removeChannels:$ch}){ errors{ field message } } }", {"id": z["id"], "ch": [channel_id]})
            note_created("detached shipping zone", z["name"])
    linked = c.gql("query($id:ID!){ channel(id:$id){ warehouses{ id slug } } }", {"id": channel_id})["channel"]["warehouses"]
    others = [w["id"] for w in linked if w["id"] != warehouse_id]
    if others:
        c.gql("mutation($id:ID!,$w:[ID!]){ channelUpdate(id:$id,input:{removeWarehouses:$w}){ errors{ field message } } }", {"id": channel_id, "w": others})
        note_created("detached warehouses", str(len(others)))


# ---------------------------------------------------------------- attributes, product types, categories


ATTR_FIELDS = "id slug inputType choices(first:100){ edges{ node{ id name slug } } }"


def ensure_attributes(c: Client) -> dict[str, dict[str, Any]]:
    """Returns {slug: {"id", "inputType", "values": {catalog value slug: Saleor value id}}}."""
    out: dict[str, dict[str, Any]] = {}
    for a in CATALOG["attributes"]:
        node = c.gql(f"query($s:String){{ attribute(slug:$s){{ {ATTR_FIELDS} }} }}", {"s": a["slug"]})["attribute"]
        if node is None:
            inp: dict[str, Any] = {
                "name": a["name"], "slug": a["slug"], "type": "PRODUCT_TYPE", "inputType": a["inputType"],
                "valueRequired": False, "visibleInStorefront": True, "filterableInDashboard": True,
            }
            if a.get("values"):
                inp["values"] = [{"name": v["name"], **({"value": v["value"]} if "value" in v else {})} for v in a["values"]]
            node = c.gql(
                f"mutation($i:AttributeCreateInput!){{ attributeCreate(input:$i){{ attribute{{ {ATTR_FIELDS} }} errors{{ field message }} }} }}", {"i": inp}
            )["attributeCreate"]["attribute"]
            note_created("attribute", a["slug"])
        else:
            note_existing()
            have = {e["node"]["name"] for e in node["choices"]["edges"]}
            missing = [v for v in a.get("values", []) if v["name"] not in have]
            if missing:
                node = c.gql(
                    f"mutation($id:ID!,$v:[AttributeValueUpdateInput!]){{ attributeUpdate(id:$id,input:{{addValues:$v}}){{ attribute{{ {ATTR_FIELDS} }} errors{{ field message }} }} }}",
                    {"id": node["id"], "v": [{"name": v["name"], **({"value": v["value"]} if "value" in v else {})} for v in missing]},
                )["attributeUpdate"]["attribute"]
                note_created("attribute values", f"{a['slug']} +{len(missing)}")
        by_name = {e["node"]["name"]: e["node"]["id"] for e in node["choices"]["edges"]}
        out[a["slug"]] = {"id": node["id"], "inputType": node["inputType"], "values": {v["slug"]: by_name[v["name"]] for v in a.get("values", [])}}
    return out


def ensure_product_types(c: Client, attrs: dict[str, dict[str, Any]]) -> dict[str, str]:
    out: dict[str, str] = {}
    for pt in CATALOG["productTypes"]:
        edges = c.gql(
            "query($s:[String!]){ productTypes(first:5, filter:{slugs:$s}){ edges{ node{ id slug productAttributes{ id } assignedVariantAttributes{ attribute{ id } variantSelection } } } } }",
            {"s": [pt["slug"]]},
        )["productTypes"]["edges"]
        node = edges[0]["node"] if edges else None
        if node is None:
            node = c.gql(
                """mutation($i:ProductTypeInput!){ productTypeCreate(input:$i){ productType{ id slug productAttributes{ id } assignedVariantAttributes{ attribute{ id } variantSelection } } errors{ field message } } }""",
                {"i": {
                    "name": pt["name"], "slug": pt["slug"], "kind": "NORMAL", "hasVariants": bool(pt["variantAttributes"]), "isShippingRequired": True,
                    "productAttributes": [attrs[s]["id"] for s in pt["productAttributes"]],
                    "variantAttributes": [attrs[s]["id"] for s in pt["variantAttributes"]],
                }},
            )["productTypeCreate"]["productType"]
            note_created("product type", pt["slug"])
        else:
            note_existing()
        # Variant attributes drive the option picker on the product page.
        for va in node["assignedVariantAttributes"]:
            if not va["variantSelection"]:
                c.gql(
                    "mutation($pt:ID!,$a:ID!){ productAttributeAssignmentUpdate(productTypeId:$pt, operations:[{id:$a, variantSelection:true}]){ errors{ field message } } }",
                    {"pt": node["id"], "a": va["attribute"]["id"]},
                )
                note_created("variant selection", f"{pt['slug']}")
        out[pt["slug"]] = node["id"]
    return out


def ensure_categories(c: Client) -> dict[str, str]:
    out: dict[str, str] = {}
    for cat in CATALOG["categories"]:
        node = c.gql("query($s:String){ category(slug:$s){ id } }", {"s": cat["slug"]})["category"]
        if node is None:
            node = c.gql(
                "mutation($i:CategoryInput!){ categoryCreate(input:$i){ category{ id } errors{ field message } } }",
                {"i": {"name": cat["name"], "slug": cat["slug"], "description": editorjs(cat["description"]),
                       "seo": {"title": f"{cat['name']} — Voltaic Supply", "description": cat["description"]}}},
            )["categoryCreate"]["category"]
            note_created("category", cat["slug"])
        else:
            note_existing()
        # The alt text identifies the image source: a different alt means the catalog switched pictures (re-upload).
        bg = c.gql("query($s:String){ category(slug:$s){ backgroundImage{ url alt } } }", {"s": cat["slug"]})["category"]["backgroundImage"]
        if not bg or bg.get("alt") != cat["imageAlt"]:
            c.upload(
                "mutation($id:ID!,$f:Upload!,$alt:String){ categoryUpdate(id:$id,input:{backgroundImage:$f, backgroundImageAlt:$alt}){ errors{ field message } } }",
                {"id": node["id"], "f": None, "alt": cat["imageAlt"]}, "f", HERE / "images" / cat["image"],
            )
            note_created("category image", cat["slug"])
        out[cat["slug"]] = node["id"]
    return out


# ---------------------------------------------------------------- products


def attribute_input(slug: str, value: Any, attrs: dict[str, dict[str, Any]]) -> dict[str, Any]:
    a = attrs[slug]
    t = a["inputType"]
    if t == "BOOLEAN":
        return {"id": a["id"], "boolean": bool(value)}
    if t == "NUMERIC":
        return {"id": a["id"], "numeric": str(value)}
    if t == "MULTISELECT":
        return {"id": a["id"], "multiselect": [{"id": a["values"][v]} for v in value]}
    if t == "SWATCH":
        return {"id": a["id"], "swatch": {"id": a["values"][value]}}
    return {"id": a["id"], "dropdown": {"id": a["values"][value]}}


def upload_product_media(c: Client, pid: str, p: dict) -> None:
    for img in p["images"]:
        c.upload(
            "mutation($p:ID!,$f:Upload!,$alt:String){ productMediaCreate(input:{product:$p, image:$f, alt:$alt}){ media{ id } errors{ field message } } }",
            {"p": pid, "f": None, "alt": img["alt"]}, "f", HERE / "images" / img["file"],
        )


def sync_product_media(c: Client, pid: str, p: dict) -> None:
    """Existing product: replace its media when the catalog's images changed (compared by ordered alt texts)."""
    media = c.gql("query($id:ID!){ product(id:$id){ media(sortBy:{field:ID, direction:ASC}){ id alt } } }", {"id": pid})["product"]["media"] or []
    if [m["alt"] for m in media] == [i["alt"] for i in p["images"]]:
        return
    if media:
        c.gql("mutation($ids:[ID!]!){ productMediaBulkDelete(ids:$ids){ errors{ field message } } }", {"ids": [m["id"] for m in media]})
    upload_product_media(c, pid, p)
    note_created("product images", p["slug"])


def ensure_products(c: Client, channel_id: str, warehouse_id: str, attrs, types, cats) -> list[str]:
    ids: list[str] = []
    for p in CATALOG["products"]:
        node = c.gql("query($r:String){ product(externalReference:$r){ id } }", {"r": p["ref"]})["product"]
        if node is not None:
            note_existing()
            sync_product_media(c, node["id"], p)
            ids.append(node["id"])
            continue
        metadata = [
            {"key": "summary", "value": p["summary"]},
            {"key": "specs", "value": json.dumps(p["specs"], ensure_ascii=False)},
            {"key": "badges", "value": ",".join(p["badges"])},
        ]
        product = c.gql(
            "mutation($i:ProductCreateInput!){ productCreate(input:$i){ product{ id } errors{ field message } } }",
            {"i": {
                "productType": types[p["productType"]], "category": cats[p["category"]], "name": p["name"], "slug": p["slug"],
                "externalReference": p["ref"], "description": editorjs(p["description"]),
                "attributes": [attribute_input(k, v, attrs) for k, v in p["attrs"].items()],
                "metadata": metadata, "seo": {"title": f"{p['name']} — Voltaic Supply", "description": p["summary"]},
            }},
        )["productCreate"]["product"]
        pid = product["id"]
        c.gql(
            "mutation($id:ID!,$i:ProductChannelListingUpdateInput!){ productChannelListingUpdate(id:$id,input:$i){ errors{ field message } } }",
            {"id": pid, "i": {"updateChannels": [{"channelId": channel_id, "isPublished": True, "visibleInListings": True, "isAvailableForPurchase": True}]}},
        )
        c.gql(
            """mutation($p:ID!,$v:[ProductVariantBulkCreateInput!]!){ productVariantBulkCreate(product:$p, variants:$v){ errors{ field message code } } }""",
            {"p": pid, "v": [{
                "sku": v["sku"], "externalReference": f"{p['ref']}:{v['sku']}", "trackInventory": True,
                "name": " / ".join(str(x) for x in v["attrs"].values()) or p["name"],
                "attributes": [attribute_input(k, val, attrs) for k, val in v["attrs"].items()],
                "stocks": [{"warehouse": warehouse_id, "quantity": v["stock"]}],
                "channelListings": [{"channelId": channel_id, "price": v["price"]}],
            } for v in p["variants"]]},
        )
        upload_product_media(c, pid, p)
        note_created("product", p["slug"])
        ids.append(pid)
    return ids


def ensure_pages(c: Client) -> None:
    """Content pages (about, shipping & returns, terms, privacy, contact) as Saleor Pages of one page type."""
    edges = c.gql("{ pageTypes(first:20){ edges{ node{ id slug } } } }")["pageTypes"]["edges"]
    pt = next((e["node"]["id"] for e in edges if e["node"]["slug"] == "content"), None)
    if pt is None:
        pt = c.gql("mutation{ pageTypeCreate(input:{name:\"Content\", slug:\"content\"}){ pageType{ id } errors{ field message } } }")["pageTypeCreate"]["pageType"]["id"]
        note_created("page type", "content")
    for page in CATALOG["pages"]:
        if c.gql("query($s:String){ page(slug:$s){ id } }", {"s": page["slug"]})["page"]:
            note_existing()
            continue
        blocks = [{"id": f"p{i}", "type": "paragraph", "data": {"text": t}} for i, t in enumerate(page["paragraphs"])]
        c.gql(
            "mutation($i:PageCreateInput!){ pageCreate(input:$i){ page{ id } errors{ field message } } }",
            {"i": {"title": page["title"], "slug": page["slug"], "pageType": pt, "isPublished": True,
                   "content": json.dumps({"time": 0, "blocks": blocks, "version": "2.24.3"})}},
        )
        note_created("page", page["slug"])


def ensure_promotion(c: Client, channel_id: str) -> None:
    """Catalogue promotion: Saleor computes the discounted price and keeps the undiscounted one (shown struck through)."""
    spec = CATALOG["promotion"]
    found = c.gql("query($n:String!){ promotions(first:5, where:{name:{eq:$n}}){ edges{ node{ id } } } }", {"n": spec["name"]})["promotions"]["edges"]
    if found:
        note_existing()
        return
    by_amount: dict[float, list[str]] = {}
    for p in CATALOG["products"]:
        if p.get("sale"):
            pid = c.gql("query($r:String){ product(externalReference:$r){ id } }", {"r": p["ref"]})["product"]["id"]
            by_amount.setdefault(float(p["sale"]), []).append(pid)
    c.gql(
        "mutation($i:PromotionCreateInput!){ promotionCreate(input:$i){ promotion{ id } errors{ field message code } } }",
        {"i": {"name": spec["name"], "type": "CATALOGUE", "description": json.loads(editorjs(spec["description"])),
               "rules": [{"name": f"${amount:g} off", "channels": [channel_id], "rewardValueType": "FIXED", "rewardValue": amount,
                          "cataloguePredicate": {"productPredicate": {"ids": ids}}} for amount, ids in by_amount.items()]}},
    )
    note_created("promotion", spec["name"])


def ensure_featured_collection(c: Client, channel_id: str, product_ids: list[str]) -> None:
    node = c.gql("query($s:String){ collection(slug:$s){ id } }", {"s": "featured"})["collection"]
    if node is not None:
        note_existing()
        return
    featured = [pid for p, pid in zip(CATALOG["products"], product_ids) if "bestseller" in p["badges"] or "new" in p["badges"]]
    node = c.gql(
        "mutation($i:CollectionCreateInput!){ collectionCreate(input:$i){ collection{ id } errors{ field message } } }",
        {"i": {"name": "Featured", "slug": "featured", "products": featured, "description": editorjs("Bestsellers and new arrivals.")}},
    )["collectionCreate"]["collection"]
    c.gql(
        "mutation($id:ID!,$ch:ID!){ collectionChannelListingUpdate(id:$id,input:{addChannels:[{channelId:$ch,isPublished:true}]}){ errors{ field message } } }",
        {"id": node["id"], "ch": channel_id},
    )
    note_created("collection", "featured")


PAYMENTS_MANIFEST_URL = os.environ.get("PAYMENTS_MANIFEST_URL", "http://payments.vlive.internal:8200/api/manifest")
PAYMENTS_APP_ID = os.environ.get("PAYMENTS_APP_ID", "saleor.app.stripe-payments")


def ensure_payments_app(c: Client) -> None:
    """Install the saleor-stripe-payments app from its manifest (Saleor fetches it and POSTs the app token back).
    Installation is asynchronous (Celery); re-running is a no-op once the app exists or an install is pending."""
    apps = c.gql("{ apps(first:50){ edges{ node{ id identifier isActive } } } appsInstallations{ id status appName manifestUrl message } }")
    if any(e["node"]["identifier"] == PAYMENTS_APP_ID for e in apps["apps"]["edges"]):
        note_existing()
        return
    pending = [i for i in apps["appsInstallations"] if i["manifestUrl"] == PAYMENTS_MANIFEST_URL]
    for inst in pending:
        if inst["status"] == "FAILED":
            print(f"  ! previous install failed: {inst['message']} (retrying)")
            c.gql("mutation($id:ID!){ appRetryInstall(id:$id, activateAfterInstallation:true){ errors{ field message } } }", {"id": inst["id"]})
            return
        print(f"  ~ install {inst['status'].lower()}")
        return
    r = c.gql(
        "mutation($i:AppInstallInput!){ appInstall(input:$i){ appInstallation{ id status } errors{ field message code } } }",
        {"i": {"appName": "Stripe payments", "manifestUrl": PAYMENTS_MANIFEST_URL, "activateAfterInstallation": True,
               "permissions": ["HANDLE_PAYMENTS", "MANAGE_ORDERS"]}},
    )["appInstall"]
    if r["errors"]:
        raise SystemExit(f"appInstall failed: {r['errors']}")
    note_created("payments app install", r["appInstallation"]["status"].lower())


def main() -> int:
    email, password = os.environ.get("SALEOR_ADMIN_EMAIL"), os.environ.get("SALEOR_ADMIN_PASSWORD")
    if not email or not password:
        print("SALEOR_ADMIN_EMAIL and SALEOR_ADMIN_PASSWORD are required", file=sys.stderr)
        return 2
    c = Client(API)
    tok = c.gql("mutation($e:String!,$p:String!){ tokenCreate(email:$e,password:$p){ token errors{ field message } } }", {"e": email, "p": password})
    c.token = tok["tokenCreate"]["token"]
    print(f"seeding {API}")
    if "--install-payments-app" in sys.argv[1:]:
        ensure_payments_app(c)
        print(f"done: {len(created)} created, {existing} already present")
        return 0
    channel_id = ensure_channel(c)
    ensure_taxes(c, channel_id)
    warehouse_id = ensure_warehouse(c, channel_id)
    ensure_shipping(c, channel_id, warehouse_id)
    detach_bootstrap_defaults(c, channel_id, warehouse_id)
    attrs = ensure_attributes(c)
    types = ensure_product_types(c, attrs)
    cats = ensure_categories(c)
    product_ids = ensure_products(c, channel_id, warehouse_id, attrs, types, cats)
    ensure_promotion(c, channel_id)
    ensure_pages(c)
    ensure_featured_collection(c, channel_id, product_ids)
    print(f"done: {len(created)} created, {existing} already present")
    return 0


if __name__ == "__main__":
    sys.exit(main())
