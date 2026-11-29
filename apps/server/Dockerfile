# Fecha y hora: 2026-11-29 07:52:00-04:00
# Dockerfile del Microservicio AIPosts Server (Motor de Bots, Proxy API, IA, Webhooks y Baileys) para Linveo VPS
FROM node:22-alpine

WORKDIR /app
ENV TZ=America/Caracas
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY packages/core ./packages/core
COPY apps/server ./apps/server

RUN npm ci
RUN npm run build --workspace=@aiposts/core
RUN npm run build --workspace=@aiposts/server

EXPOSE 4090
CMD ["node", "apps/server/dist/index.js"]
