import type { SqlBoolean } from './types/d1-rows.types';

/**
 * Converts an optional boolean to SQLite's 0/1 representation.
 *
 * @param value - Boolean, or undefined when unknown.
 * @returns 1, 0, or NULL for an unknown value.
 */
export function toSqlBoolean(value?: boolean): SqlBoolean | null {
  if (value === undefined) {
    return null;
  }
  return value ? 1 : 0;
}
