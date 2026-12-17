import type { ClickInsightsQuery } from '../ports/click-insights.query';
import type { StoredClick } from './types/link-insights.types';

/** Clicks read from storage at a time while exporting. */
export const EXPORT_PAGE_SIZE = 500;

/** Use case: every click of a link, oldest first, read in pages so memory stays flat. */
export class ExportClicksUseCase {
  constructor(private readonly clicks: ClickInsightsQuery) {}

  /**
   * Reads the clicks page by page. The caller has already checked that the link exists.
   *
   * @param linkId - The link.
   * @yields Pages of clicks, oldest first; never an empty page.
   */
  async *execute(linkId: number): AsyncGenerator<StoredClick[]> {
    let afterId = 0;
    for (;;) {
      // Each page starts after the previous one, so the reads must run in order.
      // eslint-disable-next-line no-await-in-loop
      const page = await this.clicks.clicksAfter(
        linkId,
        afterId,
        EXPORT_PAGE_SIZE,
      );
      if (page.length === 0) {
        return;
      }
      yield page;
      if (page.length < EXPORT_PAGE_SIZE) {
        return;
      }
      afterId = page[page.length - 1]?.id ?? afterId;
    }
  }
}
