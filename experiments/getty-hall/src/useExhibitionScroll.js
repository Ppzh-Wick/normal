import { useLayoutEffect } from 'react';
import Lenis from '@studio-freight/lenis';

// The desktop reference runs Lenis 1.0.19 with its vertical, 1:1 wheel input
// and a 0.6-second duration. Animate only while the visitor is scrolling.
export default function useExhibitionScroll(enabled) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const scroll = new Lenis({duration: .6, wheelMultiplier: 1, touchMultiplier: 2});
    const classroom = document.getElementById('classroom');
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
      // Seek the classroom film from native wheel travel, including when the
      // pointer is over the fixed header. A Lenis easing tail would keep it moving.
      // Lenis 1.0.19 treats every delta as pixels. Let the browser (or the
      // iframe wheel bridge) apply line and page units at their actual size.
      const pixelWheel = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL;
      const bounds = pixelWheel && classroom?.getBoundingClientRect();
      const delta = event.deltaY;
      // A single large gesture can cross the section boundary from either side.
      const direct = !pixelWheel || (bounds && bounds.top < window.innerHeight + Math.max(0, delta)
        && bounds.bottom > Math.min(0, delta));
      if (direct && scroll.isScrolling) synchronize();
      scroll.options.smoothWheel = !direct;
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
