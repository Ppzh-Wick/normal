const GESTURE_GAP_MS = 260;
const LIGHT_TAP_GAP_MS = 150;
const POSITION_EPSILON = 1;

const PAGE_MARGIN = 16;
const READING_BLOCKS = 'h1,h2,h3,h4,p,figure,figcaption,article,li,summary,dt,dd,.life-thesis,.moment-panel';

function sheetTop(node) {
  // Scroll-driven decorative transforms must never move the next page stop.
  if (typeof node.offsetTop !== 'number') return Math.round(node.getBoundingClientRect().top + window.scrollY);
  let top = node.offsetTop;
  for (let parent = node.offsetParent; parent; parent = parent.offsetParent) {
    top += parent.offsetTop + parent.clientTop;
  }
  return Math.round(top);
}

function measureSheets(ids) {
  const anchors = [];
  for (const id of ids) {
    const chapter = document.getElementById(id);
    if (!chapter) continue;
    const add = node => anchors.push({node, chapter, top: sheetTop(node)});
    add(chapter);
    for (const sheet of chapter.querySelectorAll?.('[data-reading-sheet]') || []) {
      if (sheet.getClientRects().length) add(sheet);
    }
  }
  return anchors.sort((a, b) => a.top - b.top);
}

// Authored sheets already include the masthead clearance. On an unusually
// short viewport or with enlarged text, give a block that straddles the bottom
// its own readable landing. An oversized block uses its paragraphs or lines.
export function pageStops(tops, documentHeight, viewportHeight, headerHeight, measureBlocks) {
  const bottom = Math.max(0, Math.round(documentHeight - viewportHeight));
  const stops = [0];
  const stride = Math.max(1, viewportHeight - headerHeight - 2 * PAGE_MARGIN);
  for (const top of [...tops, documentHeight]) {
    const end = Math.min(bottom, Math.round(top));
    let start = stops.at(-1);
    if (end <= start) continue;
    const maxStep = top <= bottom ? viewportHeight + POSITION_EPSILON : stride;
    if (end - start > maxStep) {
      const blocks = measureBlocks?.(start, end) || [];
      while (end - start > maxStep) {
        const edge = start + viewportHeight - PAGE_MARGIN;
        const crossing = blocks.filter(block => block.top < edge && block.bottom > edge &&
          block.bottom - block.top <= stride && block.top - headerHeight - PAGE_MARGIN > start + POSITION_EPSILON);
        const next = crossing.length
          ? Math.floor(Math.min(...crossing.map(block => block.top)) - headerHeight - PAGE_MARGIN)
          : start + Math.round((end - start) / Math.ceil((end - start) / stride));
        stops.push(next);
        start = next;
      }
    }
    stops.push(end);
  }
  return stops;
}

function readStops(ids) {
  const anchors = measureSheets(ids);
  const chapterNodes = [...new Set(anchors.map(anchor => anchor.chapter))];
  const header = document.querySelector('.masthead')?.offsetHeight || 0;
  const blocks = (start, end) => {
    const boxes = [];
    const y = window.scrollY;
    for (const chapter of chapterNodes) {
      const section = chapter.getBoundingClientRect();
      if (section.top + y >= end || section.bottom + y <= start) continue;
      for (const node of chapter.querySelectorAll?.(READING_BLOCKS) || []) {
        const rect = node.getBoundingClientRect();
        if (!rect.height || rect.top + y >= end || rect.bottom + y <= start) continue;
        boxes.push({top:rect.top + y, bottom:rect.bottom + y});
        if (rect.height > innerHeight - header - 2 * PAGE_MARGIN && node.matches('p,li,dd,figcaption')) {
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const line of range.getClientRects()) {
            if (line.height && line.height < innerHeight / 2) boxes.push({top:line.top + y, bottom:line.bottom + y});
          }
        }
      }
    }
    return boxes;
  };
  return pageStops(anchors.map(anchor => anchor.top), document.documentElement.scrollHeight, innerHeight, header, blocks);
}

// Keep the passage that was being read when switching between a continuous
// layout and physical sheets, which can have different chapter heights.
export function captureReadingPosition(ids) {
  const header = document.querySelector('.masthead')?.offsetHeight || 0;
  const chapters = ids.map(id => document.getElementById(id)).filter(Boolean);
  const chapter = chapters.filter(node => node.getBoundingClientRect().top <= header + PAGE_MARGIN).at(-1) || chapters[0];
  if (!chapter) return null;
  const top = chapter.getBoundingClientRect().top;
  let node = chapter;
  if (top < -header - PAGE_MARGIN) {
    const readingLine = Math.max(header + PAGE_MARGIN, innerHeight * .27);
    let closest = Infinity;
    for (const candidate of chapter.querySelectorAll?.(READING_BLOCKS) || []) {
      const rect = candidate.getBoundingClientRect();
      if (!rect.width || rect.bottom < header || rect.top >= innerHeight) continue;
      const score = Math.abs(rect.top - readingLine);
      if (score < closest) { closest = score; node = candidate; }
    }
  }
  return {chapter, node, top: node.getBoundingClientRect().top};
}

