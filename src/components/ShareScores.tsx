'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { usePro } from '@/context/ProContext';
import { drawScoreImage, shareCanvas, type ScoreImageFormat } from '@/lib/scoreImage';
import type { ShareableGame } from '@/lib/shareableGame';
import { isThemeId } from '@/lib/themes';

/** Pick a shape, see the picture, share it. Shown inside a dialog. Redraws if `players` or `tiles` change. */
export function ShareScores({ players, tiles, onBack }: ShareableGame & { onBack: () => void }) {
  const { isPro, settings } = usePro();
  const { t } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState<ScoreImageFormat>('story');
  const [status, setStatus] = useState<'drawing' | 'ready' | 'sharing' | 'failed'>('drawing');
  const theme = isPro && isThemeId(settings.theme) ? settings.theme : 'classic';

  useEffect(() => {
    let current = true;
    const target = canvas.current;
    if (!target) return;
    drawScoreImage(target, { players, tiles }, format, theme, t).then(
      () => current && setStatus('ready'),
      (error) => {
        console.error('Failed to draw scores:', error);
        if (current) setStatus('failed');
      }
    );
    return () => {
      current = false;
    };
  }, [players, tiles, format, theme, t]);

  const share = async () => {
    if (!canvas.current) return;
    setStatus('sharing');
    try {
      await shareCanvas(canvas.current);
      setStatus('ready');
    } catch (error) {
      console.error('Failed to share scores:', error);
      setStatus('failed');
    }
  };

  const tab = (value: ScoreImageFormat, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={format === value}
      onClick={() => {
        if (format === value) return;
        setStatus('drawing');
        setFormat(value);
      }}
      className={`flex-1 min-h-10 rounded px-2 text-sm font-medium ${format === value ? 'bg-primary text-on-primary' : 'text-primary hover:bg-line'}`}
    >
      {label}
    </button>
  );

  const busy = status === 'drawing' || status === 'sharing';

  return (
    <div className="flex min-h-0 flex-col gap-3 p-5 pb-3">
      <div role="tablist" className="flex rounded-lg bg-surface p-1">
        {tab('story', t.app.shareStory)}
        {tab('grid', t.app.shareGrid)}
      </div>
      {/* Same height for both shapes, so the buttons below don't jump */}
      <div className="flex h-[min(400px,calc(100dvh-330px))] min-h-40 items-center justify-center">
        {/* A new canvas for each shape, so a slow drawing can't land on the other one */}
        <canvas key={format} ref={canvas} role="img" aria-label={t.app.shareImage} className="max-h-full max-w-full rounded-md" />
      </div>
      {status === 'failed' && <p role="alert" className="text-center text-sm text-red-700">{t.app.shareFailed}</p>}
      <button
        type="button"
        onClick={() => void share()}
        disabled={busy}
        className="w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-on-primary font-bold rounded-lg transition-colors disabled:opacity-50"
      >
        {busy ? t.app.shareSaving : t.app.share}
      </button>
      <button type="button" onClick={onBack} className="w-full py-2 text-primary/60 hover:text-primary text-sm">
        {t.common.back}
      </button>
    </div>
  );
}
