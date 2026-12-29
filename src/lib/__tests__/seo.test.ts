import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sitemap from '@/app/sitemap';
import { ogImage, pageMetadata, SITE_URL } from '../seo';

const paths = sitemap().map(({ url }) => url.replace(SITE_URL, '') || '/');

describe('link preview images', () => {
  it.each(paths)('%s has an image that exists', (path) => {
    const { openGraph, twitter } = pageMetadata({ path, title: 't', description: 'd' });
    expect(openGraph?.images).toEqual([ogImage(path)]);
    expect(twitter?.images).toEqual([ogImage(path)]);
    expect(existsSync(`public${ogImage(path).url.split('?')[0]}`)).toBe(true);
  });

  it('uses a page\'s own image where there is one, otherwise the home image', () => {
    expect(ogImage('/de').url).toContain('/og/de.png');
    expect(ogImage('/support').url).toContain('/og/home.png');
  });
});
