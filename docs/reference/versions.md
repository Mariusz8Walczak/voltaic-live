# Pinned versions

Verified on 2026-12-09 against the official sources below. Bump deliberately: change the tag here and in
`docker-compose.yml` + `docker-compose.prod.yml` in one commit.

| Component | Pinned | Why this one | Source |
|---|---|---|---|
| Saleor Core (API + Celery worker) | `ghcr.io/saleor/saleor:3.23.53` | Latest stable release (3.23 line, published 2026-12-07, not a pre-release). Image label `org.opencontainers.image.version=3.23.53`, revision `4ea8df7`. | https://github.com/saleor/saleor/releases/tag/3.23.53 , https://github.com/saleor/saleor/pkgs/container/saleor |
| Saleor Dashboard | `ghcr.io/saleor/saleor-dashboard:3.23.47` | Latest stable dashboard tag of the 3.23 line on ghcr (dashboard versions track the core minor, patch numbers differ). | https://github.com/saleor/saleor-dashboard/releases/tag/3.23.47 , https://github.com/saleor/saleor-dashboard/pkgs/container/saleor-dashboard |
| PostgreSQL | `postgres:17.12-alpine` | Latest 17.x patch. Saleor supports PostgreSQL 13+; the official saleor-platform compose uses 15, 17 is a supported newer major. | https://hub.docker.com/_/postgres , https://docs.saleor.io/setup/docker-compose |
| Cache / Celery broker | `valkey/valkey:8.1.13-alpine` | Same engine and minor as the official `saleor-platform` compose (`valkey/valkey:8.1-alpine`), pinned to the patch. | https://github.com/saleor/saleor-platform/blob/main/docker-compose.yml , https://hub.docker.com/r/valkey/valkey |
| Reverse proxy (prod) | `caddy:2.11.9-alpine` | Latest 2.11 patch; automatic HTTPS (ACME) and `tls internal` for local runs. | https://hub.docker.com/_/caddy , https://caddyserver.com/docs/automatic-https |
| Seed runtime | `python:3.13-slim` + `httpx==0.28.1` | Seed talks to the GraphQL API only. | https://hub.docker.com/_/python |
| Storefront runtime | `node:22.23.5-alpine3.23` (Dockerfile), React Router 7.18.7, React 19.3.1, Vite 7.3.8 | Node 22 LTS; newest 22.x alpine tag with an `amd64` manifest on Docker Hub on 2026-12-09 (`22.24.0-alpine*` had no amd64 image yet). Library versions as in the factory-generated storefront. | https://hub.docker.com/_/node , https://reactrouter.com |
| Stripe.js | `@stripe/stripe-js` 10.5.0 (`/pure`), `@stripe/react-stripe-js` 8.0.0 | Payment Element; Stripe.js is loaded only at the payment step. | https://docs.stripe.com/sdks/stripejs-react |
| E2E | `@playwright/test` 1.64.0 | Uses the locally cached Chromium build 1248. | https://playwright.dev |

## Saleor configuration facts relied on (read from the 3.23.53 image)

- Default command: `uvicorn saleor.asgi:application --host=0.0.0.0 --port=8000 --workers=2 ...`.
- `/media/` is only served by Saleor when `DEBUG=True` (`saleor/urls.py`). Production serves the shared
  `media` volume from Caddy instead.
- `RSA_PRIVATE_KEY` is required when `DEBUG=False` (`saleor/core/jwt_manager.py`); `ALLOWED_CLIENT_HOSTS` is required when `DEBUG=False`.
- `HTTP_IP_FILTER_ENABLED` defaults to `True` and blocks webhooks/app calls to private IPs; the payments app lives on the
  private compose network, so both stacks set it to `False` (traffic never leaves the Docker network).
- The dashboard image (nginx) replaces `API_URL` in `index.html` at container start, served under `/dashboard/`.
- Product sort fields available in 3.23: `NAME, RANK, PRICE, MINIMAL_PRICE, LAST_MODIFIED, ..., CREATED_AT` (no rating sort);
  `products(where: ProductWhereInput)` supports attribute filters with `value: { slug | numeric | boolean }`.
- With `PUBLIC_URL` on https, Saleor sets `SECURE_SSL_REDIRECT` (`ENABLE_SSL` derives from the scheme) and trusts
  `X-Forwarded-Proto` (`SECURE_PROXY_SSL_HEADER`). Internal callers on the private network therefore send
  `X-Forwarded-Proto: https`; `/health/` is not redirected.
- Product search vectors are filled by the beat task `update-products-search-vectors` (runs only while products are
  marked dirty). Celery beat silently stops dispatching when the broker container is recreated under it, so worker and
  scheduler declare `depends_on: cache: { restart: true }`.
- Category `backgroundImageAlt` is limited to 128 characters, product media `alt` to 250.
- React Router 7.18 rejects actions whose `Origin` differs from the request URL origin; behind Caddy the server sees
  `http://`, so `allowedActionOrigins` lists the public shop host.
