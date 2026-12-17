import { Hono } from 'hono';
import type { AppEnv } from '../types/http.types';

/** Liveness probe used by local tooling and uptime checks. */
export const healthRoutes = new Hono<AppEnv>().get('/healthz', c =>
  c.json({ status: 'ok' }),
);
