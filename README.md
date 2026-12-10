# Voltaic Supply

[![ci](https://github.com/Mariusz8Walczak/voltaic-live/actions/workflows/ci.yml/badge.svg)](https://github.com/Mariusz8Walczak/voltaic-live/actions/workflows/ci.yml)

A demo electronics store for the US market (USD, en-US). The backend is headless [Saleor](https://saleor.io), the
storefront is server-rendered React, and card payments go through a Stripe payment app that handles disputes and early
fraud warnings. It runs on one Linux server with Docker Compose.

> **Demo store: Stripe test mode, no real charges.** Every brand and product is fictional.

**Live:** `https://shop.<your-domain>` (placeholder; not deployed yet, see [docs/deploy.md](docs/deploy.md))

![Home page](docs/screenshots/home.png)

## Architecture

```
                         ┌──────────────────────────── one Linux server, docker compose ───────────────────────────┐
 browser ──HTTPS──► Caddy ├─ shop.<d>       ─► storefront  React Router 7 SSR (Node 22) ──GraphQL──┐                 │
 (Stripe.js,         2.11 ├─ api.<d>        ─► Saleor 3.23 API (Django) ◄──────────────────────────┘                 │
  Payment Element)        │   └─ /media/*   ─► media volume (served by Caddy)                                         │
        │                 ├─ dashboard.<d>  ─► Saleor dashboard                                                       │
        │                 └─ pay.<d>        ─► saleor-stripe-payments (FastAPI) ◄─ Saleor sync/async webhooks          │
        │                                         │  ▲ Stripe webhooks (payment_intent.*, charge.dispute.*, radar.*)  │
        └──────── confirmPayment ──────► Stripe ◄─┘  │                                                               │
                                                     │   Postgres 17 (saleor + payments DBs) · Valkey 8.1 · Celery   │
                                                     │   worker + beat · nightly pg_dump + media backup              │
                                                     └───────────────────────────────────────────────────────────────┘
```

### What runs where

| Piece | Where | Code |
|---|---|---|
| Storefront (catalog, facets, cart, checkout, confirmation) | `storefront` container, Node 22 | [`storefront/`](storefront), Saleor client in [`packages/commerce-clients/saleor`](packages/commerce-clients/saleor) |
| Commerce backend (catalog, checkout, orders, promotions) | `api`, `worker`, `scheduler` containers, Saleor 3.23.53 | upstream image, configured in [`docker-compose.prod.yml`](docker-compose.prod.yml) |
| Admin | `dashboard` container | upstream image |
| Payments (Stripe PaymentIntents through Saleor's Transaction API, refunds, disputes, early fraud warnings) | `payments` container | sibling repository **saleor-stripe-payments** (built from `../saleor-stripe-payments`; link added when it is published) |
| TLS, routing, media, security headers | `caddy` container | [`deploy/caddy/Caddyfile`](deploy/caddy/Caddyfile) |
| Catalog seed (20 products, attributes, shipping, promotion, content pages) | one-off `seed` container | [`seed/`](seed) |
| Backups | `backup` container | [`deploy/backup/`](deploy/backup) |

The Stripe secret key exists only in the payments container. The storefront sees only the publishable key and the
PaymentIntent `client_secret`, both of which the payments app returns through Saleor.

### Checkout flow

1. Contact and US address go to `checkoutEmailUpdate` and `checkoutShippingAddressUpdate`/`checkoutBillingAddressUpdate`, both validated on the server. The shopper then picks a shipping method with `checkoutDeliveryMethodUpdate`.
2. The shopper accepts the Terms. The time of acceptance is stored in checkout metadata `terms_accepted_at`, which becomes dispute evidence later.
3. `paymentGatewayInitialize` gets the publishable key from the app. `transactionInitialize` (with an idempotency key per checkout and amount) makes the app create a PaymentIntent and return its `clientSecret`.
4. The Stripe Payment Element runs `confirmPayment`, with a 3-D Secure redirect fallback.
5. `transactionProcess` and `checkoutComplete` create the order. A decline or `*_ACTION_REQUIRED` keeps the shopper on the payment step. "Paid but no order yet" never offers a second payment.
6. The confirmation page shows how the charge appears on the card statement (`VOLTAIC* CHK 1A2B3C`, the same rule the app uses), plus guidance on refunds and on contacting the store before opening a dispute.

## Demo script (5 minutes)

1. **Browse:** open the shop, go to Headphones, and filter by *Noise cancelling: Active (ANC)*. The facet counts are disjunctive and match the results. Open *Arcwave Quiet 700* (it's on a Saleor catalogue promotion), pick *Sand*, and add it to the cart.
2. **Search:** search for `charger`.
3. **Checkout:** enter any US address and pick Express shipping. Totals come from Saleor.
4. **Pay** (needs Stripe test keys): use `4242 4242 4242 4242`, any future expiry and any CVC. You land on the confirmation page with the statement descriptor. Then try `4000 0000 0000 0002` (decline: accessible error, no order) and `4000 0027 6000 3184` (3-D Secure).
5. **Admin:** open the dashboard. The order is paid (`chargeStatus FULL`) and its transaction holds the PaymentIntent id.
6. **Chargeback** (needs Stripe test keys): pay with `4000 0000 0000 0259` to open a dispute. The payments app records it on the order (note and metadata). See the saleor-stripe-payments README for evidence submission.

Without Stripe keys, step 4 shows "Payments are not configured on this server yet". To still run the whole chain
locally, start the payments app's Stripe **simulator** (not Stripe) in development:

```bash
docker compose -f docker-compose.yml -f docker-compose.simulator.yml --profile payments up -d --build
STRIPE_SIMULATOR_URL=http://127.0.0.1:12400 SALEOR_API_URL=http://127.0.0.1:8000/graphql/ pnpm dev
```

The payment step then offers "Simulate successful payment / declined card". Everything after that (`transactionProcess`, `checkoutComplete`, the order in Saleor) is the real flow.

![Checkout demo with the Stripe simulator: catalog, facets, cart, three checkout steps, declined card, paid order](docs/screenshots/checkout-demo.gif)

The GIF above was recorded **with the simulator, not Stripe**. To record it again: `node scripts/demo-gif.mjs && python scripts/frames_to_gif.py` (needs Pillow).

## Run it locally

Prerequisites: Docker Desktop (or Engine with Compose v2), Node 22, pnpm 9, Python 3.13.

```bash
sh scripts/init-env.sh                                  # .env with random local secrets
docker compose up -d                                    # Saleor API :8000, dashboard :9000/dashboard/
docker compose --profile tools run --rm seed            # demo catalog (idempotent)
docker compose --profile payments up -d --build         # optional: payments app :8300 (needs ../saleor-stripe-payments)
docker compose --profile tools run --rm seed python -u seed.py --install-payments-app
pnpm install && SALEOR_API_URL=http://127.0.0.1:8000/graphql/ pnpm dev   # storefront http://127.0.0.1:5190
```

Production: [docs/deploy.md](docs/deploy.md) (fresh Ubuntu server, DNS, env, first deploy, Stripe, updates,
backup/restore, plus a local rehearsal of the production stack).

## Quality checks

| Check | Command | Result |
|---|---|---|
| Types | `pnpm typecheck` | clean |
| Build | `pnpm build` | passes |
| Unit tests (Saleor mapping, checkout finalization incl. decline / 3DS / paid-but-not-completed) | `pnpm test` | 16 passed |
| E2E, dev stack | `pnpm test:e2e` (+ `set -a; . ./.env; set +a; E2E_SIMULATOR=1` with the simulator) | smoke, checkout, payment-return states, keyboard focus, simulated decline + paid order checked in Saleor; zero console errors |
| E2E, production stack (Caddy, TLS, `DEBUG=False`) | `E2E_BASE_URL=https://shop.vlive.localhost pnpm test:e2e` | 6 passed, Stripe-card and simulator tests skipped (no keys / dev-only) |

The Stripe test-card tests (`e2e/payments.spec.ts`, `E2E_EXPECT_PAYMENTS=1`) are written but have **not run yet**,
because no Stripe test keys were available.

## Built vs next

**Built**
- Saleor catalog seed covering 6 categories and 20 products. Typed attributes drive the facets: brand, ANC, battery hours, charger watts, USB PD, connectors, colour swatches and cable length. It also seeds variants with stock, a catalogue promotion, US shipping zones and content pages. The seed is idempotent.
- Storefront on Saleor: listing with disjunctive facet counts, search, product pages with colour variants, a cart in Saleor checkout (httpOnly cookie), a 3-step checkout with the Stripe Payment Element, and a confirmation page with the statement descriptor.
- Accessibility basics: labelled fields, server-side validation with a focused error summary, live status for shipping changes, and focus handling.
- Payment app integration: install by manifest, gateway initialize, transaction initialize/process, checkout complete. It also covers return-from-redirect handling and a dev simulator path.
- Production compose: automatic HTTPS via Caddy, HSTS and a CSP that allows Stripe, health checks, restart policies, log rotation, and nightly backups with a documented and tested restore. It deploys with one command (`deploy.sh`).
- Product imagery: CC0 Blender renders for the 12 core products, the category tiles and the hero.

**Next**
- Run the Stripe test-card E2E (4242, decline, 3DS, dispute card) once test keys exist, and deploy to a real domain.
- A per-request nonce CSP (it currently needs `'unsafe-inline'` scripts for React Router hydration data).
- Real sales tax (Saleor tax app or Stripe Tax). The demo charges none and says so.
- Customer accounts and order history, order emails (SMTP), and real renders for the remaining 8 products.
- Port the Saleor client and checkout back into the store generator this storefront came from ([docs/port-back.md](docs/port-back.md)).

## Repository map

```
storefront/                      React Router app (routes, checkout, confirmation, Dockerfile)
packages/commerce-clients/saleor Saleor GraphQL CommerceClient + checkout finalization (unit-tested)
packages/storefront-kit, template-atelier   UI kit and template copied from the generator
seed/                            catalog definition, images, idempotent GraphQL seed, asset import
deploy/                          Caddyfile, backup/restore scripts, local rehearsal override
docker-compose.yml               local development stack (compose project "vlive")
docker-compose.simulator.yml     dev-only Stripe simulator override
docker-compose.prod.yml          production stack (compose project "vlive-prod")
deploy.sh, scripts/              deploy/update, env generation, local CA export
docs/                            deploy guide, pinned versions, port-back plan, screenshots
e2e/                             Playwright tests
```

## Licence notes

Product imagery in `seed/images/assets` and the home hero: CC0 1.0 (Blender renders, see `seed/assets.json`). The
placeholder images are generated by `seed/render-images.mjs`. Saleor is BSD-3-Clause.

Source code in this repository is released under the MIT License (see `LICENSE`).
