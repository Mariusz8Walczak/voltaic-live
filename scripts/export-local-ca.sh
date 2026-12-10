#!/usr/bin/env sh
# Local rehearsal only: copy Caddy's internal root CA out of the running caddy container.
set -eu
cd "$(dirname "$0")/.."
docker compose -f docker-compose.prod.yml --env-file "${ENV_FILE:-.env.prod.local}" cp caddy:/data/caddy/pki/authorities/local/root.crt deploy/local/caddy-root.crt
echo "wrote deploy/local/caddy-root.crt"
