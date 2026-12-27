import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { ADMIN_AUTH_DISABLED } from '../../../../config/container';
import type { AdminEnv } from '../types/admin.types';

/** Header in which Cloudflare Access passes the signed-in user's token to the origin. */
export const ACCESS_TOKEN_HEADER = 'Cf-Access-Jwt-Assertion';

/**
 * Hosts of the local machine. This checks the host requested, which stops a website that points
 * its own domain at this computer (DNS rebinding), but a client on the network can forge it, so
 * the development port must also stay on 127.0.0.1 (`compose.yaml`). `wrangler dev` must run with
 * `--infer-origin-from-routes=false`: otherwise it replaces the host with the one in
 * `wrangler.jsonc` and the panel refuses every request.
 */
const LOCAL_HOSTS: ReadonlySet<string> = new Set([
  'localhost',
  '127.0.0.1',
  '[::1]',
]);

/** Shown only on the local machine, where a developer can act on it. */
const LOCAL_HINT =
  'Admin sign-in is not configured. For local development, set ADMIN_AUTH=disabled in .dev.vars.';

/**
 * Refuses the request without saying why, except to a developer on the local machine.
 *
 * @param c - Request context.
 * @param isLocal - Whether the request was made to the local machine.
 * @returns A 403 response that is never cached.
 */
function forbidden(c: Context<AdminEnv>, isLocal: boolean): Response {
  c.header('Cache-Control', 'private, no-store');
  return c.text(isLocal ? `Forbidden. ${LOCAL_HINT}` : 'Forbidden', 403);
}

/**
 * Lets a request into the panel only when Cloudflare Access vouches for it with a valid
 * token, and exposes who is signed in to the handlers. Turning sign-in off works only for
 * requests to the local machine, so the setting cannot open the panel in production.
 */
export const accessMiddleware = createMiddleware<AdminEnv>(async (c, next) => {
  const isLocal = LOCAL_HOSTS.has(new URL(c.req.url).hostname);
  if (c.env.ADMIN_AUTH === ADMIN_AUTH_DISABLED && !isLocal) {
    return forbidden(c, isLocal);
  }

  const admin = await c.var.container.authenticateAdmin.execute(
    c.req.header(ACCESS_TOKEN_HEADER),
  );
  if (!admin) {
    return forbidden(c, isLocal);
  }

  c.set('admin', admin);
  await next();
});
