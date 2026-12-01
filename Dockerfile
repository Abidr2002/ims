# ========================================================
# STAGE 1: Build Frontend React / Vite
# ========================================================
FROM node:22-bookworm-slim AS client-builder
WORKDIR /build/client

COPY client/package*.json ./
RUN npm install

COPY client/ ./
RUN npm run build

# ========================================================
# STAGE 2: Build Backend Node.js / TypeScript
# ========================================================
FROM node:22-bookworm-slim AS server-builder
WORKDIR /build/server

COPY server/package*.json ./
RUN npm install

COPY server/ ./
RUN npx prisma generate
RUN npm run build

# ========================================================
# STAGE 3: Final All-in-One Runtime Container
# ========================================================
FROM node:22-bookworm-slim AS runtime

# Install PostgreSQL, Nginx, and utility tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    postgresql \
    postgresql-contrib \
    nginx \
    bash \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Setup directory for frontend assets in Nginx
RUN rm -rf /var/www/html/*
COPY --from=client-builder /build/client/dist /var/www/html
COPY docker/nginx.conf /etc/nginx/sites-available/default
RUN rm -f /etc/nginx/sites-enabled/default && ln -s /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default

# Setup directory for backend application
WORKDIR /app/server
COPY server/package*.json ./
COPY server/prisma ./prisma
COPY --from=server-builder /build/server/dist ./dist

# Install production dependencies + prisma CLI & tsx for runtime migrations & seed
RUN npm install --omit=dev && npm install prisma@^5.22.0 tsx@^4.19.2
RUN npx prisma generate

# Copy entrypoint script
COPY docker/entrypoint.sh /entrypoint.sh
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

# Environment Defaults
ENV NODE_ENV=production \
    PORT=5000 \
    PGDATA="/var/lib/postgresql/data"

# Port 80 for Nginx (Web UI & API Proxy), Port 5432 for direct DB access if mapped
EXPOSE 80 5432

# Persistent volume for PostgreSQL database
VOLUME ["/var/lib/postgresql/data"]

ENTRYPOINT ["/entrypoint.sh"]
