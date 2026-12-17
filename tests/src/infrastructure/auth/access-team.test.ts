import { describe, expect, it } from 'vitest';
import {
  accessIssuer,
  accessTeamKeys,
} from '../../../../src/infrastructure/auth/access-team';

describe('accessIssuer', () => {
  it.each([
    [undefined],
    [''],
    ['example.com'],
    ['team.cloudflareaccess.com.evil.example'],
    ['http://team.cloudflareaccess.com'],
    ['https://team.cloudflareaccess.com/path'],
  ])('[ERROR] rejects %j', teamDomain => {
    expect(accessIssuer(teamDomain)).toBeUndefined();
  });

  it.each([
    ['team.cloudflareaccess.com'],
    ['https://team.cloudflareaccess.com'],
    ['https://team.cloudflareaccess.com/'],
    [' Team.CloudflareAccess.com '],
  ])('[SUCCESS] normalizes %j', teamDomain => {
    expect(accessIssuer(teamDomain)).toBe('https://team.cloudflareaccess.com');
  });
});

describe('accessTeamKeys', () => {
  it('[SUCCESS] reuses the key set of a team', () => {
    const issuer = 'https://team.cloudflareaccess.com';

    expect(accessTeamKeys(issuer)).toBe(accessTeamKeys(issuer));
    expect(accessTeamKeys('https://other.cloudflareaccess.com')).not.toBe(
      accessTeamKeys(issuer),
    );
  });
});
