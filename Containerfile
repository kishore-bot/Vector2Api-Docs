FROM docker.io/oven/bun:1.5.0-slim AS build
WORKDIR /site
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run check && bun run build

FROM docker.io/oven/bun:1.5.0-slim
WORKDIR /site
COPY --from=build /site/dist ./dist
COPY serve.ts gemini.ts provider.ts ./
ENV HOST=0.0.0.0
USER bun
EXPOSE 3000
CMD ["bun","serve.ts"]


