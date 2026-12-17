import { describe, expect, it } from 'vitest';
import {
  EXPORT_PAGE_SIZE,
  ExportClicksUseCase,
} from '../../../../src/application/analytics/export-clicks.use-case';
import type { StoredClick } from '../../../../src/application/analytics/types/link-insights.types';
import type { ClickInsightsQuery } from '../../../../src/application/ports/click-insights.query';
import { buildBareClick } from '../../../support/fakes';

/**
 * A query over a fixed number of clicks, recording each page it serves.
 *
 * @param count - How many clicks the link has.
 * @returns The query and the pages asked for.
 */
function queryOf(count: number) {
  const all: StoredClick[] = Array.from({ length: count }, (_, i) => ({
    ...buildBareClick(),
    id: i + 1,
  }));
  const requests: number[] = [];
  const query = {
    clicksAfter: (_linkId: number, afterId: number, limit: number) => {
      requests.push(afterId);
      return Promise.resolve(all.filter(c => c.id > afterId).slice(0, limit));
    },
  } as unknown as ClickInsightsQuery;
  return { query, requests };
}

/**
 * Collects every page.
 *
 * @param pages - The pages.
 * @returns The pages' sizes.
 */
async function sizes(pages: AsyncIterable<StoredClick[]>) {
  const result: number[] = [];
  for await (const page of pages) {
    result.push(page.length);
  }
  return result;
}

describe('ExportClicksUseCase', () => {
  it('[ERROR] yields nothing for a link without clicks', async () => {
    const { query } = queryOf(0);

    expect(await sizes(new ExportClicksUseCase(query).execute(1))).toEqual([]);
  });

  it('[SUCCESS] reads every click in pages, each after the last one read', async () => {
    const { query, requests } = queryOf(2 * EXPORT_PAGE_SIZE + 3);

    expect(await sizes(new ExportClicksUseCase(query).execute(1))).toEqual([
      EXPORT_PAGE_SIZE,
      EXPORT_PAGE_SIZE,
      3,
    ]);
    expect(requests).toEqual([0, EXPORT_PAGE_SIZE, 2 * EXPORT_PAGE_SIZE]);
  });

  it('[SUCCESS] asks once more after a full last page', async () => {
    const { query, requests } = queryOf(EXPORT_PAGE_SIZE);

    expect(await sizes(new ExportClicksUseCase(query).execute(1))).toEqual([
      EXPORT_PAGE_SIZE,
    ]);
    expect(requests).toEqual([0, EXPORT_PAGE_SIZE]);
  });
});
