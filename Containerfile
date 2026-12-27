FROM node:26.15.1-bookworm-slim AS base

# moon does not start without the system certificates.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && npm install --global pnpm@12.30.1
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --frozen-lockfile --offline \
    && pnpm exec moon run api:build web:build --output-style stream

FROM build AS prod-deps
RUN pnpm --filter @pukapuk/api --prod --frozen-lockfile deploy /runtime/apps/api \
    && pnpm --filter @pukapuk/web --prod --frozen-lockfile deploy /runtime/apps/web

FROM node:26.15.1-bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libheif-examples \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data \
    && chown node:node /data \
    && ln -s /app/apps/api/bin/puka.js /usr/local/bin/puka

WORKDIR /app
COPY apps/api/package.json ./apps/api/package.json
COPY apps/api/bin ./apps/api/bin
COPY apps/web/package.json ./apps/web/package.json
COPY --from=prod-deps /runtime/apps/api/node_modules ./apps/api/node_modules
COPY --from=prod-deps /runtime/apps/web/node_modules ./apps/web/node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/web/dist ./apps/web/dist

ENV NODE_ENV=production \
    HOST=0.0.0.0

USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --timeout=5s --start-period=10s \
    CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT ?? 3000) + '/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "apps/api/dist/main.js"]
