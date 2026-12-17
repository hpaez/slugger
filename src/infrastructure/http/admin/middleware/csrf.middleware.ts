import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { csrf } from 'hono/csrf';
import { createMiddleware } from 'hono/factory';
import type { AdminEnv } from '../types/admin.types';

/** Cookie that holds the CSRF token; forms repeat it in {@link CSRF_FIELD}. */
export const CSRF_COOKIE = 'slugger_csrf';

/** Hidden form field that carries the CSRF token. */
export const CSRF_FIELD = '_csrf';

const TOKEN_PATTERN = /^[0-9a-f]{64}$/;

/**
 * Makes a new random token.
 *
 * @returns 32 random bytes as hex.
 */
function newToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

/**
 * Compares two strings in time that does not depend on where they differ.
 *
 * @param a - First string.
 * @param b - Second string.
 * @returns Whether they are equal.
 */
function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let difference = 0;
  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}

/**
 * Refuses a forged request.
 *
 * @param c - Request context.
 * @returns A 403 response.
 */
function forbidden(c: Context<AdminEnv>): Response {
  c.header('Cache-Control', 'private, no-store');
  return c.text('Forbidden', 403);
}

/** Rejects form posts whose `Origin` or `Sec-Fetch-Site` shows another site. */
export const originCheck = csrf();

/**
 * Double-submit token: every page gets a random token in an `HttpOnly`, `SameSite=Strict`
 * cookie and in its forms, and every post must send both, equal. A page on another site can
 * neither read the cookie nor make the browser send it, so it cannot forge a post. This adds
 * to the origin check, for browsers or proxies that drop those headers.
 */
export const csrfTokenMiddleware = createMiddleware<AdminEnv>(
  async (c, next) => {
    const cookie = getCookie(c, CSRF_COOKIE);
    const token = cookie && TOKEN_PATTERN.test(cookie) ? cookie : newToken();

    if (c.req.method === 'POST') {
      const body = await c.req.parseBody();
      const submitted = body[CSRF_FIELD];
      if (
        token !== cookie ||
        typeof submitted !== 'string' ||
        !constantTimeEquals(submitted, token)
      ) {
        return forbidden(c);
      }
    } else if (token !== cookie) {
      setCookie(c, CSRF_COOKIE, token, {
        path: '/admin',
        httpOnly: true,
        sameSite: 'Strict',
        secure: new URL(c.req.url).protocol === 'https:',
      });
    }

    c.set('csrfToken', token);
    await next();
  },
);
