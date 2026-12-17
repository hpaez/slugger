import type { PageProps } from '../../types/admin.types';

/**
 * Links page. For now it shows only the empty state; the table arrives with the link list.
 *
 * @param props - The page's translator.
 * @returns The page content.
 */
export function LinksPage({ t }: PageProps) {
  return (
    <>
      <div class="page-header">
        <h1>{t('links.title')}</h1>
      </div>
      <section class="card empty-state">
        <h2>{t('links.empty.title')}</h2>
        <p>{t('links.empty.body')}</p>
      </section>
    </>
  );
}
