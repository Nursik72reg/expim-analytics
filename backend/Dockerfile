FROM node:20-slim AS build
# инструменты сборки better-sqlite3 — на случай, если для платформы нет готового бинарника
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production DB_PATH=/data/app.db PORT=3001
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY migrations ./migrations
COPY sql ./sql
COPY mocks ./mocks
EXPOSE 3001
CMD ["node", "dist/main.js"]
