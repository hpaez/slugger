import { describe, expect, it } from 'vitest';
import {
  ADMIN_HOME,
  safeAdminPath,
} from '../../../../../src/infrastructure/http/admin/safe-admin-path';

describe('safeAdminPath', () => {
  it.each([
    ['https://evil.example/admin'],
    ['//evil.example'],
    ['/admin//evil.example'],
    ['/administrator'],
    ['/promo'],
    [''],
    [undefined],
  ])('[ERROR] replaces %j with the panel home', next => {
    expect(safeAdminPath(next)).toBe(ADMIN_HOME);
  });

  it.each([['/admin'], ['/admin/links/5']])(
    '[SUCCESS] keeps the admin path %s',
    next => {
      expect(safeAdminPath(next)).toBe(next);
    },
  );
});
