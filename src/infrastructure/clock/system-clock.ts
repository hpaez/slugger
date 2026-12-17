import type { Clock } from '../../application/ports/clock';

/** Adapter: the real wall clock. */
export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }
}
