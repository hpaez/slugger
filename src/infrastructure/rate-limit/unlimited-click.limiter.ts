import type { ClickLimiter } from '../../application/ports/click-limiter';

/** Adapter for a Worker without the rate limiting binding: every click is stored. */
export class UnlimitedClickLimiter implements ClickLimiter {
  allows(): Promise<boolean> {
    return Promise.resolve(true);
  }
}
