import { describe, expect, it } from 'vitest';
import type { StoredClick } from '../../../../../src/application/analytics/types/link-insights.types';
import {
  clicksCsv,
  CSV_HEADER,
  csvCell,
} from '../../../../../src/infrastructure/http/admin/clicks-csv';
import { buildBareClick, buildFullClick } from '../../../../support/fakes';

/**
 * Serves the given pages one by one, as the export use case would.
 *
 * @param pages - The pages.
 * @returns An async iterable over them.
 */
function pagesOf(...pages: StoredClick[][]): AsyncIterable<StoredClick[]> {
  return {
    [Symbol.asyncIterator]: () => {
      let next = 0;
      return {
        next: () => {
          const page = pages[next];
          next += 1;
          return Promise.resolve(
            page === undefined
              ? { done: true as const, value: undefined }
              : { done: false as const, value: page },
          );
        },
      };
    },
  };
}

describe('csvCell', () => {
  it.each([
    ['=HYPERLINK("x")', `"'=HYPERLINK(""x"")"`],
    ['+1', "'+1"],
    ['-1', "'-1"],
    ['@SUM(A1)', "'@SUM(A1)"],
    ['\tx', "'\tx"],
    ['\rx', `"'\rx"`],
    ['\nx', `"'\nx"`],
    ['\n=1+1', `"'\n=1+1"`],
    ['  =1+1', "'  =1+1"],
    ['\u00A0=1+1', "'\u00A0=1+1"],
    ['＝1+1', "'＝1+1"],
  ])('[ERROR] defuses text a spreadsheet would run: %j', (value, cell) => {
    expect(csvCell(value)).toBe(cell);
  });

  it.each([
    [undefined, ''],
    [true, 'true'],
    [false, 'false'],
    [-33.45, '-33.45'],
    ['plain', 'plain'],
    [' plain = text', ' plain = text'],
    ['a,b', '"a,b"'],
    ['say "hi"', '"say ""hi"""'],
    ['two\nlines', '"two\nlines"'],
  ])('[SUCCESS] writes %j as %j', (value, cell) => {
    expect(csvCell(value)).toBe(cell);
  });
});

describe('clicksCsv', () => {
  it('[SUCCESS] writes a byte order mark, the header and one line per click', async () => {
    const full: StoredClick = { ...buildFullClick(), id: 1 };
    const bare: StoredClick = {
      ...buildBareClick({ clickedAt: Date.UTC(2026, 0, 2), isBot: true }),
      id: 2,
    };

    const bytes = await new Response(
      clicksCsv(pagesOf([full], [], [bare])),
    ).arrayBuffer();
    // Keep the byte order mark, which a plain text() call would drop.
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
    const lines = text.split('\r\n');

    expect(
      text.startsWith('\uFEFFid,clicked_at_utc,clicked_at_ms,is_bot,'),
    ).toBe(true);
    expect(lines[0]).toBe(`\uFEFF${CSV_HEADER.trimEnd()}`);
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain(
      '1,2023-11-14T22:13:20.000Z,1700000000000,false,203.0.113.7,visitor-1,CL,',
    );
    expect(lines[1]).toContain(',-33.45,-70.66,America/Santiago,false,7418,');
    expect(lines[1]).toContain('"es-CL,es;q=0.9",es-CL,false,true');
    expect(lines[2]).toBe(
      `2,2026-01-02T00:00:00.000Z,${Date.UTC(2026, 0, 2).toString()},true${','.repeat(20)}direct${','.repeat(20)}`,
    );
    expect(CSV_HEADER.split(',')).toHaveLength(44);
    expect(lines[3]).toBe('');
  });

  it('[SUCCESS] stops reading when the download is cancelled', async () => {
    let finished = false;
    const endless: AsyncIterable<StoredClick[]> = {
      [Symbol.asyncIterator]: () => ({
        next: () =>
          Promise.resolve({
            done: false as const,
            value: [{ ...buildBareClick(), id: 1 }],
          }),
        return: () => {
          finished = true;
          return Promise.resolve({ done: true as const, value: undefined });
        },
      }),
    };
    const reader = clicksCsv(endless).getReader();

    await reader.read();
    await reader.read();
    await reader.cancel();

    expect(finished).toBe(true);
  });
});
