import type { PageProps } from '../../types/admin.types';
import { CsrfField } from '../components/csrf-field';

/** Properties of the delete confirmation. */
export interface DeleteLinkPageProps extends PageProps {
  /** Identifier of the link. */
  id: number;
  /** Slug of the link, to name it. */
  slug: string;
  /** The request's CSRF token. */
  csrfToken: string;
}

/**
 * Asks before deleting a link, since its clicks go with it.
 *
 * @param props - The link and page settings.
 * @returns The page content.
 */
export function DeleteLinkPage({
  id,
  slug,
  csrfToken,
  t,
}: DeleteLinkPageProps) {
  return (
    <section class="card confirm">
      <h1>{t('delete.title', { slug })}</h1>
      <p>{t('delete.body')}</p>
      <form
        class="form-actions"
        method="post"
        action={`/admin/links/${id.toString()}/delete`}
      >
        <CsrfField token={csrfToken} />
        <button type="submit" class="button-danger">
          {t('delete.confirm')}
        </button>
        <a class="button-secondary" href="/admin">
          {t('form.cancel')}
        </a>
      </form>
    </section>
  );
}
