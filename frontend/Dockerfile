FROM node:22-slim AS construcao
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Vão para dentro do JavaScript do navegador: valem na construção, não ao iniciar
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SITE_URL
RUN SAIDA_PARA_DOCKER=1 npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3001
COPY --from=construcao /app/.next/standalone ./
COPY --from=construcao /app/.next/static ./.next/static
USER node
EXPOSE 3001
CMD ["node", "server.js"]
