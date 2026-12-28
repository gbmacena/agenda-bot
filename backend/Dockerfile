# O Prisma precisa do openssl nas duas etapas
FROM node:22-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS construcao
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

FROM base
ENV NODE_ENV=production
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci --omit=dev && npx prisma generate && npm cache clean --force
COPY --from=construcao /app/dist ./dist
USER node
EXPOSE 3000
# As migrações rodam antes de a API aceitar pedidos
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main"]
