import type { CreateLinkInput } from '../../../application/link/types/manage-link.types';
import type { Link } from '../../../domain/link/link';
import {
  epochToZonedDateTime,
  zonedDateTimeToEpoch,
} from '../../i18n/zoned-time';

/** The link form's fields as text, exactly as typed, so a rejected form can be shown again. */
export interface LinkFormValues {
  /** Slug; empty for a random one. */
  slug: string;
  /** Destination URL. */
  destinationUrl: string;
  /** Title; empty for none. */
  title: string;
  /** `datetime-local` value; empty for no expiry. */
  expiresAt: string;
}

/** Events the link list can announce after a redirect. */
export const NOTICES = [
  'created',
  'updated',
  'paused',
  'resumed',
  'deleted',
] as const;

/** A confirmation shown above the link list. */
export type Notice = (typeof NOTICES)[number];

/** Longest value kept from any field; the domain rejects anything longer anyway. */
const MAX_FIELD_LENGTH = 4096;

/**
 * Reads the link form from a parsed request body. Files and repeated fields are ignored.
 *
 * @param body - Result of `parseBody()`.
 * @returns The field values.
 */
export function readLinkForm(body: Record<string, unknown>): LinkFormValues {
  const field = (name: string) => {
    const value = body[name];
    return typeof value === 'string' ? value.slice(0, MAX_FIELD_LENGTH) : '';
  };
  return {
    slug: field('slug'),
    destinationUrl: field('destinationUrl'),
    title: field('title'),
    expiresAt: field('expiresAt'),
  };
}

/**
 * Turns form values into use-case input, reading the expiry in the admin's time zone.
 *
 * @param values - Field values.
 * @param timeZone - IANA time zone of the panel.
 * @returns Input for creating or updating a link.
 */
export function toLinkInput(
  values: LinkFormValues,
  timeZone: string,
): CreateLinkInput {
  const expiresAt = values.expiresAt.trim();
  return {
    slug: values.slug,
    destinationUrl: values.destinationUrl,
    title: values.title,
    expiresAt: expiresAt
      ? zonedDateTimeToEpoch(expiresAt, timeZone)
      : undefined,
  };
}

/**
 * Fills the form from a stored link, for editing.
 *
 * @param link - The link.
 * @param timeZone - IANA time zone of the panel.
 * @returns The field values.
 */
export function linkFormValues(link: Link, timeZone: string): LinkFormValues {
  return {
    slug: link.slug.value,
    destinationUrl: link.destinationUrl.value,
    title: link.title ?? '',
    expiresAt:
      link.expiresAt === undefined
        ? ''
        : epochToZonedDateTime(link.expiresAt, timeZone),
  };
}

/** An empty form, for a new link. */
export const EMPTY_LINK_FORM: Readonly<LinkFormValues> = {
  slug: '',
  destinationUrl: '',
  title: '',
  expiresAt: '',
};

/**
 * Reads the confirmation to show above the list, ignoring unknown values.
 *
 * @param notice - Raw `notice` query parameter.
 * @returns The notice, if valid.
 */
export function parseNotice(notice?: string): Notice | undefined {
  return (NOTICES as readonly (string | undefined)[]).includes(notice)
    ? (notice as Notice)
    : undefined;
}

/**
 * Builds the link list URL that announces what just happened to a link.
 *
 * @param notice - What happened.
 * @param slug - Which link.
 * @returns A path under `/admin`.
 */
export function noticeHref(notice: Notice, slug: string): string {
  return `/admin?${new URLSearchParams({ notice, slug }).toString()}`;
}
