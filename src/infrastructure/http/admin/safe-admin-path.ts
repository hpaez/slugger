/** Where the panel returns when the requested target is not acceptable. */
export const ADMIN_HOME = '/admin';

const ADMIN_PATH = /^\/admin(\/[\w\-./]*)?$/;

/**
 * Accepts only paths inside the panel as a return target, which prevents open redirects
 * through the language switch.
 *
 * @param next - The requested return path, if any.
 * @returns The path itself when it is an admin path, otherwise {@link ADMIN_HOME}.
 */
export function safeAdminPath(next: string | undefined): string {
  return next !== undefined && ADMIN_PATH.test(next) && !next.includes('//')
    ? next
    : ADMIN_HOME;
}