export function restoreReadingPosition(ids, position, paged) {
  if (!position) return;
  const {chapter, node, top} = position;
  const ref = node.isConnected && node.getClientRects?.().length ? node : chapter;
  if (paged) {
    showReadingTarget(ids, ref);
    return;
  }
  const target = Math.max(0, window.scrollY + ref.getBoundingClientRect().top - top);
  if (Math.abs(target - window.scrollY) > POSITION_EPSILON) window.scrollTo({top: target, behavior: 'instant'});
}

export function showReadingTarget(ids, node) {
  const stops = readStops(ids);
  const rect = node.getBoundingClientRect();
  const isChapter = ids.includes(node.id);
  const point = rect.top + window.scrollY + (isChapter ? 0 : Math.min(rect.height / 2, innerHeight / 3));
  const target = stops.filter(stop => stop <= point + POSITION_EPSILON).at(-1) ?? 0;
  // A slight nudge within the chapter's top padding keeps the same view.
  if (Math.abs(target - window.scrollY) > (isChapter ? PAGE_MARGIN : POSITION_EPSILON)) {
    window.scrollTo({top: target, behavior: 'instant'});
  }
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
  let resizeFrame = 0;
  let lastPage = null;
  let lastWritten = window.scrollY;

  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    destination = null;
  }

  function cancelTurn() {
    gesture = null;
    stopAnimation();
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = 0;
  }

  function rememberPage() {
    if (destination === null && !resizeFrame && !document.documentElement.dataset?.transitionKind) {
      lastPage = captureReadingPosition(ids);
    }
  }

  function resize() {
    cancelTurn();
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      if (document.querySelector('dialog:modal')) return;
      restoreReadingPosition(ids, lastPage || captureReadingPosition(ids), true);
      rememberPage();
    });
  }

  function observeScroll() {
    // A scrollbar drag or independent position change takes over the viewport.
    if (destination !== null && Math.abs(window.scrollY - lastWritten) > POSITION_EPSILON) stopAnimation();
  }

  function turn(direction) {
    cancelNavigation();
    const y = window.scrollY;
    const stops = readStops(ids);
    const from = stops.includes(destination) ? destination : y;
    if (direction < 0) stops.reverse();
    const next = stops.find(stop => direction * (stop - from) > POSITION_EPSILON);
    if (next === undefined) return;
    stopAnimation();
    if (reduced || Math.abs(next - y) <= POSITION_EPSILON) {
      window.scrollTo({top: next, behavior: 'instant'});
      rememberPage();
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
      else { stopAnimation(); rememberPage(); }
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
      amount >= Math.max(3, gesture.last * 3);
    // Rendering can delay a sample in the middle of a flick. Allow that gap
    // without delaying two isolated light taps, a new acceleration or a reversal.
    const lightTap = gesture?.single && gap >= LIGHT_TAP_GAP_MS && gesture.last <= 8 && amount <= 8;
    let fresh = !gesture || gap >= GESTURE_GAP_MS || detent || newFlick || lightTap;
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
      gesture = {direction, time, last: amount, peak: amount, reverse: 0, single: true,
        inPanel: canScrollInside(event.target, direction)};
    } else {
      gesture.single = false;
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
  const resetEvents = ['pointerdown', 'keydown', 'popstate', 'hashchange'];
  function cancelOnInput(event) {
    const activatesButton = event.type === 'pointerdown' ||
      (event.type === 'keydown' && (event.key === 'Enter' || event.key === ' '));
    // Let the mode button's click capture the current frame before it cancels
    // the animation and restores this exact offset in continuous reading.
    if (activatesButton && event.target?.closest?.('[data-reading-mode-control]')) return;
    cancelTurn();
  }
  for (const type of resetEvents) window.addEventListener(type, cancelOnInput, true);
  window.addEventListener('resize', resize);
  window.addEventListener('scrollend', rememberPage);
  window.addEventListener('scroll', observeScroll, {passive: true});
  window.addEventListener('wheel', onWheel, {passive: false});
  return {cancelTurn, isTurning: () => destination !== null, destroy() {
    cancelTurn();
    for (const type of resetEvents) window.removeEventListener(type, cancelOnInput, true);
    window.removeEventListener('resize', resize);
    window.removeEventListener('scrollend', rememberPage);
    window.removeEventListener('scroll', observeScroll);
    window.removeEventListener('wheel', onWheel);
  }};
}
