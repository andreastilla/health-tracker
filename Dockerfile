FROM oven/bun:1.4-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM deps AS build
COPY . .
RUN bun run build

FROM oven/bun:1.4-alpine AS prod
WORKDIR /app
# tzdata: SQLite's 'localtime' (the daily AI limits) needs the zone files; Bun reads TZ itself.
RUN apk add --no-cache tzdata
ARG APP_VERSION=dev
ENV NODE_ENV=production DATA_DIR=/data PORT=3000 TZ=Europe/Rome APP_VERSION=$APP_VERSION
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY --from=build /app/dist ./dist
COPY src ./src
COPY drizzle ./drizzle
COPY scripts/backup.ts ./scripts/backup.ts
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1
CMD ["bun", "src/server/index.ts"]
