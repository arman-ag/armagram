FROM node:20-alpine

WORKDIR /app

RUN corepack enable

COPY package.json package-lock.json* ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
RUN npm run build

EXPOSE 3001

CMD ["node", "dist/server.js"]
