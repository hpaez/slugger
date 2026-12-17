import { Hono } from "hono";

/** Bindings available to the Worker, as configured in `wrangler.jsonc`. */
export interface Env {
  /** D1 database holding links and clicks. */
  DB: D1Database;
}

const app = new Hono<{ Bindings: Env }>();

/** Liveness probe used by local tooling and uptime checks. */
app.get("/healthz", (c) => c.json({ status: "ok" }));

export default app;
