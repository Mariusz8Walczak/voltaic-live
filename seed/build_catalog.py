"""Builds seed/catalog.json - the single catalog definition read by seed.py (Saleor) and render-images.mjs (pictures).

All brands are fictional (Arcwave, Sonvio, Ohmline, Lumora, Kestrel). Prices in USD. Run: python seed/build_catalog.py
"""
import json
import re
from pathlib import Path

HERE = Path(__file__).parent


def slugify(s: str) -> str:
    return re.sub(r"(^-|-$)", "", re.sub(r"[^a-z0-9]+", "-", s.lower()))


CATEGORIES = [
    ("headphones", "Headphones", "Over-ear and in-ear, with ANC, codec and battery life on every card."),
    ("speakers", "Speakers", "Desk and portable speakers with real-world battery figures."),
    ("chargers-cables", "Chargers & cables", "USB-C Power Delivery chargers, power banks and certified cables."),
    ("hubs-docks", "Hubs & docks", "One cable to your laptop: displays, Ethernet and power."),
    ("monitors", "Monitors", "Matte, color-accurate displays with USB-C charging."),
    ("webcams-mics", "Webcams & mics", "Sharp video and clear voice for every call."),
]

CONNECTORS = ["USB-C", "USB-A", "Thunderbolt 4", "HDMI", "DisplayPort", "Ethernet", "SD card", "3.5 mm jack", "Bluetooth 5.3"]
COLORS = [("graphite", "Graphite", "3a3d42"), ("sand", "Sand", "d8cbb4"), ("silver", "Silver", "d5d8dc"),
          ("black", "Black", "1b1d21"), ("navy", "Navy", "1f2d4d"), ("white", "White", "f1f2f4")]
BRANDS = ["Arcwave", "Sonvio", "Ohmline", "Lumora", "Kestrel"]

ATTRIBUTES = [
    {"slug": "brand", "name": "Brand", "inputType": "DROPDOWN", "values": [{"slug": slugify(b), "name": b} for b in BRANDS]},
    {"slug": "anc", "name": "Active noise cancelling", "inputType": "BOOLEAN"},
    {"slug": "battery-life-h", "name": "Battery life (h)", "inputType": "NUMERIC"},
    {"slug": "charger-power-w", "name": "Charging power (W)", "inputType": "NUMERIC"},
    {"slug": "usb-pd", "name": "USB Power Delivery", "inputType": "BOOLEAN"},
    {"slug": "connectors", "name": "Connectors", "inputType": "MULTISELECT", "values": [{"slug": slugify(c), "name": c} for c in CONNECTORS]},
    {"slug": "color", "name": "Color", "inputType": "SWATCH", "values": [{"slug": s, "name": n, "value": f"#{h}"} for s, n, h in COLORS]},
    {"slug": "cable-length", "name": "Length", "inputType": "DROPDOWN", "values": [{"slug": "3ft", "name": "3 ft"}, {"slug": "6ft", "name": "6 ft"}]},
]

PRODUCT_TYPES = [
    {"slug": "audio", "name": "Audio", "productAttributes": ["brand", "anc", "battery-life-h", "connectors"], "variantAttributes": ["color"]},
    {"slug": "audio-wired", "name": "Audio (single variant)", "productAttributes": ["brand", "anc", "battery-life-h", "connectors"], "variantAttributes": []},
    {"slug": "power", "name": "Power", "productAttributes": ["brand", "charger-power-w", "usb-pd", "connectors"], "variantAttributes": ["color"]},
    {"slug": "power-single", "name": "Power (single variant)", "productAttributes": ["brand", "charger-power-w", "usb-pd", "connectors"], "variantAttributes": []},
    {"slug": "cable", "name": "Cable", "productAttributes": ["brand", "charger-power-w", "usb-pd", "connectors"], "variantAttributes": ["cable-length"]},
    {"slug": "desk", "name": "Desk & display", "productAttributes": ["brand", "charger-power-w", "usb-pd", "connectors"], "variantAttributes": []},
]


