# Build multi-stage pipeline
FROM node:22-alpine AS build_stage

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy sources for compilation
COPY . .

# Run build step
RUN npm run build

# Production runtime container
FROM node:22-alpine AS run_stage

WORKDIR /app
ENV NODE_ENV=production

# Copy only compiled outputs and production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy from build_stage
COPY --from=build_stage /app/dist ./dist
COPY --from=build_stage /app/data ./data
COPY --from=build_stage /app/server_db.ts /app/server.ts ./

# tsx or standard transpilation runner dependencies are pre-cached in production
RUN npm install -g tsx

EXPOSE 3000

# Standalone start command
CMD ["node", "dist/server.cjs"]
