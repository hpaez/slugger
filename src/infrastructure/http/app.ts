import { Hono } from 'hono';
import { buildContainer } from '../../config/container';
import type { Container } from '../../config/types/container.types';
import type { Env } from '../../config/types/env.types';
import { adminRoutes } from './admin/admin.routes';
import { healthRoutes } from './routes/health.routes';
import { homeRoutes } from './home/home.routes';
import { redirectRoutes } from './routes/redirect.routes';
import type { AppEnv } from './types/http.types';

/** Builds the use cases for a request; replaceable in tests. */
export type ContainerFactory = (env: Env) => Container;

/**
 * Creates the HTTP application (driving adapter). Fixed routes are registered before the
 * slug route so they never collide with slugs.
 *
 * @param containerFactory - How to wire the use cases; defaults to the composition root.
 * @returns The Hono application, which is also the Worker's fetch handler.
 */
export function createApp(
  containerFactory: ContainerFactory = buildContainer,
): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.use('*', async (c, next) => {
    c.set('container', containerFactory(c.env));
    await next();
  });

  app.route('/', healthRoutes);
  app.route('/', homeRoutes);
  app.route('/admin', adminRoutes);
  app.route('/', redirectRoutes);
  app.notFound(c => c.text('Not found', 404));

  return app;
}