def P(name, category, ptype, shape, price, summary, specs, attrs, colors=None, lengths=None, sale=None, badges=(), stock=40, description=None):
    slug = slugify(name)
    sku_base = "VS-" + "".join(w[0] for w in name.replace('"', "").split()[:4]).upper()
    variants = []
    if colors:
        for c in colors:
            variants.append({"sku": f"{sku_base}-{c.upper()[:3]}", "attrs": {"color": c}, "price": price, "stock": stock})
    elif lengths:
        for ln, lp in lengths:
            variants.append({"sku": f"{sku_base}-{ln.upper()}", "attrs": {"cable-length": ln}, "price": lp, "stock": stock})
    else:
        variants.append({"sku": sku_base, "attrs": {}, "price": price, "stock": stock})
    first = colors[0] if colors else "graphite"
    second = colors[1] if colors and len(colors) > 1 else first
    images = [
        {"file": f"{slug}-1.jpg", "color": first, "scene": "studio", "alt": f"{name} in {first.capitalize()}, front view on a light background" if colors else f"{name}, front view on a light background"},
        {"file": f"{slug}-2.jpg", "color": second, "scene": "desk", "alt": f"{name} in {second.capitalize()} on a dark desk" if colors else f"{name} on a dark desk"},
    ]
    return {
        "ref": f"voltaic:{slug}", "slug": slug, "name": name, "category": category, "productType": ptype, "shape": shape,
        "summary": summary, "description": description or summary, "specs": specs, "attrs": attrs,
        "variants": variants, "images": images, "sale": sale, "badges": list(badges),
    }


