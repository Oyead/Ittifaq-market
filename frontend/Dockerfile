FROM node:23-slim AS deps

WORKDIR /app
RUN npm install -g pnpm@11.28.4
COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM node:23-slim AS dev

WORKDIR /app
RUN npm install -g pnpm@11.28.4
COPY --from=deps /app/node_modules ./node_modules
ENV NODE_ENV=development \
    PORT=3000 \
    HOSTNAME=0.0.0.0

EXPOSE 3000

CMD ["pnpm", "dev"]

FROM node:23-slim AS builder

WORKDIR /app
RUN npm install -g pnpm@11.28.4
COPY --from=deps /app/node_modules ./node_modules
COPY frontend/ ./
RUN pnpm build

FROM node:23-slim AS runner

WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN groupadd --system nodejs && useradd --system --gid nodejs --home-dir /app nodejs

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
RUN mkdir -p .next/cache && chown -R nodejs:nodejs /app/.next

USER nodejs

EXPOSE 3000

CMD ["node", "server.js"]
