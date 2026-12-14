FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate

# Development: hot reload (source di-mount dari compose.override)
FROM base AS dev
CMD ["npm", "run", "dev:tsx"]

# Production
# start pakai tsx (devDependency) agar sama dengan script `start`; ganti ke tsc + node dist bila ingin image lebih kecil
FROM base AS prod
ENV NODE_ENV=production
CMD ["npm", "start"]
