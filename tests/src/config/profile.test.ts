import { describe, expect, it } from 'vitest';
import { PROFILE } from '../../../src/config/profile';
import { Slug } from '../../../src/domain/link/slug';

const slugs = [
  ...PROFILE.links.map(link => link.slug),
  ...PROFILE.projects.map(project => project.slug),
];

describe('PROFILE', () => {
  it.each(slugs)('[ERROR] %s is a valid, unreserved slug', slug => {
    expect(() => Slug.create(slug)).not.toThrow();
  });

  it('[ERROR] no two entries share a short link', () => {
    const normalized = slugs.map(slug => slug.toLowerCase());

    expect(new Set(normalized).size).toBe(normalized.length);
  });

  it('[SUCCESS] every text is written in English and Spanish', () => {
    const texts = [
      PROFILE.headline,
      PROFILE.bio,
      ...PROFILE.skills.map(group => group.title),
      ...PROFILE.projects.map(project => project.description),
    ];

    for (const text of texts) {
      expect(text.en.trim()).not.toBe('');
      expect(text.es.trim()).not.toBe('');
    }
  });

  it('[SUCCESS] every skill group lists at least one skill', () => {
    for (const group of PROFILE.skills) {
      expect(group.skills.length, group.title.en).toBeGreaterThan(0);
    }
  });

  it('[SUCCESS] initials fit the avatar', () => {
    expect(PROFILE.initials).toMatch(/^\p{Lu}{1,2}$/u);
  });
});
