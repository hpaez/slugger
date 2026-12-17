import type { Click } from './types/click.types';

/** Port: storage of clicks. */
export interface ClickRepository {
  /** Stores a click. */
  save(click: Click): Promise<void>;
}
