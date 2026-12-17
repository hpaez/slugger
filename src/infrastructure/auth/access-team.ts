import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose';

const TEAM_DOMAIN = /^(?:https:\/\/)?([a-z0-9-]+\.cloudflareaccess\.com)\/?$/i;

/** Remote key sets by URL, kept for the life of the isolate so keys are fetched once. */
const keySets = new Map<string, JWTVerifyGetKey>();

/**
 * Normalizes a Cloudflare Access team domain to the issuer URL tokens carry.
 *
 * @param teamDomain - `team.cloudflareaccess.com`, with or without `https://`.
 * @returns `https://team.cloudflareaccess.com`, or undefined when the value is not a team domain.
 */
export function accessIssuer(teamDomain?: string): string | undefined {
  const host = TEAM_DOMAIN.exec(teamDomain?.trim() ?? '')?.[1];
  return host ? `https://${host.toLowerCase()}` : undefined;
}

/**
 * Returns the public keys of an Access team, fetched from its certs endpoint and cached.
 * jose refreshes them when a token names a key it has not seen, which covers key rotation.
 *
 * @param issuer - Team domain URL from {@link accessIssuer}.
 * @returns A key resolver for `jwtVerify`.
 */
export function accessTeamKeys(issuer: string): JWTVerifyGetKey {
  const url = `${issuer}/cdn-cgi/access/certs`;
  let keys = keySets.get(url);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(url));
    keySets.set(url, keys);
  }
  return keys;
}
