'use client';

import { useEffect, useState } from 'react';

const read = () => {
  const view = window.visualViewport;
  if (!view) return { height: window.innerHeight, top: 0, keyboardOpen: false };
  return { height: view.height, top: view.offsetTop, keyboardOpen: window.innerHeight - view.height > 150 };
};

/** The part of the page that isn't behind the phone keyboard. Only use in components shown after a tap. */
export function useVisualViewport() {
  const [viewport, setViewport] = useState(read);

  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () => setViewport(read());
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, []);

  return viewport;
}
