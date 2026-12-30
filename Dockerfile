# Kalesh: the Node server (TypeScript run as is) plus the built web app. Build dist/web first: npm run build.
FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=3000 WEB_DIR=dist/web DB_PATH=/data/kalesh.db
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
COPY dist/web ./dist/web
# The commit being built: answered on /version and read from the label by the server's deploy script.
ARG COMMIT=dev
ENV COMMIT=$COMMIT
LABEL org.opencontainers.image.revision=$COMMIT
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# The start script from package.json, run directly so the server gets stop signals.
CMD ["node", "--experimental-strip-types", "--disable-warning=ExperimentalWarning", "src/server/main.ts"]
