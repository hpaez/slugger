import { describe, expect, it } from 'vitest';
import { RejectingAccessTokenVerifier } from '../../../../src/infrastructure/auth/rejecting-access-token.verifier';

describe('RejectingAccessTokenVerifier', () => {
  it('[ERROR] refuses every token', async () => {
    expect(await new RejectingAccessTokenVerifier().verify()).toBeUndefined();
  });
});
