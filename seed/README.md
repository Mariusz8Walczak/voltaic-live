# Catalog seed

- `catalog.json` - the catalog (20 products of fictional brands: Arcwave, Sonvio, Ohmline, Lumora, Kestrel), built by
  `python seed/build_catalog.py`. Edit `build_catalog.py`, never the JSON.
- `images/assets/` + `assets.json` - CC0 Blender renders of the 12 core products (ids e01-e12, same as the factory mock
  catalog), 6 category tiles and the home hero, imported read-only from the `voltaic-assets` folder by
  `python seed/import_assets.py [path]` together with their manifest alt texts. `build_catalog.py` prefers them.
- `images/*.jpg` - placeholder pictures for the other 8 products (and fallback), rendered from hand-written SVG by
  `pnpm images` (`render-images.mjs`, Playwright Chromium). Own artwork, no photos, no logos.
- `seed.py` - idempotent upsert through the Saleor GraphQL API: channel settings (transaction flow, no unpaid orders),
  no sales tax (demo), US warehouse, US shipping zone with Standard + Express, attributes (brand, ANC, battery life h,
  charging power W, USB PD, connectors, color swatch, cable length), product types, categories, products with variants,
  stock and images, a catalogue promotion (sale prices) and a `featured` collection.

Run against the local stack: `docker compose --profile tools run --rm seed` (or `make seed`). A second run prints
`done: 0 created, N already present`. Products are matched by `externalReference` (`voltaic:<slug>`), so editing a
product in the dashboard is never overwritten by the seed. Exception: product media and category images are replaced
when the catalog's pictures change (compared by alt text), so switching from placeholders to the renders is one re-run.
