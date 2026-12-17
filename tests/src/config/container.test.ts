import { describe, expect, it } from 'vitest';
import { RecordClickUseCase } from '../../../src/application/click/record-click.use-case';
import { ResolveRedirectUseCase } from '../../../src/application/link/resolve-redirect.use-case';
import { buildContainer } from '../../../src/config/container';
import { createTestD1 } from '../../support/d1';

describe('buildContainer', () => {
  it('[SUCCESS] wires every use case, with or without a visitor ID salt', () => {
    for (const salt of [undefined, 'secret']) {
      const container = buildContainer({
        DB: createTestD1(),
        VISITOR_ID_SALT: salt,
      });
      expect(container.resolveRedirect).toBeInstanceOf(ResolveRedirectUseCase);
      expect(container.recordClick).toBeInstanceOf(RecordClickUseCase);
    }
  });
});
