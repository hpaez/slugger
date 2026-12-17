import type { SqlBoolean } from './types/d1-rows.types';

/**
 * Converts a nullable boolean to SQLite's 0/1 representation.
 *
 * @param value - Boolean or null.
 * @returns 1, 0 or null.
 */
export function toSqlBoolean(value: boolean | null): SqlBoolean | null {
  if (value === null) {
    return null;
  }
  return value ? 1 : 0;
}
