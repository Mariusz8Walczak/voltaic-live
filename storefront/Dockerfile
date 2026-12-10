# syntax=docker/dockerfile:1.7
# Storefront image. Build context: repository root (pnpm workspace).
#   docker build -f storefront/Dockerfile --build-arg VITE_SHOP_ORIGIN=https://shop.example.com .
FROM node:22.23.5-alpine3.23 AS build
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY storefront ./storefront
RUN pnpm install --frozen-lockfile
# Public origin baked into canonical URLs and structured data.
ARG VITE_SHOP_ORIGIN
ENV VITE_SHOP_ORIGIN=${VITE_SHOP_ORIGIN}
RUN pnpm --filter storefront build \
 && pnpm --filter storefront deploy --prod /out \
 && rm -rf /out/build && cp -r storefront/build /out/build

FROM node:22.23.5-alpine3.23
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /out /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1:3000/healthz || exit 1
CMD ["node_modules/.bin/react-router-serve", "build/server/index.js"]
