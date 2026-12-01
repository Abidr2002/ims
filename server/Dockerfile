# ========================================================
# STAGE 1: Build TypeScript Backend
# ========================================================
FROM node:22-bookworm-slim AS builder
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . ./
RUN npx prisma generate
RUN npm run build

# ========================================================
# STAGE 2: Backend Runtime
# ========================================================
FROM node:22-bookworm-slim AS runner
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma
COPY --from=builder /app/dist ./dist

# Install production dependencies + prisma CLI & tsx for migrations/seeds
RUN npm install --omit=dev && npm install prisma@^5.22.0 tsx@^4.19.2
RUN npx prisma generate

COPY docker-entrypoint.sh /entrypoint.sh
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

ENV NODE_ENV=production \
    PORT=5000

EXPOSE 5000

ENTRYPOINT ["/entrypoint.sh"]
