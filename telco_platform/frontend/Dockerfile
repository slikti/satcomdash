# ---------- deps ----------
FROM node:20-alpine AS deps
WORKDIR /app

# Копируем манифесты; lockfile может отсутствовать — это ок
COPY package.json ./
# "звёздочка" сделает команду успешной даже если lockfile'а нет
COPY package-lock.json* ./

# Если есть lockfile -> npm ci, иначе -> npm install
RUN if [ -f package-lock.json ]; then \
      echo "Using npm ci"; npm ci --quiet; \
    else \
      echo "No package-lock.json, using npm install"; npm install --silent; \
    fi

# ---------- build ----------
FROM node:20-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- run ----------
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Копируем только то, что нужно рантайму
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000
CMD ["node","node_modules/next/dist/bin/next","start","-H","0.0.0.0","-p","3000"]