AUDIO_BT = ["usb-c", "bluetooth-5-3"]
PRODUCTS = [
    P("Arcwave Quiet 700 ANC Headphones", "headphones", "audio", "headphones", 299,
      "Over-ear, adaptive ANC, 40-hour battery, multipoint Bluetooth 5.3.",
      [["Type", "Over-ear, closed back"], ["Noise cancelling", "Adaptive ANC, 6 microphones"], ["Codecs", "SBC, AAC, LDAC"], ["Fast charge", "10 min = 5 h"], ["Charger in box", "No (USB-C cable included)"], ["Warranty", "2 years"]],
      {"brand": "arcwave", "anc": True, "battery-life-h": 40, "connectors": AUDIO_BT + ["3-5-mm-jack"]}, colors=["graphite", "sand"], sale=50, badges=["bestseller"],
      description="Adaptive noise cancelling that retunes itself 50 times a second, LDAC for high-resolution streaming and multipoint Bluetooth 5.3 so your laptop and phone stay connected at once. Memory-foam cushions, 254 g, folds flat into the hard case."),
    P("Arcwave Buds Pro", "headphones", "audio", "earbuds", 179,
      "True wireless earbuds with hybrid ANC and a wireless charging case.",
      [["Type", "In-ear, true wireless"], ["Noise cancelling", "Hybrid ANC"], ["Battery with case", "28 h total"], ["Codecs", "SBC, AAC"], ["Water resistance", "IPX4"], ["Charger in box", "No"]],
      {"brand": "arcwave", "anc": True, "battery-life-h": 7, "connectors": AUDIO_BT}, colors=["graphite", "silver"], badges=["new"]),
    P("Arcwave Studio Wired Headphones", "headphones", "audio-wired", "headphones", 129,
      "Open-back reference headphones for mixing and long listening sessions.",
      [["Type", "Over-ear, open back"], ["Impedance", "32 Ω"], ["Cable", "Detachable, 3.5 mm with 6.35 mm adapter"], ["Weight", "290 g"]],
      {"brand": "arcwave", "anc": False, "connectors": ["3-5-mm-jack"]}),
    P("Sonvio Commute ANC Headphones", "headphones", "audio", "headphones", 159,
      "Lightweight ANC headphones with 30 hours of battery for the daily commute.",
      [["Type", "Over-ear, closed back"], ["Noise cancelling", "Feedforward + feedback ANC"], ["Codecs", "SBC, AAC"], ["Weight", "228 g"], ["Warranty", "2 years"]],
      {"brand": "sonvio", "anc": True, "battery-life-h": 30, "connectors": AUDIO_BT}, colors=["black", "navy"]),
    P("Sonvio Sport Buds", "headphones", "audio", "earbuds", 89,
      "Secure-fit earbuds, sweat resistant, 9 hours per charge.",
      [["Type", "In-ear, true wireless, ear hooks"], ["Water resistance", "IP55"], ["Battery with case", "27 h total"], ["Codecs", "SBC, AAC"]],
      {"brand": "sonvio", "anc": False, "battery-life-h": 9, "connectors": AUDIO_BT}, colors=["black", "white"]),
    P("Arcwave Desk Speaker Pair", "speakers", "audio", "speaker-pair", 199,
      "Powered bookshelf speakers with USB-C audio input for your desk.",
      [["Output", "2 × 30 W"], ["Inputs", "USB-C audio, Bluetooth 5.3, 3.5 mm"], ["Size", "6.5 × 4.3 × 5.1 in each"]],
      {"brand": "arcwave", "anc": False, "connectors": AUDIO_BT + ["3-5-mm-jack"]}, colors=["graphite", "sand"], badges=["bestseller"]),
    P("Arcwave Go Portable Speaker", "speakers", "audio", "speaker-portable", 89,
      "Waterproof speaker with a 16-hour battery and USB-C charging.",
      [["Output", "12 W"], ["Water resistance", "IP67"], ["Pairing", "Stereo pair with a second unit"]],
      {"brand": "arcwave", "anc": False, "battery-life-h": 16, "connectors": AUDIO_BT}, colors=["graphite", "sand"]),
    P("Sonvio Boom Mini Speaker", "speakers", "audio", "speaker-portable", 59,
      "Pocket speaker, 12 hours of playback, clips onto a bag.",
      [["Output", "5 W"], ["Water resistance", "IP67"], ["Weight", "240 g"]],
      {"brand": "sonvio", "anc": False, "battery-life-h": 12, "connectors": AUDIO_BT}, colors=["navy", "black"], badges=["new"]),
    P("Ohmline 30W USB-C Charger", "chargers-cables", "power-single", "charger", 25,
      "Compact single-port charger that fast-charges phones and tablets.",
      [["Max output", "30 W"], ["Ports", "1 × USB-C"], ["Standard", "USB PD 3.0, PPS"], ["Plug", "US, foldable"]],
      {"brand": "ohmline", "charger-power-w": 30, "usb-pd": True, "connectors": ["usb-c"]}),
    P("Ohmline 65W USB-C GaN Charger", "chargers-cables", "power", "charger", 49,
      "Two USB-C ports, USB Power Delivery 3.0 and PPS. Charges a laptop and a phone at once.",
      [["Max output", "65 W (single port)"], ["Ports", "2 × USB-C"], ["Standard", "USB PD 3.0, PPS"], ["Plug", "US, foldable"], ["Certification", "UL listed"]],
      {"brand": "ohmline", "charger-power-w": 65, "usb-pd": True, "connectors": ["usb-c"]}, colors=["graphite", "white"], badges=["bestseller"]),
    P("Ohmline 100W USB-C Charger", "chargers-cables", "power-single", "charger-multi", 69,
      "Enough power for a 16-inch laptop, plus three more ports for everything else.",
      [["Max output", "100 W"], ["Ports", "3 × USB-C, 1 × USB-A"], ["Standard", "USB PD 3.0"]],
      {"brand": "ohmline", "charger-power-w": 100, "usb-pd": True, "connectors": ["usb-c", "usb-a"]}, badges=["new"]),
    P("Ohmline USB-C to USB-C Cable 240W", "chargers-cables", "cable", "cable", 19,
      "Braided USB-C cable rated for 240 W charging and USB 2.0 data.",
      [["Power", "Up to 240 W (USB PD 3.1 EPR)"], ["Data", "USB 2.0, 480 Mb/s"], ["Jacket", "Braided nylon"]],
      {"brand": "ohmline", "charger-power-w": 240, "usb-pd": True, "connectors": ["usb-c"]}, lengths=[("3ft", 19), ("6ft", 24)]),
    P("Ohmline 20,000 mAh Power Bank 65W", "chargers-cables", "power-single", "powerbank", 79,
      "Laptop-capable power bank with a live charge display.",
      [["Capacity", "20,000 mAh / 74 Wh (carry-on safe)"], ["Max output", "65 W"], ["Ports", "2 × USB-C, 1 × USB-A"], ["Recharge", "About 2 h at 65 W"]],
      {"brand": "ohmline", "charger-power-w": 65, "usb-pd": True, "connectors": ["usb-c", "usb-a"]}),
    P("Ohmline 8-in-1 USB-C Hub", "hubs-docks", "desk", "hub", 79,
      "4K HDMI, Gigabit Ethernet, SD card and 100 W pass-through charging.",
      [["Video", "HDMI 4K60"], ["Data", "2 × USB-A 10 Gb/s, USB-C data"], ["Network", "Gigabit Ethernet"], ["Pass-through", "Up to 100 W"]],
      {"brand": "ohmline", "charger-power-w": 100, "usb-pd": True, "connectors": ["usb-c", "usb-a", "hdmi", "ethernet", "sd-card"]}),
    P("Ohmline Thunderbolt 4 Dock", "hubs-docks", "desk", "dock", 229,
      "Two 4K displays, 96 W laptop charging and 11 ports from one cable.",
      [["Displays", "2 × 4K60 or 1 × 8K30"], ["Laptop charging", "96 W"], ["Ports", "11"]],
      {"brand": "ohmline", "charger-power-w": 96, "usb-pd": True, "connectors": ["thunderbolt-4", "usb-c", "usb-a", "hdmi", "displayport", "ethernet", "3-5-mm-jack"]}, stock=0),
    P("Lumora 27\" 4K USB-C Monitor", "monitors", "desk", "monitor", 499,
      "Matte 27-inch 4K IPS panel with 90 W USB-C. One cable for display, data and power.",
      [["Panel", "27\" IPS, 3840 × 2160, matte"], ["Color", "99% sRGB, factory calibrated"], ["USB-C", "DisplayPort Alt Mode, 90 W charging"], ["Stand", "Height, tilt, swivel, pivot"]],
      {"brand": "lumora", "charger-power-w": 90, "usb-pd": True, "connectors": ["usb-c", "hdmi", "displayport"]}, sale=50, stock=12),
    P("Lumora 24\" QHD USB-C Monitor", "monitors", "desk", "monitor", 279,
      "Sharp 24-inch QHD screen with 65 W USB-C, sized for a compact desk.",
      [["Panel", "24\" IPS, 2560 × 1440, matte"], ["Refresh rate", "75 Hz"], ["USB-C", "DisplayPort Alt Mode, 65 W charging"]],
      {"brand": "lumora", "charger-power-w": 65, "usb-pd": True, "connectors": ["usb-c", "hdmi"]}, stock=18),
    P("Kestrel 4K Webcam", "webcams-mics", "desk", "webcam", 139,
      "4K sensor, auto light correction and a privacy shutter.",
      [["Resolution", "4K30 / 1080p60"], ["Field of view", "65°–90°, adjustable"], ["Microphones", "Dual, noise reducing"], ["Mount", "Monitor clip + tripod thread"]],
      {"brand": "kestrel", "connectors": ["usb-c"]}, badges=["new"]),
    P("Kestrel 1080p Webcam", "webcams-mics", "desk", "webcam", 69,
      "Full HD webcam with a wide-angle lens and built-in microphone.",
      [["Resolution", "1080p30"], ["Field of view", "78°"], ["Microphone", "Mono"]],
      {"brand": "kestrel", "connectors": ["usb-a"]}),
    P("Kestrel Desk Microphone", "webcams-mics", "desk", "mic", 99,
      "Cardioid USB-C microphone with zero-latency headphone monitoring.",
      [["Pattern", "Cardioid"], ["Resolution", "24-bit / 48 kHz"], ["Outputs", "3.5 mm headphone monitoring"]],
      {"brand": "kestrel", "connectors": ["usb-c", "3-5-mm-jack"]}),
]

