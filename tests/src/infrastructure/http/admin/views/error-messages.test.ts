import { describe, expect, it } from 'vitest';
import { fieldErrorMessage } from '../../../../../../src/infrastructure/http/admin/views/error-messages';

describe('fieldErrorMessage', () => {
  it('[ERROR] falls back to the form summary for an unknown code', () => {
    expect(fieldErrorMessage('mystery')).toBe('form.errors');
  });

  it('[SUCCESS] finds the message for a known code', () => {
    expect(fieldErrorMessage('slug-taken')).toBe('error.slug-taken');
  });
});
