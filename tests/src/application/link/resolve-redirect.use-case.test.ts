import { describe, expect, it } from 'vitest';
import { ResolveRedirectUseCase } from '../../../../src/application/link/resolve-redirect.use-case';
import {
  buildLink,
  FixedClock,
  InMemoryLinkRepository,
} from '../../../support/fakes';

const NOW = 1_000_000;

/** Builds the use case over the given links at a fixed time. */
function useCase(...links: ReturnType<typeof buildLink>[]) {
  return new ResolveRedirectUseCase(
    new InMemoryLinkRepository(links),
    new FixedClock(NOW),
  );
}

describe('ResolveRedirectUseCase', () => {
  it.each(['bad slug', 'admin', ''])(
    '[ERROR] does not resolve the invalid slug %j',
    async slug => {
      expect(await useCase(buildLink()).execute(slug)).toEqual({
        found: false,
      });
    },
  );

  it('[ERROR] does not resolve an unknown slug', async () => {
    expect(await useCase(buildLink()).execute('missing')).toEqual({
      found: false,
    });
  });

  it('[ERROR] does not resolve a paused link', async () => {
    expect(
      await useCase(buildLink({ isActive: false })).execute('promo'),
    ).toEqual({ found: false });
  });

  it('[ERROR] does not resolve an expired link', async () => {
    expect(
      await useCase(buildLink({ expiresAt: NOW })).execute('promo'),
    ).toEqual({ found: false });
  });

  it('[SUCCESS] resolves an active link, ignoring case, with the resolution time', async () => {
    const link = buildLink();
    expect(await useCase(link).execute('PROMO')).toEqual({
      found: true,
      link,
      resolvedAt: NOW,
    });
  });
});
