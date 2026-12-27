import { Hono } from 'hono';
import { toClickRequestContext } from '../click-request-context';
import type { AppEnv } from '../types/http.types';

/**
 * Short link redirects. Answers 302 (not 301) with no-store so browsers ask again on every
 * visit, which keeps each click countable. The click is recorded after the response is
 * sent (waitUntil), so storage never slows the redirect down.
 */
export const redirectRoutes = new Hono<AppEnv>().get('/:slug', async c => {
  const rateLimiter = c.env.REDIRECT_RATE_LIMITER;
  if (!rateLimiter) {
    return c.text('Rate limiter unavailable', 503);
  }
  const { success } = await rateLimiter.limit({
    key: c.req.header('cf-connecting-ip') ?? 'unknown',
  });
  if (!success) {
    c.header('Retry-After', '60');
    return c.text('Too many requests', 429);
  }

  const { resolveRedirect, recordClick } = c.var.container;
  const resolution = await resolveRedirect.execute(c.req.param('slug'));
  if (!resolution.found) {
    return c.notFound();
  }

  const { link, resolvedAt } = resolution;
  const request = toClickRequestContext(c.req.raw);
  c.executionCtx.waitUntil(
    recordClick
      .execute({ linkId: link.id, clickedAt: resolvedAt, request })
      .catch((error: unknown) => {
        console.error('Failed to record click', {
          slug: link.slug.value,
          error,
        });
      }),
  );

  c.header('Cache-Control', 'private, no-store, max-age=0');
  c.header('X-Robots-Tag', 'noindex');
  return c.redirect(link.destinationUrl.value, 302);
});
