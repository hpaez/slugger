/** Bindings available to the Worker, as configured in `wrangler.jsonc` and secrets. */
export interface Env {
  /** D1 database holding links and clicks. */
  DB: D1Database;
  /** Secret mixed into visitor IDs; keep it stable once set. */
  VISITOR_ID_SALT?: string;
}
