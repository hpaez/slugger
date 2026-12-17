import type { PageProps } from '../../types/admin.types';

/**
 * Shown when a link in the URL does not exist.
 *
 * @param props - Page settings.
 * @returns The page content.
 */
export function NotFoundPage({ t }: PageProps) {
  return (
    <section class="card empty-state">
      <h1>{t('notFound.title')}</h1>
      <p>{t('notFound.body')}</p>
      <p>
        <a href="/admin">{t('notFound.back')}</a>
      </p>
    </section>
  );
}
