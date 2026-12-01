import { useLayoutEffect } from 'react';
import Lenis from '@studio-freight/lenis';

// The desktop reference runs Lenis 1.0.19 with its vertical, 1:1 wheel input
// and a 0.6-second duration. Animate only while the visitor is scrolling.
export default function useExhibitionScroll(enabled) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const scroll = new Lenis({duration: .6, wheelMultiplier: 1, touchMultiplier: 2});
    let frame = 0;
    function advance(time) {
      frame = 0;
      scroll.raf(time);
      if (scroll.isScrolling) frame = requestAnimationFrame(advance);
    }
    function wake(event) {
      if (frame || !event.defaultPrevented) return;
      frame = requestAnimationFrame(advance);
    }
    function synchronize() {
      cancelAnimationFrame(frame);
      frame = 0;
      scroll.scrollTo(window.scrollY, {immediate: true});
    }
    function beforeWheel(event) {
      const dialog = event.target.closest?.('dialog[open]');
      if (dialog) dialog.setAttribute('data-lenis-prevent', '');
      if (!frame) scroll.time = performance.now();
    }
    window.addEventListener('wheel', beforeWheel, {capture: true, passive: true});
    window.addEventListener('wheel', wake, {passive: true});
    window.addEventListener('pointerdown', synchronize, {capture: true, passive: true});
    window.addEventListener('keydown', synchronize, true);
    window.addEventListener('popstate', synchronize);
    window.addEventListener('li-scroll-sync', synchronize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('wheel', beforeWheel, true);
      window.removeEventListener('wheel', wake);
      window.removeEventListener('pointerdown', synchronize, true);
      window.removeEventListener('keydown', synchronize, true);
      window.removeEventListener('popstate', synchronize);
      window.removeEventListener('li-scroll-sync', synchronize);
      scroll.destroy();
    };
  }, [enabled]);
}
