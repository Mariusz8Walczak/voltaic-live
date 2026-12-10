#!/usr/bin/env bash
# Deploy or update Voltaic Supply on this server (idempotent).
#   ./deploy.sh                          build, migrate, start, wait until healthy
#   ./deploy.sh --update                 git pull this repo and the payments app first
#   ./deploy.sh --seed                   also load the demo catalog (safe to repeat)
#   ./deploy.sh --install-payments-app   also register saleor-stripe-payments in Saleor (once)
#   ./deploy.sh --backup-now             run one backup immediately
# ENV_FILE (default .env.prod) selects the env file; COMPOSE_EXTRA (e.g. "-f deploy/local-rehearsal.yml") adds overrides.
set -euo pipefail
cd "$(dirname "$0")"
ENV_FILE=${ENV_FILE:-.env.prod}
[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE - run: scripts/init-env.sh --prod <domain>"; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "Docker Compose v2 is required (see docs/deploy.md)"; exit 1; }
# shellcheck disable=SC2086
dc() { docker compose -f docker-compose.prod.yml ${COMPOSE_EXTRA:-} --env-file "$ENV_FILE" "$@"; }
env_value() { grep -E "^$1=" "$ENV_FILE" | head -1 | cut -d= -f2-; }
DOMAIN=$(env_value DOMAIN)
PAYMENTS_APP_PATH=$(env_value PAYMENTS_APP_PATH); PAYMENTS_APP_PATH=${PAYMENTS_APP_PATH:-../saleor-stripe-payments}
[ -n "$DOMAIN" ] || { echo "DOMAIN is empty in $ENV_FILE"; exit 1; }
[ -n "$(env_value ACME_EMAIL)" ] || { echo "ACME_EMAIL is empty in $ENV_FILE"; exit 1; }
[ -f "$PAYMENTS_APP_PATH/Dockerfile" ] || { echo "Payments app not found at $PAYMENTS_APP_PATH (git clone it next to this repo)"; exit 1; }

seed=0; install_app=0; backup_now=0
for arg in "$@"; do
  case "$arg" in
    --update) git pull --ff-only; git -C "$PAYMENTS_APP_PATH" pull --ff-only ;;
    --seed) seed=1 ;;
    --install-payments-app) install_app=1 ;;
    --backup-now) backup_now=1 ;;
    *) echo "unknown option $arg"; exit 2 ;;
  esac
done

echo "==> pulling images and building storefront + payments app"
dc pull --quiet --ignore-buildable
dc build --pull
echo "==> database and cache"
dc up -d --wait db cache
echo "==> migrations"
dc --profile ops run --rm migrate
echo "==> starting the stack (waits for health checks)"
dc up -d --wait --remove-orphans
if [ "$seed" = 1 ]; then echo "==> seeding the demo catalog"; dc --profile tools run --rm --build seed; fi
if [ "$install_app" = 1 ]; then echo "==> installing the payments app"; dc --profile tools run --rm --build seed python -u seed.py --install-payments-app; fi
if [ "$backup_now" = 1 ]; then dc exec backup /backup.sh; fi
dc ps --format 'table {{.Service}}\t{{.Status}}'
cat <<MSG

Done.
  Shop:       https://shop.$DOMAIN
  API:        https://api.$DOMAIN/graphql/
  Dashboard:  https://dashboard.$DOMAIN/dashboard/   (login: SALEOR_ADMIN_EMAIL / SALEOR_ADMIN_PASSWORD from $ENV_FILE)
  Payments:   https://pay.$DOMAIN                    (Stripe webhook URL: https://pay.$DOMAIN/api/webhooks/stripe)
MSG
