import { Hono } from "hono";

/** Bindings available to the Worker. Extended as features are added. */
export type Env = Record<string, never>;

const app = new Hono<{ Bindings: Env }>();

/** Liveness probe used by local tooling and uptime checks. */
app.get("/healthz", (c) => c.json({ status: "ok" }));

export default app;
