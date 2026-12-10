# Deploying Voltaic Supply on your own server

One Linux server, Docker Compose, Caddy for automatic HTTPS. No cloud services besides DNS and Stripe.

```
Internet ──443──► Caddy ─┬─ shop.<domain>      ► storefront (React Router SSR, Node 22)
                          ├─ api.<domain>       ► Saleor API (Django)   + /media from the media volume
                          ├─ dashboard.<domain> ► Saleor dashboard
                          └─ pay.<domain>       ► saleor-stripe-payments (FastAPI) ◄── Stripe webhooks
internal network: Postgres 17 (saleor + payments DBs), Valkey, Celery worker + beat, nightly backup job
```

Only Caddy publishes ports (80, 443). Everything else is reachable only on the Compose network.

## 1. Server

Tested target: Ubuntu 24.04 LTS, 2 vCPU, 4 GB RAM, 30 GB disk (Saleor + Celery + Postgres need ~2.5 GB RAM).

```bash
# as a sudo user
sudo apt update && sudo apt -y upgrade
sudo apt -y install ca-certificates curl git openssl ufw
# Docker Engine + Compose plugin from Docker's apt repository (https://docs.docker.com/engine/install/ubuntu/)
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list
sudo apt update && sudo apt -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"   # log out and back in
# firewall: SSH + web only
sudo ufw allow OpenSSH && sudo ufw allow 80/tcp && sudo ufw allow 443/tcp && sudo ufw allow 443/udp && sudo ufw enable
```

## 2. DNS

Pick a base domain, e.g. `voltaic.example.com`, and create four records pointing at the server's public IP
(A, plus AAAA if the server has IPv6):

| Name | Type | Value |
|---|---|---|
| `shop.voltaic.example.com` | A | server IP |
| `api.voltaic.example.com` | A | server IP |
| `dashboard.voltaic.example.com` | A | server IP |
| `pay.voltaic.example.com` | A | server IP |

(or one wildcard `*.voltaic.example.com`). Check with `dig +short shop.voltaic.example.com` before the first
deploy: Caddy requests Let's Encrypt certificates on start and needs DNS + ports 80/443 to be reachable.

## 3. Code and configuration

```bash
mkdir -p ~/apps && cd ~/apps
git clone <this repo> voltaic-live
git clone <saleor-stripe-payments repo> saleor-stripe-payments   # built from source, sibling directory
cd voltaic-live
scripts/init-env.sh --prod voltaic.example.com    # writes .env.prod with random secrets + an RSA key (mode 600)
nano .env.prod                                     # set ACME_EMAIL; Stripe keys can come later
```

`.env.prod` holds every secret. It is git-ignored; keep a copy in your password manager.
`.env.prod.example` lists the names. Notable ones:

| Variable | Purpose |
|---|---|
| `DOMAIN` | base domain; hostnames are `shop./api./dashboard./pay.` + it |
| `ACME_EMAIL` | Let's Encrypt account email |
| `RSA_PRIVATE_KEY` | Saleor JWT / webhook signing key (multi-line PEM in double quotes) |
| `SALEOR_ADMIN_EMAIL` / `SALEOR_ADMIN_PASSWORD` | first dashboard staff account |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` | Stripe **test mode** keys (`sk_test_…`, `pk_test_…`) |
| `STRIPE_WEBHOOK_SECRETS` | signing secret of the Stripe webhook endpoint (`whsec_…`) |
| `BACKUP_DIR`, `BACKUP_HOUR_UTC`, `BACKUP_RETENTION_DAYS` | nightly backup location / time / retention |

## 4. First deploy

```bash
./deploy.sh --seed --install-payments-app
```

This builds the storefront and payments images, starts Postgres and Valkey, runs Saleor migrations (and creates
the staff account and the `payments` database), starts everything, waits for all health checks, loads the demo
catalog, and registers the payments app in Saleor (Saleor fetches its manifest and hands it an app token).
Product search becomes available a minute or two after seeding (Saleor indexes products in a periodic task).

Check: `https://shop.<domain>` (store), `https://dashboard.<domain>` (log in with the admin credentials from
`.env.prod`), `https://pay.<domain>/health`.

