# Development image: runs the Worker locally with Wrangler and a local D1 database.
# Not used in production; Cloudflare runs the Worker from `wrangler deploy`.
#
# Debian (glibc) is required: workerd, the runtime behind `wrangler dev`,
# does not run on Alpine (musl).
FROM node:26.15.1-bookworm-slim

WORKDIR /app

# Install dependencies first so this layer is cached until the lockfile changes.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV WRANGLER_SEND_METRICS=false
EXPOSE 8787

# Apply pending D1 migrations to the local database, then serve on all
# interfaces so the Worker is reachable from the host. `--infer-origin-from-routes=false` keeps
# the host each request was sent to, which the admin panel checks (access.middleware.ts).
CMD ["sh", "-c", "npm run db:migrate:local && npx wrangler dev --infer-origin-from-routes=false --ip 0.0.0.0 --port 8787"]
