const GESTURE_GAP_MS = 150;
const POSITION_EPSILON = 1;

export function pageStops(chapterTops, documentHeight, viewportHeight, headerHeight) {
  const bottom = Math.max(0, documentHeight - viewportHeight);
  const stops = [0];
  const stride = Math.max(1, viewportHeight / 2, viewportHeight - headerHeight - 24);
  for (const top of [...chapterTops, documentHeight]) {
    const end = Math.min(bottom, Math.round(top));
    const start = stops[stops.length - 1];
    const distance = end - start;
    if (distance <= 0) continue;
    // Short chapters occupy one page. Spread a longer chapter across equal
    // steps so its last swipe advances a useful distance too.
    const landsAtChapterStart = top <= bottom;
    const pages = landsAtChapterStart && distance <= viewportHeight ? 1 : Math.ceil(distance / stride);
    for (let i = 1; i <= pages; i++) stops.push(start + Math.round(distance * i / pages));
  }
  return stops;
}

function canScrollInside(target, direction) {
  for (let node = target; node?.parentElement && node !== document.body; node = node.parentElement) {
    const range = node.scrollHeight - node.clientHeight;
    if (range <= 1 || !/^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)) continue;
    if (direction > 0 ? node.scrollTop < range - 1 : node.scrollTop > 1) return true;
  }
  return false;
}

export function installPagedReading({ids, cancelNavigation, reduced}) {
  let gesture = null;
  let destination = null;
  let frame = 0;
  let lastWritten = window.scrollY;

  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    destination = null;
  }

  function cancelTurn() {
    gesture = null;
    stopAnimation();
  }

  function observeScroll() {
    // A scrollbar drag or independent position change takes over the viewport.
    if (destination !== null && Math.abs(window.scrollY - lastWritten) > POSITION_EPSILON) stopAnimation();
  }

  function turn(direction) {
    cancelNavigation();
    const y = window.scrollY;
    const tops = ids.map(id => document.getElementById(id))
      .filter(Boolean).map(el => el.getBoundingClientRect().top + y);
    const header = document.querySelector('.masthead')?.offsetHeight || 0;
    const stops = pageStops(tops, document.documentElement.scrollHeight, innerHeight, header);
    const from = stops.includes(destination) ? destination : y;
    if (direction < 0) stops.reverse();
    const next = stops.find(stop => direction * (stop - from) > POSITION_EPSILON);
    if (next === undefined) return;
    stopAnimation();
    if (reduced || Math.abs(next - y) <= POSITION_EPSILON) {
      window.scrollTo({top: next, behavior: 'instant'});
      return;
    }

    // An owned frame can be cancelled synchronously when the reader switches
    // modes or picks a bookmark, even with a page turn halfway through.
    destination = next;
    lastWritten = y;
    const start = performance.now();
    const duration = Math.min(500, Math.max(240, Math.abs(next - y) * .65));
    const tick = now => {
      if (Math.abs(window.scrollY - lastWritten) > POSITION_EPSILON) { stopAnimation(); return; }
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      const eased = t * t * (3 - 2 * t);
      lastWritten = Math.round(y + (next - y) * eased);
      window.scrollTo({top:lastWritten, behavior:'instant'});
      if (t < 1) frame = requestAnimationFrame(tick);
      else stopAnimation();
    };
    frame = requestAnimationFrame(tick);
  }

  function onWheel(event) {
    if (event.defaultPrevented || event.cancelable === false || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        event.target?.isContentEditable || event.target?.closest?.('input, textarea, select, dialog') ||
        document.querySelector('dialog:modal')) return;

    const direction = Math.sign(event.deltaY);
    const amount = Math.abs(event.deltaY);
    const time = event.timeStamp;
    const gap = gesture ? time - gesture.time : Infinity;
    // Line/page wheel events are discrete. Chromium also reports common
    // mouse detents as identical 100px or 120px steps.
    const detent = event.deltaMode !== 0 || (gap >= 45 && amount === gesture?.last &&
      (amount === 100 || amount === 120));
    // A new acceleration after the old flick has decayed can arrive before
    // the idle gap. An uninterrupted ramp or constant stream stays one swipe.
    const newFlick = gesture && !gesture.inPanel && gesture.last <= gesture.peak / 4 &&
      amount >= Math.max(8, gesture.last * 3);
    let fresh = !gesture || gap >= GESTURE_GAP_MS || detent || newFlick;
    if (!fresh && direction !== gesture.direction) {
      gesture.reverse += amount;
      fresh = gesture.inPanel || gesture.reverse >= 3;
      if (!fresh) {
        gesture.time = time;
        event.preventDefault();
        return;
      }
    }
    if (fresh) {
      gesture = {direction, time, last: amount, peak: amount, reverse: 0,
        inPanel: canScrollInside(event.target, direction)};
    } else {
      gesture.time = time;
      gesture.peak = Math.max(gesture.peak, amount);
      gesture.last = amount;
      gesture.reverse = 0;
    }
    if (gesture.inPanel && (fresh || canScrollInside(event.target, direction))) return;
    event.preventDefault();
    if (fresh && !gesture.inPanel) turn(direction);
  }

  // Explicit navigation and manual scrolling take precedence over a page
  // still moving. The caller can also cancel before changing the route.
  const resetEvents = ['pointerdown', 'keydown', 'resize', 'popstate', 'hashchange'];
  for (const type of resetEvents) window.addEventListener(type, cancelTurn, true);
  window.addEventListener('scroll', observeScroll, {passive: true});
  window.addEventListener('wheel', onWheel, {passive: false});
  return {cancelTurn, destroy() {
    cancelTurn();
    for (const type of resetEvents) window.removeEventListener(type, cancelTurn, true);
    window.removeEventListener('scroll', observeScroll);
    window.removeEventListener('wheel', onWheel);
  }};
}
