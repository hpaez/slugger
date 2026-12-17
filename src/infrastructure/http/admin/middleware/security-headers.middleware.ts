import { secureHeaders } from 'hono/secure-headers';

/**
 * Security headers for every panel response: a strict Content Security Policy that allows
 * only same-origin files (no inline scripts or styles) and forbids framing.
 */
export const adminSecurityHeaders = secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'"],
    imgSrc: ["'self'", 'data:'],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    baseUri: ["'none'"],
    objectSrc: ["'none'"],
  },
  referrerPolicy: 'same-origin',
});
