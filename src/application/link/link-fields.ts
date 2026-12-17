import { DestinationUrl } from '../../domain/link/destination-url';
import { assertFutureExpiry, normalizeTitle } from '../../domain/link/link';
import type { LinkDetails } from '../../domain/link/types/link.types';
import { DomainError } from '../../domain/shared/errors';
import { LinkValidationError } from './errors/link-validation.error';
import type {
  LinkField,
  LinkFieldErrors,
  UpdateLinkInput,
} from './types/manage-link.types';

/**
 * Runs a validation and records its domain error under a field instead of throwing, so a
 * form can show every problem at once.
 *
 * @param errors - Errors collected so far; mutated.
 * @param field - Field the validation belongs to.
 * @param validate - Validation that throws a DomainError on bad input.
 * @returns The validation's result, or undefined when it failed.
 */
export function collect<T>(
  errors: LinkFieldErrors,
  field: LinkField,
  validate: () => T,
): T | undefined {
  try {
    return validate();
  } catch (error) {
    if (error instanceof DomainError) {
      errors[field] ??= error.code;
      return undefined;
    }
    throw error;
  }
}

/**
 * Validates destination, title and expiry together and builds the link details.
 *
 * @param input - Values as entered.
 * @param errors - Errors collected so far, e.g. for the slug; mutated.
 * @param now - Current time.
 * @param currentExpiry - Expiry the link already has; keeping it is always allowed.
 * @returns The details.
 * @throws LinkValidationError when any field, including earlier ones, failed.
 */
export function readDetails(
  input: UpdateLinkInput,
  errors: LinkFieldErrors,
  now: number,
  currentExpiry?: number,
): LinkDetails {
  const destinationUrl = collect(errors, 'destinationUrl', () =>
    DestinationUrl.create(input.destinationUrl.trim()),
  );
  const title = collect(errors, 'title', () => normalizeTitle(input.title));
  if (input.expiresAt !== currentExpiry) {
    collect(errors, 'expiresAt', () => {
      assertFutureExpiry(input.expiresAt, now);
    });
  }
  if (!destinationUrl || Object.keys(errors).length > 0) {
    throw new LinkValidationError(errors);
  }
  return { destinationUrl, title, expiresAt: input.expiresAt };
}
