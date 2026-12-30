'use client';

import { useLayoutEffect, useRef } from 'react';

interface DialogProps {
  onClose: () => void;
  label: string;
  /** Where the content sits, e.g. "items-center justify-center p-4". */
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Full-screen modal layer, open for as long as it is mounted. The browser's own <dialog> keeps focus
 * inside, closes on Escape and gives focus back afterwards. Mark the field to focus with data-autofocus.
 */
export function Dialog({ onClose, label, className = 'items-center justify-center p-4', style, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // A press that starts inside and ends on the backdrop (selecting text) shouldn't close it
  const pressedBackdrop = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      // React passes both of these on from a dialog opened inside this one, so check whose they are
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        // Some browsers close it themselves on a second Escape
        if (e.target === e.currentTarget && !ref.current?.open) onClose();
      }}
      onMouseDown={(e) => {
        pressedBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && pressedBackdrop.current) onClose();
      }}
      style={style}
      className={`fixed inset-0 m-0 h-full w-full max-h-none max-w-none bg-black/40 outline-none backdrop:bg-transparent open:flex ${className}`}
    >
      {children}
    </dialog>
  );
}
