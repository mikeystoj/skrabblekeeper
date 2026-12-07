import { describe, it, expect } from 'vitest';
import { buildLetterValues } from '../letterValues';

describe('buildLetterValues', () => {
  it('extras never override edition', () => {
    const lv = buildLetterValues('de', true, { languages: ['de'] });
    expect(lv.extraLetters).not.toContain('Ä');
    expect(lv.extraLetters).toContain('ß');
  });

  it('non-pro gets no extras', () => {
    expect(buildLetterValues('en', false, { languages: ['fr'] }).extraLetters).toEqual([]);
  });

  it('italian J scores 0', () => {
    expect(buildLetterValues('it', false, {}).getValue('J')).toBe(0);
  });
});
