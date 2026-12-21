import type { Locale } from '../../infrastructure/i18n/types/i18n.types';

/** Text written once per supported language. */
export type LocalizedText = Readonly<Record<Locale, string>>;

/** Icons the personal page can draw next to a link. */
export type ProfileIcon =
  'github' | 'linkedin' | 'x' | 'instagram' | 'facebook';

/**
 * A link on the personal page. It points at a short link on this site, so every visit is
 * counted; the destination lives in the database, managed from the admin panel.
 */
export interface ProfileLink {
  /** Slug of the short link, e.g. `github` for `/github`. */
  slug: string;
  /** Text on the button. */
  label: string;
  /** Icon drawn on the button. */
  icon: ProfileIcon;
}

/** A project featured on the personal page, also reached through a short link. */
export interface ProfileProject {
  /** Slug of the short link to the project. */
  slug: string;
  /** Project name. */
  name: string;
  /** One sentence about the project. */
  description: LocalizedText;
}

/** A group of technologies, such as languages or cloud services. */
export interface SkillGroup {
  /** Name of the group. */
  title: LocalizedText;
  /** Technologies in the group. */
  skills: readonly string[];
}

/** The site owner, shown on the personal page at the root of the domain. */
export interface Profile {
  /** Full name. */
  name: string;
  /** Up to two letters, shown in place of a photo. */
  initials: string;
  /** Role and place, under the name. */
  headline: LocalizedText;
  /** A few sentences about the owner's work. */
  bio: LocalizedText;
  /** Technologies the owner works with, grouped. */
  skills: readonly SkillGroup[];
  /** Main links (profiles, contact). */
  links: readonly ProfileLink[];
  /** Featured projects. */
  projects: readonly ProfileProject[];
}
