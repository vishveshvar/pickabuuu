# ─── Build stage ────────────────────────────────────────────────────────────
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ─── Runtime stage ──────────────────────────────────────────────────────────
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Fonts for the OG image generator. Alpine ships none, so sharp renders SVG
# text as nothing and share cards come out with a blank space where the
# wishlist name should be. Noto covers Devanagari and Tamil, which matter for
# Indian names.
RUN apk add --no-cache fontconfig ttf-dejavu font-noto font-noto-devanagari && fc-cache -f

# Production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Compiled app + the assets needed at runtime (migrations + base schema + banners)
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist/banners ./banners
COPY scripts ./scripts
COPY schema.sql ./schema.sql
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh && mkdir -p /app/uploads

EXPOSE 4000

# Basic container healthcheck against the API (wget ships with alpine busybox).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:4000/api/health || exit 1

ENTRYPOINT ["./docker-entrypoint.sh"]
