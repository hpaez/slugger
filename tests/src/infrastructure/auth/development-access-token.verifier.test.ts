import { describe, expect, it } from 'vitest';
import {
  DEVELOPMENT_ADMIN,
  DevelopmentAccessTokenVerifier,
} from '../../../../src/infrastructure/auth/development-access-token.verifier';

describe('DevelopmentAccessTokenVerifier', () => {
  it('[SUCCESS] accepts any request as the development admin', async () => {
    const identity = await new DevelopmentAccessTokenVerifier().verify();

    expect(identity).toEqual(DEVELOPMENT_ADMIN);
    expect(identity).not.toBe(DEVELOPMENT_ADMIN);
  });
});
