/** Base class for rule violations in the domain, so adapters can tell them from crashes. */
export abstract class DomainError extends Error {
  /** Stable machine-readable code, e.g. for translated messages. */
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** A slug that breaks the format rules or is reserved. */
export class InvalidSlugError extends DomainError {
  readonly code = 'invalid-slug';
}

/** A destination that is not an absolute http(s) URL. */
export class InvalidDestinationUrlError extends DomainError {
  readonly code = 'invalid-destination-url';
}

/** A title that is too long. */
export class InvalidTitleError extends DomainError {
  readonly code = 'invalid-title';
}

/** An expiry time that has already passed. */
export class InvalidExpiryError extends DomainError {
  readonly code = 'invalid-expiry';
}

/** A slug that another link already uses, ignoring case. */
export class SlugTakenError extends DomainError {
  readonly code = 'slug-taken';
}

/** No link has the requested identifier. */
export class LinkNotFoundError extends DomainError {
  readonly code = 'link-not-found';
}
