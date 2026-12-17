import { describe, expect, it } from 'vitest';
import worker from '../../src/index';
import { createTestD1 } from '../support/d1';

describe('Worker entry point', () => {
  it('[SUCCESS] exports the HTTP application as the fetch handler', async () => {
    const res = await worker.request('/healthz', {}, { DB: createTestD1() });
    expect(res.status).toBe(200);
  });
});
