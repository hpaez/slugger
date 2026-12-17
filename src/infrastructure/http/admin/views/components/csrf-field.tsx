import { CSRF_FIELD } from '../../middleware/csrf.middleware';

/** Properties of the CSRF field. */
interface CsrfFieldProps {
  /** The request's CSRF token. */
  token: string;
}

/**
 * Hidden field that proves a form was served by this panel.
 *
 * @param props - The token to repeat.
 * @returns The hidden input.
 */
export function CsrfField({ token }: CsrfFieldProps) {
  return <input type="hidden" name={CSRF_FIELD} value={token} />;
}
