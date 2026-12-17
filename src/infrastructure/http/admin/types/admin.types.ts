import type { Child } from 'hono/jsx';
import type { AdminIdentity } from '../../../../application/admin/types/admin-identity.types';
import type { Locale, Translator } from '../../../i18n/types/i18n.types';
import type { ListLinksResult } from '../../../../application/link/types/list-links.types';
import type { AppEnv } from '../../types/http.types';
import type { Notice } from '../link-form';

/** Hono environment of the admin panel: the app's plus the signed-in admin and language. */
export interface AdminEnv {
  /** Worker bindings. */
  Bindings: AppEnv['Bindings'];
  /** Values set by middleware for the handlers. */
  Variables: AppEnv['Variables'] & {
    /** Who is signed in, as verified by the access middleware. */
    admin: AdminIdentity;
    /** Language the page renders in. */
    locale: Locale;
    /** Translator bound to {@link locale}. */
    t: Translator;
    /** Token that this request's forms must send back. */
    csrfToken: string;
  };
}

/** Properties of the shared admin page shell. */
export interface LayoutProps {
  /** Language of the page. */
  locale: Locale;
  /** Translator bound to the page's language. */
  t: Translator;
  /** Who is signed in. */
  admin: AdminIdentity;
  /** Page title, shown before the app name in the browser tab. */
  title: string;
  /** Current path: marks the active navigation item and is the return target of the language switch. */
  path: string;
  /** Page content. */
  children?: Child;
}

/** Properties shared by admin pages. */
export interface PageProps {
  /** Language of the page. */
  locale: Locale;
  /** Translator bound to the page's language. */
  t: Translator;
  /** IANA time zone for dates. */
  timeZone: string;
}

/** Properties of the link list page. */
export interface LinksPageProps extends PageProps {
  /** Host the short links live on, e.g. `hpaez.link`. */
  shortHost: string;
  /** Rows and the criteria applied. */
  result: ListLinksResult;
  /** The request's CSRF token, for the pause and resume buttons. */
  csrfToken: string;
  /** Confirmation of what just happened, if anything. */
  notice?: {
    /** What happened. */
    kind: Notice;
    /** Slug of the link it happened to. */
    slug: string;
  };
}
