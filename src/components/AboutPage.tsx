'use client';

import { useState } from 'react';
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import { useLanguage } from '@/context/LanguageContext';
import { SlidePage } from './SlidePage';

type Tab = 'about' | 'faq';

export function AboutPage({ onBack }: { onBack: () => void }) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<Tab>('about');
  // One random phrase per visit
  const [seed] = useState(() => Math.random());
  const phrase = t.footer.funnyPhrases[Math.floor(seed * t.footer.funnyPhrases.length)];

  return (
    <SlidePage title={t.app.aboutApp} onBack={onBack}>
      {/* Tabs */}
      <div className="flex border-b border-surface">
        <button
          onClick={() => setActiveTab('about')}
          className={`flex-1 py-3 text-sm font-medium transition-colors
            ${activeTab === 'about' 
              ? 'text-primary border-b-2 border-primary' 
              : 'text-primary/50 hover:text-primary/70'
            }`}
        >
          {t.infoModal.aboutTab}
        </button>
        <button
          onClick={() => setActiveTab('faq')}
          className={`flex-1 py-3 text-sm font-medium transition-colors
            ${activeTab === 'faq' 
              ? 'text-primary border-b-2 border-primary' 
              : 'text-primary/50 hover:text-primary/70'
            }`}
        >
          {t.infoModal.faqTab}
        </button>
      </div>
      <div className="px-5 py-4 space-y-3">
        {activeTab === 'about' ? (
          <>
            <p className="text-sm text-primary">
              {t.infoModal.aboutDescription}
            </p>
            <ul className="text-sm text-primary space-y-1 ml-4">
              <li>• {t.infoModal.features.trackScores}</li>
              <li>• {t.infoModal.features.calculateScores}</li>
              <li>• {t.infoModal.features.keepHistory}</li>
              <li>• {t.infoModal.features.visualizeTiles}</li>
            </ul>

            {/* Board Legend */}
            <div className="pt-3 border-t border-surface">
              <p className="text-xs font-medium text-primary mb-2">{t.infoModal.boardSquares}</p>
              <div className="flex flex-wrap gap-3 text-xs">
                <div className="flex items-center gap-1">
                  <span className="w-5 h-5 bg-primary rounded text-on-primary flex items-center justify-center font-bold text-[10px]">TW</span>
                  <span className="text-primary">{t.infoModal.tripleWord}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-5 h-5 bg-primary-mid rounded text-on-primary flex items-center justify-center font-bold text-[10px]">DW</span>
                  <span className="text-primary">{t.infoModal.doubleWord}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-5 h-5 bg-tl rounded text-on-primary flex items-center justify-center font-bold text-[10px]">TL</span>
                  <span className="text-primary">{t.infoModal.tripleLetter}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-5 h-5 bg-dl rounded text-on-primary flex items-center justify-center font-bold text-[10px]">DL</span>
                  <span className="text-primary">{t.infoModal.doubleLetter}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-5 h-5 bg-stone-100 rounded text-stone-600 flex items-center justify-center font-bold text-[10px] border-2 border-dashed border-stone-400">A</span>
                  <span className="text-primary">{t.infoModal.blankTile}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-surface space-y-2">
              <p className="text-xs text-primary/60">
                Word validation powered by{' '}
                <a 
                  href="https://rapidapi.com/xview0/api/english-word-finder-anagram-api-poocoo-app" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary/80 underline hover:text-primary"
                >
                  English Word Finder API
                </a>
                {' '}(Poocoo.App via RapidAPI)
              </p>
              <p className="text-xs text-primary/60">
                Word meanings from{' '}
                <a href="https://www.wiktionary.org" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
                  Wiktionary
                </a>
                {' '}(CC BY-SA 4.0) via{' '}
                <a href="https://freedictionaryapi.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
                  FreeDictionaryAPI.com
                </a>
              </p>
              <p className="text-xs text-primary/60">
                {t.infoModal.trademark}
              </p>
            </div>

            <nav className="border-t border-surface text-sm font-medium text-primary">
              {[
                { label: 'How to score Scrabble', href: '/how-to-score-scrabble' },
                { label: 'Scrabble letter values', href: '/scrabble-letter-values' },
                { label: 'Scrabble score calculator', href: '/scrabble-score-calculator' },
                { label: 'Printable score sheet', href: '/scrabble-score-sheet' },
                { label: t.app.privacyPolicy, href: '/privacy' },
                { label: t.app.support, href: '/support' },
                { label: '@skrabblekeeper', href: 'https://x.com/skrabblekeeper' },
              ].map(({ label, href }) => (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                  className="flex min-h-11 items-center justify-between border-b border-surface hover:bg-surface">
                  {label}
                  <ArrowTopRightOnSquareIcon className="w-4 h-4 opacity-60" />
                </a>
              ))}
            </nav>

            <div className="py-2 text-center text-xs text-primary/60 space-y-1">
              <p className="italic">{phrase}</p>
              <p>{t.footer.madeBy} <strong>Mayke</strong> • © {new Date().getFullYear()} Skrabble Keeper</p>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {/* FAQ Items */}
            <FAQItem 
              question={t.infoModal.faq.refundQ} 
              answer={t.infoModal.faq.refundA}
            />
            <FAQItem 
              question={t.infoModal.faq.licenseQ} 
              answer={t.infoModal.faq.licenseA}
            />
            <FAQItem 
              question={t.infoModal.faq.dataQ} 
              answer={t.infoModal.faq.dataA}
            />
            <FAQItem 
              question={t.infoModal.faq.devicesQ} 
              answer={t.infoModal.faq.devicesA}
            />
            <FAQItem 
              question={t.infoModal.faq.mobileAppQ} 
              answer={t.infoModal.faq.mobileAppA}
            />
            <FAQItem 
              question={t.infoModal.faq.whyKQ} 
              answer={t.infoModal.faq.whyKA}
            />
            <div className="border-b border-surface pb-3 last:border-0">
              <h4 className="text-sm font-semibold text-primary mb-1">{t.infoModal.faq.bugQ}</h4>
              <p className="text-sm text-primary/70">
                {t.infoModal.faq.bugA.split('@skrabblekeeper')[0]}
                <a 
                  href="https://x.com/skrabblekeeper" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary font-medium underline hover:text-primary-mid"
                >
                  @skrabblekeeper
                </a>
                {t.infoModal.faq.bugA.split('@skrabblekeeper')[1]}
              </p>
            </div>
          </div>
        )}
      </div>
    </SlidePage>
  );
}

// FAQ Item Component
function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <div className="border-b border-surface pb-3 last:border-0">
      <h4 className="text-sm font-semibold text-primary mb-1">{question}</h4>
      <p className="text-sm text-primary/70">{answer}</p>
    </div>
  );
}
