import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { SITE_URL, SUPPORT_EMAIL } from '../site';
import { SITE_URL as SEO_SITE_URL } from '../seo';
import sitemap from '../../app/sitemap';

describe('site constants', () => {
  it('SUPPORT_EMAIL looks like an email address', () => {
    expect(SUPPORT_EMAIL).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/);
  });

  it('seo re-exports the same SITE_URL', () => {
    expect(SEO_SITE_URL).toBe(SITE_URL);
  });

  it('sitemap includes privacy and support pages', () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain(`${SITE_URL}/privacy`);
    expect(urls).toContain(`${SITE_URL}/support`);
  });

  it('privacy page does not claim stats contain no names', () => {
    const src = readFileSync(resolve(__dirname, '../../app/privacy/page.tsx'), 'utf8');
    expect(src).not.toMatch(/contain no player names/);
  });
});