# Ids of the same products in the factory mock catalog (fixtures-electronics-en.ts). External artwork keyed by these
# ids (D:/projekty/voltaic-assets/manifest.json, see seed/README.md) replaces the rendered placeholders when present.
MOCK_IDS = {
    "Arcwave Quiet 700 ANC Headphones": "e01", "Arcwave Buds Pro": "e02", "Arcwave Studio Wired Headphones": "e03",
    "Arcwave Desk Speaker Pair": "e04", "Arcwave Go Portable Speaker": "e05", "Ohmline 65W USB-C GaN Charger": "e06",
    "Ohmline 100W USB-C Charger": "e07", "Ohmline USB-C to USB-C Cable 240W": "e08", "Ohmline 8-in-1 USB-C Hub": "e09",
    "Ohmline Thunderbolt 4 Dock": "e10", 'Lumora 27" 4K USB-C Monitor': "e11", "Kestrel 4K Webcam": "e12",
}
for _p in PRODUCTS:
    if _p["name"] in MOCK_IDS:
        _p["mockId"] = MOCK_IDS[_p["name"]]
assert len([p for p in PRODUCTS if "mockId" in p]) == 12

# Blender renders (CC0) imported by import_assets.py replace the placeholders for e01-e12, with the manifest alt texts.
# Images: main, alt, then the colour variants other than the one already shown by main.
def fit_alt(text: str, limit: int) -> str:
    """Saleor limits category image alt text to 128 chars: drop the studio-background clause, then cut at a word."""
    text = re.sub(r",? (on|against) a light grey studio background\.?$", "", text).rstrip(".")
    if len(text) <= limit:
        return text
    words = text[:limit].rsplit(" ", 1)[0]
    while True:
        shorter = re.sub(r"[ ,]+(and|with|the|a|of|in|its|beside|on|on the|desk)$", "", words).rstrip(" ,")
        if shorter == words:
            return words
        words = shorter


