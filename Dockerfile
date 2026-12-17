FROM node:24-bookworm-slim AS build
# npm needs Git to resolve the pinned multiplayer subdirectory.
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /game
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /game
COPY --from=build /game/node_modules ./node_modules
COPY --from=build /game/dist ./dist
COPY --from=build /game/src ./src
COPY --from=build /game/server ./server
COPY --from=build /game/package.json ./
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "--import", "tsx", "server/index.ts"]
