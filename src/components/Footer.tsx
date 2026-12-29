'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  // Pick a random phrase once per mount (client-side only)
  const [phraseSeed] = useState(() => Math.random());
  const randomPhrase = t.footer.funnyPhrases[Math.floor(phraseSeed * t.footer.funnyPhrases.length)];

  return (
    <footer className="py-6 px-4 mt-8">
      <div className="max-w-4xl mx-auto text-center">
        <p className="text-primary/40 text-xs italic mb-2">
          {randomPhrase}
        </p>
        <p className="text-primary/40 text-xs">
          {t.footer.madeBy}{' '}
          <span className="font-bold text-primary/60 hover:text-primary transition-colors cursor-pointer">
            Mayke
          </span>
          {' '}• © {new Date().getFullYear()} Skrabble Keeper •{' '}
          <a 
            href="https://x.com/skrabblekeeper" 
            target="_blank" 
            rel="noopener noreferrer"
            className="font-medium text-primary/60 hover:text-primary transition-colors"
          >
            @skrabblekeeper
          </a>
        </p>
        <p className="text-primary/40 text-xs mt-2">
          <Link href="/privacy" className="font-medium text-primary/60 hover:text-primary transition-colors">
            Privacy
          </Link>
          {' '}•{' '}
          <Link href="/support" className="font-medium text-primary/60 hover:text-primary transition-colors">
            Support
          </Link>
        </p>
      </div>
    </footer>
  );
}

