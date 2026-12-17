import type { en } from '../catalogs/en';
import type { LOCALES } from '../locale-negotiation';

/** A language the admin panel is translated into. */
export type Locale = (typeof LOCALES)[number];

/** Identifier of a translatable message; English defines the full set. */
export type MessageKey = keyof typeof en;

/** A complete message catalog: every key must have a translation. */
export type Messages = Record<MessageKey, string>;

/** Values that fill `{name}` placeholders in a message. */
export type MessageParams = Record<string, string | number>;

/** Translates a message key into the bound locale. */
export type Translator = (key: MessageKey, params?: MessageParams) => string;
