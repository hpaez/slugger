import { describe, expect, it } from 'vitest';
import { classifyReferrer } from '../../../../src/domain/click/referrer-classifier';

describe('classifyReferrer', () => {
  it('[ERROR] keeps a malformed referrer as other', () => {
    expect(classifyReferrer('not a url')).toEqual({
      referrer: 'not a url',
      referrerHost: undefined,
      referrerType: 'other',
    });
  });

  it.each([
    [undefined, 'direct', undefined],
    ['', 'direct', undefined],
    [
      'https://l.instagram.com/?u=https%3A%2F%2Fhpaez.link%2Fx',
      'social',
      'l.instagram.com',
    ],
    ['https://t.co/abc', 'social', 't.co'],
    ['https://www.google.cl/', 'search', 'google.cl'],
    ['https://news.google.com/', 'search', 'news.google.com'],
    ['https://mail.google.com/', 'email', 'mail.google.com'],
    ['https://blog.example.com/post', 'other', 'blog.example.com'],
  ])('[SUCCESS] classifies %j as %s', (referrer, type, host) => {
    const result = classifyReferrer(referrer);
    expect(result.referrerType).toBe(type);
    expect(result.referrerHost).toBe(host);
  });
});
