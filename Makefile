# Convenience targets for Linux/macOS (on Windows run the same docker compose commands directly).
.PHONY: env up down seed logs dev typecheck build e2e prod-up prod-seed backup
env:        ; sh scripts/init-env.sh
up:         ; docker compose up -d
down:       ; docker compose down
seed:       ; docker compose --profile tools run --rm seed
logs:       ; docker compose logs -f api worker
dev:        ; pnpm dev
typecheck:  ; pnpm typecheck
build:      ; pnpm build
e2e:        ; pnpm test:e2e
prod-up:    ; ./deploy.sh
prod-seed:  ; docker compose -f docker-compose.prod.yml --env-file .env.prod --profile tools run --rm seed
backup:     ; docker compose -f docker-compose.prod.yml --env-file .env.prod exec backup /backup.sh