ASSETS = json.loads((HERE / "assets.json").read_text(encoding="utf-8")) if (HERE / "assets.json").exists() else None
if ASSETS:
    for _p in PRODUCTS:
        imgs = ASSETS["products"].get(_p.get("mockId", ""))
        if not imgs:
            continue
        main = next(i for i in imgs if i["kind"] == "main")
        chosen = [main] + [i for i in imgs if i["kind"] == "alt"] + [i for i in imgs if i["kind"] == "variant" and i["variant"] != main["variant"]]
        _p["images"] = [{"file": i["file"], "alt": i["alt"], "source": "assets"} for i in chosen]

PAGES = [
    ("about", "About Voltaic Supply", [
        "Voltaic Supply is a fictional electronics store built as a portfolio project: a headless Saleor backend, a React Router storefront and a Stripe payments app, deployed on a single server with Docker Compose.",
        "Every brand here (Arcwave, Sonvio, Ohmline, Lumora, Kestrel) is made up, and so are the products. Product pictures are illustrations, not photos.",
    ]),
    ("shipping-returns", "Shipping & returns", [
        "Standard shipping (3–5 business days) costs $6.99; Express (2 business days) costs $19.99. We ship within the United States.",
        "Returns: 30 days from delivery, in original condition. Refunds go back to the original card and appear as a separate credit on the statement.",
        "This is a demo store: nothing ships and no real card is charged. Payments run in Stripe test mode.",
    ]),
    ("contact", "Contact", [
        "This is a demo store with no customer service. For questions about the project itself, see the repository README.",
    ]),
    ("terms", "Terms of Service", [
        "Demo terms for a fictional store. Orders placed here are test orders in Stripe test mode: no goods are sold, shipped or paid for with real money.",
        "Do not enter real card numbers. Use Stripe test cards such as 4242 4242 4242 4242.",
    ]),
    ("privacy", "Privacy Policy", [
        "The store stores what you type at checkout (email, name, address) in its Saleor database so the demo order can be shown in the admin dashboard. Use made-up data.",
        "Cookies: only essential ones for the cart, the checkout session and the order confirmation. No analytics, no advertising trackers.",
        "Card details are entered into Stripe's Payment Element and never reach this server.",
    ]),
]

CATALOG = {
    "channel": {"slug": "default-channel", "name": "Voltaic Supply US", "currencyCode": "USD", "defaultCountry": "US"},
    "warehouse": {"slug": "voltaic-us-east", "name": "Voltaic US East (Columbus, OH)",
                  "address": {"streetAddress1": "1200 Example Logistics Pkwy", "city": "Columbus", "postalCode": "43215", "country": "US", "countryArea": "OH"}},
    "shippingZone": {"name": "United States", "countries": ["US"],
                     "methods": [{"name": "Standard (3–5 business days)", "price": 6.99, "minDays": 3, "maxDays": 5, "freeFrom": 50},
                                 {"name": "Express (2 business days)", "price": 19.99, "minDays": 2, "maxDays": 2}]},
    "categories": [
        {"slug": s, "name": n, "description": d,
         "image": (ASSETS or {}).get("categories", {}).get(s, {}).get("file", f"category-{s}.jpg"),
         "imageAlt": fit_alt((ASSETS or {}).get("categories", {}).get(s, {}).get("alt", f"{n} at Voltaic Supply"), 128)}
        for s, n, d in CATEGORIES
    ],
    "attributes": ATTRIBUTES,
    "productTypes": PRODUCT_TYPES,
    "products": PRODUCTS,
    "pages": [{"slug": sl, "title": ti, "paragraphs": ps} for sl, ti, ps in PAGES],
    "promotion": {"name": "Holiday spec deal", "description": "Fixed USD discounts on selected products (demo)."},
    "extraImages": [
        {"shape": "headphones", "color": "graphite", "scene": "desk", "out": "storefront/public/img/hero-headphones.jpg"},
    ] + [{"shape": sh, "color": "graphite", "scene": "studio", "out": f"seed/images/category-{cat}.jpg"}
         for cat, sh in [("headphones", "headphones"), ("speakers", "speaker-pair"), ("chargers-cables", "charger"), ("hubs-docks", "dock"), ("monitors", "monitor"), ("webcams-mics", "webcam")]],
}

if __name__ == "__main__":
    out = HERE / "catalog.json"
    out.write_text(json.dumps(CATALOG, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {out} ({len(PRODUCTS)} products)")
