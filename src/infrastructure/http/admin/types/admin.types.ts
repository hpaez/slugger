import type { Child } from 'hono/jsx';
import type { Locale, Translator } from '../../../i18n/types/i18n.types';
import type { AppEnv } from '../../types/http.types';

/** Hono environment of the admin panel: the app's plus the request's language. */
export interface AdminEnv {
  /** Worker bindings. */
  Bindings: AppEnv['Bindings'];
  /** Values set by middleware for the handlers. */
  Variables: AppEnv['Variables'] & {
    /** Language the page renders in. */
    locale: Locale;
    /** Translator bound to {@link locale}. */
    t: Translator;
  };
}

/** Properties of the shared admin page shell. */
export interface LayoutProps {
  /** Language of the page. */
  locale: Locale;
  /** Translator bound to the page's language. */
  t: Translator;
  /** Page title, shown before the app name in the browser tab. */
  title: string;
  /** Current path: marks the active navigation item and is the return target of the language switch. */
  path: string;
  /** Page content. */
  children?: Child;
}

/** Properties shared by admin pages. */
export interface PageProps {
  /** Translator bound to the page's language. */
  t: Translator;
}
