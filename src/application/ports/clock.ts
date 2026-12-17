/** Port: the current time, injectable so use cases are deterministic in tests. */
export interface Clock {
  /** Current time in Unix epoch milliseconds (UTC). */
  now(): number;
}
