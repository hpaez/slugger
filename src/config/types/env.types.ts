/** Bindings available to the Worker, as configured in `wrangler.jsonc` and secrets. */
export interface Env {
  /** D1 database holding links and clicks. */
  DB: D1Database;
  /** Secret mixed into visitor IDs; keep it stable once set. */
  VISITOR_ID_SALT?: string;
  /** Cloudflare Access team domain, e.g. `team.cloudflareaccess.com`. */
  ACCESS_TEAM_DOMAIN?: string;
  /** Application Audience (AUD) tag of the Access application that protects `/admin`. */
  ACCESS_AUD?: string;
  /** `disabled` turns sign-in off; honored only for requests to the local machine. */
  ADMIN_AUTH?: string;
}
