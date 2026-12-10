"""Import the CC0 Blender renders from the voltaic-assets folder (read-only) into this repo.

    python seed/import_assets.py [path-to-voltaic-assets]     (default: ../voltaic-assets, or $VOLTAIC_ASSETS)

Copies the images the store uses and records their manifest alt texts in seed/assets.json, which build_catalog.py
prefers over the generated placeholder pictures. Products are matched by the factory mock-catalog id (e01-e12).
Deterministic: the same manifest gives the same files and the same assets.json.
"""
from __future__ import annotations

import json
import os
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else os.environ.get("VOLTAIC_ASSETS", ROOT.parent / "voltaic-assets"))
DEST = ROOT / "seed" / "images" / "assets"
# manifest category slug -> store category slug
CATEGORY_MAP = {"headphones": "headphones", "speakers": "speakers", "chargers": "chargers-cables",
                "hubs-docks": "hubs-docks", "monitors": "monitors", "webcams": "webcams-mics"}


def main() -> int:
    manifest = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("license") != "CC0-1.0":
        print(f"refusing: license is {manifest.get('license')!r}, expected CC0-1.0", file=sys.stderr)
        return 1
    if DEST.exists():
        shutil.rmtree(DEST)
    out: dict = {"source": "voltaic-assets (CC0-1.0, Blender renders)", "generator": manifest.get("generator"),
                 "products": {}, "categories": {}, "hero": None}

    def copy(rel: str) -> str:
        target = DEST / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(SRC / rel, target)
        return f"assets/{rel}"

    for img in manifest["images"]:
        kind = img["kind"]
        if kind in ("main", "alt", "variant"):
            out["products"].setdefault(img["product_id"], []).append(
                {"file": copy(img["file"]), "kind": kind, "variant": img.get("variant"), "alt": img["alt"]})
        elif kind == "category":
            slug = CATEGORY_MAP[img["category"]]
            out["categories"][slug] = {"file": copy(img["file"]), "alt": img["alt"]}
        elif kind == "hero":
            hero = ROOT / "storefront" / "public" / "img" / "hero-wide.webp"
            shutil.copyfile(SRC / img["file"], hero)
            out["hero"] = {"src": "/img/hero-wide.webp", "alt": img["alt"], "width": img["width"], "height": img["height"]}
    order = {"main": 0, "alt": 1, "variant": 2}
    for imgs in out["products"].values():
        imgs.sort(key=lambda i: (order[i["kind"]], i["variant"] or "", i["file"]))
    (ROOT / "seed" / "assets.json").write_text(json.dumps(out, indent=2, ensure_ascii=False, sort_keys=True) + "\n", encoding="utf-8")
    hero_ts = ROOT / "storefront" / "app" / "lib" / "hero-image.json"
    hero_ts.write_text(json.dumps(out["hero"], indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    n = sum(len(v) for v in out["products"].values())
    print(f"imported {n} product images for {len(out['products'])} products, {len(out['categories'])} category images, hero={bool(out['hero'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
