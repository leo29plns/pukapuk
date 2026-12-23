FROM node:26.15.1-bookworm-slim AS build

WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY . .
RUN npm install --global pnpm@12.30.1 \
    && pnpm install --frozen-lockfile \
    && pnpm exec moon run api:build web:build --output-style stream

FROM build AS prod-deps
RUN pnpm --filter @pukapuk/api --prod --frozen-lockfile deploy /runtime/apps/api \
    && pnpm --filter @pukapuk/web --prod --frozen-lockfile deploy /runtime/apps/web

FROM node:26.15.1-bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg libheif-examples \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data \
    && chown node:node /data

WORKDIR /app
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY --from=prod-deps /runtime/apps/api/node_modules ./apps/api/node_modules
COPY --from=prod-deps /runtime/apps/web/node_modules ./apps/web/node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/web/dist ./apps/web/dist

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    DATA_DIR=/data \
    API_ORIGIN=http://127.0.0.1:3000 \
    WEB_ALLOWED_HOSTS=127.0.0.1,localhost

USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "apps/api/dist/main.js"]
