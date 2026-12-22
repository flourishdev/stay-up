FROM node:26.15.0-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/game/package.json apps/game/package.json
COPY apps/server/package.json apps/server/package.json
RUN test "$(node --version)" = "v26.15.0" && test "$(npm --version)" = "11.21.3" && npm ci
COPY apps/game/src apps/game/src
COPY apps/server/src apps/server/src
COPY packages/shared packages/shared
RUN npm run build --workspace @stay-up/server

FROM node:26.15.0-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/game/package.json apps/game/package.json
COPY apps/server/package.json apps/server/package.json
RUN test "$(node --version)" = "v26.15.0" && test "$(npm --version)" = "11.21.3" && npm ci --omit=dev --workspace @stay-up/server --include-workspace-root=false && npm cache clean --force
COPY --from=build /app/apps/server/dist apps/server/dist
COPY apps/server/start.mjs apps/server/start.mjs
USER node
CMD ["node", "apps/server/start.mjs"]
