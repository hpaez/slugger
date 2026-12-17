import type { Container } from '../../../config/types/container.types';
import type { Env } from '../../../config/types/env.types';

/** Hono environment shared by every route: Worker bindings and per-request variables. */
export interface AppEnv {
  /** Worker bindings. */
  Bindings: Env;
  /** Values set by middleware for the handlers. */
  Variables: {
    /** Use cases wired for this request's bindings. */
    container: Container;
  };
}
