# Development image: runs the Worker locally with Wrangler and a local D1 database.
# Not used in production; Cloudflare runs the Worker from `wrangler deploy`.
#
# Debian (glibc) is required: workerd, the runtime behind `wrangler dev`,
# does not run on Alpine (musl).
FROM node:22-bookworm-slim

WORKDIR /app

# Install dependencies first so this layer is cached until the lockfile changes.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Wrangler must listen on all interfaces to be reachable from the host.
ENV WRANGLER_SEND_METRICS=false
EXPOSE 8787

CMD ["npx", "wrangler", "dev", "--ip", "0.0.0.0", "--port", "8787", "--persist-to", "/app/.wrangler/state"]