## 5. Stripe (test mode)

Until keys are set, checkout shows "Payments are not configured on this server yet" at the payment step.

1. Stripe dashboard → **Test mode** → Developers → API keys: copy `pk_test_…` and `sk_test_…` into `.env.prod`.
2. Developers → Webhooks → Add endpoint `https://pay.<domain>/api/webhooks/stripe`, events:
   the ones the payments app handles: `payment_intent.*` (succeeded, payment_failed, processing, requires_action,
   canceled, amount_capturable_updated, partially_funded), `charge.refunded`, `charge.refund.updated`,
   `charge.dispute.*`, `radar.early_fraud_warning.*`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRETS`.
3. Settings → Public details: set the statement descriptor (e.g. `VOLTAIC`) and keep
   `STATEMENT_DESCRIPTOR_PREFIX` in `.env.prod` equal to its shortened form, so the confirmation page shows what
   the card statement really says.
4. `./deploy.sh` again. Pay with `4242 4242 4242 4242`, any future expiry, any CVC.
   Decline: `4000 0000 0000 0002`; 3-D Secure: `4000 0027 6000 3184`; dispute: `4000 0000 0000 0259`.

## 6. Updates

```bash
./deploy.sh --update     # git pull both repos, rebuild, migrate, restart, wait for health
```

Containers restart automatically (`restart: unless-stopped`), also after a reboot.
Logs: `docker compose -f docker-compose.prod.yml --env-file .env.prod logs -f api worker storefront payments caddy`.

## 7. Backups and restore

The `backup` service runs every day at `BACKUP_HOUR_UTC` and writes to `BACKUP_DIR` (default `./backups`):
`saleor-<ts>.dump`, `payments-<ts>.dump` (pg_dump custom format) and `media-<ts>.tar.gz`; files older than
`BACKUP_RETENTION_DAYS` are deleted. Copy that directory off the server (e.g. `rsync`/`restic` to another
machine): a backup on the same disk is not a backup.

```bash
dc() { docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"; }
./deploy.sh --backup-now                    # or: dc exec backup /backup.sh
ls backups/
# restore one set (stops writers first)
dc stop storefront payments api worker scheduler
dc exec backup /restore.sh 20261210T030000Z
dc up -d --wait
```

## 8. Local rehearsal (what was verified before handing this over)

The same files run on a workstation with `DOMAIN=vlive.localhost` (browsers resolve `*.localhost` to loopback)
and Caddy's internal CA instead of Let's Encrypt:

```bash
scripts/init-env.sh --prod vlive.localhost && mv .env.prod .env.prod.local
# edit .env.prod.local: ACME_EMAIL=admin@example.com, CADDY_TLS=tls internal (HTTP_PORT if 80 is taken)
ENV_FILE=.env.prod.local ./deploy.sh --seed
ENV_FILE=.env.prod.local scripts/export-local-ca.sh          # the payments app must trust Caddy's local CA
COMPOSE_EXTRA="-f deploy/local-rehearsal.yml" ENV_FILE=.env.prod.local ./deploy.sh --install-payments-app
E2E_BASE_URL=https://shop.vlive.localhost pnpm test:e2e
```

## Security notes

- Saleor runs with `DEBUG=False`, `ALLOWED_HOSTS=api.<domain>,api`, `ALLOWED_CLIENT_HOSTS` limited to the shop and
  dashboard hosts. Uploaded media is served by Caddy, not Django.
- `HTTP_IP_FILTER_ENABLED=False`: Saleor's SSRF filter would block webhooks to the payments container on the
  private network. Do not install third-party Saleor apps on this instance while it is off.
- Internal calls (storefront SSR, seed) reach Saleor over the private network with `X-Forwarded-Proto: https`,
  because Saleor redirects plain HTTP when its public URL is HTTPS.
- Caddy sets HSTS and a Content-Security-Policy on the shop that allows Stripe.js. Scripts still need
  `'unsafe-inline'` for React Router's hydration data; a nonce-based CSP is on the NEXT list.
- The Stripe secret key lives only in the payments container; the storefront never sees it.
