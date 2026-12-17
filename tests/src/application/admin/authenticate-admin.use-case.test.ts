import { describe, expect, it, vi } from 'vitest';
import { AuthenticateAdminUseCase } from '../../../../src/application/admin/authenticate-admin.use-case';
import type { AccessTokenVerifier } from '../../../../src/application/ports/access-token-verifier';

describe('AuthenticateAdminUseCase', () => {
  it('[ERROR] refuses what the verifier refuses', async () => {
    const verifier: AccessTokenVerifier = {
      verify: () => Promise.resolve(undefined),
    };

    expect(
      await new AuthenticateAdminUseCase(verifier).execute('token'),
    ).toBeUndefined();
  });

  it('[SUCCESS] returns the identity the verifier vouches for', async () => {
    const identity = { email: 'hugo@example.com', subject: 'user-123' };
    const verify = vi.fn(() => Promise.resolve(identity));

    expect(
      await new AuthenticateAdminUseCase({ verify }).execute('token'),
    ).toEqual(identity);
    expect(verify).toHaveBeenCalledWith('token');
  });
});
