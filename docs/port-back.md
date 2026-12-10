# Porting the Saleor client back into the factory

This repo started as a copy of a factory-generated shop (`ecommgenerator`, template `atelier`, preset `circuit-spec`,
copied from `ecomm-shops/_gen-shopify`). The Saleor client was written here first, against a live Saleor 3.23, so the
factory can take it over as a tested adapter instead of a design. Nothing in the factory repo was changed.

## What is already factory-shaped

| Here | Factory target | Notes |
|---|---|---|
| `packages/commerce-clients/saleor` (`@voltaic/commerce-client-saleor`) | `packages/commerce-clients/saleor` (`@ecomm/commerce-client-saleor`) | Implements storefront-kit `CommerceClient` v1. Depends only on `@ecomm/storefront-kit` types. Rename the package scope. |
| `src/mapping.ts`, `src/facets.ts` | same | Pure functions, unit tests in `test/mapping.test.ts` (vitest 2.1.8, same as the factory). |
| `storefront/app/lib/commerce.server.ts` | generator template for `commerce.server.ts` | Saleor branch: `SALEOR_API_URL`, `SALEOR_CHANNEL`; facet list comes from the manifest (see below). Mock fallback kept. |
| `seed/seed.py` + `seed/catalog.json` | `backend/` provisioning of a generated shop | Idempotent GraphQL upsert by slug / `externalReference`. The factory would render `catalog.json` from the manifest catalogue instead of `build_catalog.py`. |
| `docker-compose*.yml`, `Caddyfile`, `deploy.sh` | infra templates (`infra.target: own-server`) | All versions pinned in one place (`docs/reference/versions.md`). |

## Contract gaps found (proposals for storefront-kit interface v2)

1. **Client-side payment step.** `startCheckout()` returns `redirect | next-step`. Saleor + Stripe needs
   *initialize transaction -> confirm in the browser with a client secret -> process -> complete*. Proposal: a
   `CheckoutStart` variant `{ kind: "client-payment"; provider: "stripe"; clientSecret; publishableKey; transactionId }`
   plus `finalizePayment(cartId, transactionId)`. Until then the Saleor client exposes `SaleorCheckout`
   (`updateContact`, `initializeTransaction`, `processTransaction`, `completeCheckout`) and the storefront has its own
   checkout route (`storefront/app/routes/checkout.tsx`).
2. **Contact/address before shipping.** Saleor lists shipping methods only after a shipping address is set; the
   contract's `getShippingMethods(cartId)` assumes they are known up front. Proposal: `setContact(cartId, contact)` in v2.
3. **Facet definitions.** Saleor has filters but no facet counts. `FacetDef[]` (choice / boolean / numeric buckets /
   availability) should become manifest data (`catalog.facets`) so the generator writes the list; bucket edges are
   business decisions, not code.
4. **Pagination.** Saleor is cursor-based; the contract is page-number based. The client slices a `first: page*size`
   window (max 100). Fine for small catalogues; for large ones the contract should accept an opaque cursor.
5. **Featured order.** Saleor 3.23 has no merchandising sort on `products`; "featured" maps to creation order (the seed
   order). A factory adapter could use a `featured` collection with `sortBy: COLLECTION` once the contract passes a
   collection to `listProducts`.

## Saleor facts the adapter relies on (3.23)

- Public API hides `Attribute.visibleInStorefront` and `ProductType.assignedVariantAttributes` (permission error):
  option axes are derived from the variants' own attributes.
- Query cost limit 50 000: nested `productVariants` x `assignedAttributes` multiply; the documents use explicit
  `first` / `limit` values (listing query costs ~29 000 at `first: 100`).
- Catalogue promotions change prices asynchronously (Celery beat every 30 s), so beat must run (separate `scheduler`
  service here).
- `quantityAvailable` without arguments = stock across the channel's warehouses.

## Steps to port

1. Copy `packages/commerce-clients/saleor` into the factory, rename to `@ecomm/commerce-client-saleor`, add it to the
   adapter registry (`registry/platforms`), run the storefront-kit contract spec against a seeded Saleor.
2. Add `saleor` to the manifest platform enum (ADR + `ecomm-manifest-schema` skill), with `catalog.facets` and
   `payments.provider`.
3. Template the compose/Caddy/deploy files as the `own-server` infra target; bump the generator version and update
   golden snapshots (factory rule 4).
4. Decide on the payment contract (gap 1) before generating checkouts for Saleor shops.

## Added during checkout / deployment (also candidates for the factory)

- `finalizeCheckout()` (`packages/commerce-clients/saleor/src/finalize.ts`): typed outcomes after a browser-confirmed
  payment (`PaymentNotCompletedError` with a fresh client secret vs `OrderNotCreatedError` = paid, never pay again).
  The factory's `CheckoutStart` contract has no client-side-payment variant yet; this is the shape it needs.
- Generated storefronts deployed behind a TLS proxy need `allowedActionOrigins` (React Router 7.18 action CSRF
  check) and a `/healthz` resource route that does not depend on seeded content.
- The template `ErrorBoundary` rendered `ShopLayout` outside `StorefrontProvider` when the root loader fails, which
  throws "useStorefront must be used inside <StorefrontProvider>" (seen once while Saleor was unreachable). The
  factory template should render a provider-free fallback in that case (fixed here in `storefront/app/root.tsx`).
- Shop-level message overrides (`lib/i18n.ts`) were enough to fix the cookie banner copy; a single-button
  "essential cookies only" banner variant would be better in the template.
