import { describe, expect, it } from 'vitest';
import { createApp } from '../../../../../src/infrastructure/http/app';
import { createTestD1 } from '../../../../support/d1';

describe('GET /healthz', () => {
  it('[SUCCESS] reports the service as up', async () => {
    const res = await createApp().request(
      '/healthz',
      {},
      { DB: createTestD1() },
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });
});
