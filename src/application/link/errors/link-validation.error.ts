import { DomainError } from '../../../domain/shared/errors';
import type { LinkFieldErrors } from '../types/manage-link.types';

/** One or more fields of a link form break the rules; each field names its error code. */
export class LinkValidationError extends DomainError {
  readonly code = 'invalid-link';

  constructor(readonly fields: LinkFieldErrors) {
    super(`Invalid fields: ${Object.keys(fields).join(', ')}`);
  }
}
