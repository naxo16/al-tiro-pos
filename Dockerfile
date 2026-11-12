# 1. Base image con Node.js 20 LTS Alpine
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl libc6-compat

# 2. Instalación de dependencias
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# 3. Build de la aplicación
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
RUN npx prisma generate
RUN npm run build

# 4. Imagen final para ejecución
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/package.json ./
COPY --from=builder /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/public ./public

# Directorio de persistencia para base de datos SQLite
RUN mkdir -p /app/data
ENV DATABASE_URL="file:/app/data/altiro.db"

EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push && node node_modules/tsx/dist/cli.mjs prisma/seed.ts && npm run start"]
