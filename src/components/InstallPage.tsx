'use client';

import { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { SlidePage } from './SlidePage';

/** How to add the site to a phone's home screen. */
export function InstallPage({ onBack }: { onBack: () => void }) {
  const { t } = useLanguage();
  // Only shown after a click, so navigator is always available
  const [isIOS] = useState(() => /iPad|iPhone|iPod/.test(navigator.userAgent));
  const [isAndroid] = useState(() => /Android/.test(navigator.userAgent));

  return (
    <SlidePage title={t.installPrompt.title} onBack={onBack}>
      <div className="p-5 space-y-3">
        <p className="text-sm text-primary">
          {t.installPrompt.description}
        </p>

        {isIOS ? (
          <div className="text-sm text-primary space-y-2">
            <p className="font-medium">{t.installPrompt.iosSafari}</p>
            <ol className="list-decimal ml-5 space-y-1">
              {t.installPrompt.iosSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        ) : isAndroid ? (
          <div className="text-sm text-primary space-y-2">
            <p className="font-medium">{t.installPrompt.androidChrome}</p>
            <ol className="list-decimal ml-5 space-y-1">
              {t.installPrompt.androidSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="text-sm text-primary space-y-2">
            <ol className="list-decimal ml-5 space-y-1">
              {t.installPrompt.browserSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </SlidePage>
  );
}
