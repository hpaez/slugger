import { Hono } from 'hono';
import { captureClick } from './clicks/capture';
import { insertClick } from './clicks/repository';
import { findRedirectTarget } from './links/repository';

/** Bindings available to the Worker, as configured in `wrangler.jsonc` and secrets. */
export interface Env {
  /** D1 database holding links and clicks. */
  DB: D1Database;
  /** Secret mixed into visitor IDs so they cannot be recomputed from an IP elsewhere. */
  VISITOR_ID_SALT?: string;
}

const app = new Hono<{ Bindings: Env }>();

/** Liveness probe used by local tooling and uptime checks. */
app.get('/healthz', c => c.json({ status: 'ok' }));

/**
 * Short link redirect. Responds with 302 (not 301) and no-store so browsers ask again
 * on every visit, which keeps each click countable. The click is recorded after the
 * response is sent, so storage never slows the redirect down.
 */
app.get('/:slug', async c => {
  const now = Date.now();
  const link = await findRedirectTarget(c.env.DB, c.req.param('slug'), now);
  if (!link) {
    return c.notFound();
  }

  const recordClick = async () => {
    try {
      const click = await captureClick({
        request: c.req.raw,
        linkId: link.id,
        now,
        visitorIdSalt: c.env.VISITOR_ID_SALT,
      });
      await insertClick(c.env.DB, click);
    } catch (error) {
      console.error('Failed to record click', { slug: link.slug, error });
    }
  };
  c.executionCtx.waitUntil(recordClick());

  c.header('Cache-Control', 'private, no-store, max-age=0');
  c.header('X-Robots-Tag', 'noindex');
  return c.redirect(link.destination_url, 302);
});

app.notFound(c => c.text('Not found', 404));

export default app;
