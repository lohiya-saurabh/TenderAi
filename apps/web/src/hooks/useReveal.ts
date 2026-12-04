import { useEffect, useRef } from 'react';

/**
 * Reveals an element once, the first time it scrolls into view, by setting `data-shown` on it.
 * Pair with the `.tp-reveal` class (index.css); children with `.tp-reveal` and a `--i` index
 * stagger. Shows immediately when IntersectionObserver is missing or motion is reduced.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      el.dataset.shown = '';
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.dataset.shown = '';
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}
