'use client';

import { useEffect, useState } from 'react';
import { BINGO_BONUS } from '@/lib/constants';

// Confetti component for Bingo celebration
export function BingoConfetti({ onComplete, t }: { onComplete: () => void; t: { title: string; subtitle: string; bonusPoints: string; letsGo: string } }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 4000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  // Generate confetti pieces once (lazy state initializer keeps render pure)
  const [confettiPieces] = useState(() => {
    const pieces = [];
    const colors = ['#1e3a5f', '#c4a882', '#f5f0e8', '#3d5a80', '#e8dfd2', '#ffd700', '#ff6b6b', '#4ecdc4'];
    
    for (let i = 0; i < 100; i++) {
      pieces.push({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 2 + Math.random() * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 6 + Math.random() * 8,
        rotation: Math.random() * 360,
        round: Math.random() > 0.5,
      });
    }
    return pieces;
  });

  return (
    <div 
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
      style={{ perspective: '1000px' }}
    >
      {/* Confetti pieces */}
      {confettiPieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute animate-confetti-fall"
          style={{
            left: `${piece.left}%`,
            top: '-20px',
            width: `${piece.size}px`,
            height: `${piece.size}px`,
            backgroundColor: piece.color,
            borderRadius: piece.round ? '50%' : '2px',
            transform: `rotate(${piece.rotation}deg)`,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
          }}
        />
      ))}
      
      {/* Center celebration message */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
        <div 
          className="bg-primary text-on-primary px-8 py-6 rounded-2xl shadow-2xl 
            animate-bounce-in text-center transform"
          onClick={onComplete}
        >
          <div className="text-4xl mb-2">🎉</div>
          <h2 className="text-2xl font-bold mb-1">{t.title}</h2>
          <p className="text-accent font-medium">{t.subtitle}</p>
          <p className="text-on-primary/70 text-sm mt-2">+{BINGO_BONUS} {t.bonusPoints}</p>
          <button 
            className="mt-4 px-4 py-2 bg-accent hover:bg-accent-hover text-primary 
              font-bold rounded-lg transition-colors text-sm"
          >
            {t.letsGo}
          </button>
        </div>
      </div>
    </div>
  );
}
