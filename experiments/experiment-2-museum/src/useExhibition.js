import {flushSync} from 'react-dom';
import {useCallback, useEffect, useRef, useState} from 'react';
import {runTransition} from './transitionCoordinator.js';
import {writeExhibitionHash} from './exhibitionLocation.js';
import {captureReadingPosition, installPagedReading, restoreReadingPosition} from './pagedReading.js';

const READING_MODE_KEY = 'experiment-2-museum.reading-mode';

export function useMedia(query) {
  const [value, set] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const change = () => set(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, [query]);
  return value;
}

export default function useExhibition(ids) {
  const desktop = useMedia('(min-width:1000px)');
  const reduced = useMedia('(prefers-reduced-motion:reduce)');
  const [active, setActive] = useState(0);
  const [guided, setGuidedState] = useState(true);
  const [long, setLong] = useState(false);
  const [paged, setPagedState] = useState(() => {
    if (typeof window === 'undefined') return false;
    try { return window.localStorage.getItem(READING_MODE_KEY) === 'paged'; }
    catch { return false; }
  });
  const pageController = useRef(null);
  const index = useRef(0), locked = useRef(0);
  const mode = useRef(true), preferences = useRef({desktop, reduced, guided});
  const transitionRef = useRef(null), navigationGeneration = useRef(0), focusFrame = useRef(0);
  const focusWaitCleanup = useRef(null);
  const syncWhenSettled = useRef(null);
  mode.current = guided && desktop;
  preferences.current = {desktop, reduced, guided};

  const clearPendingFocus = useCallback(() => {
    if (focusFrame.current) cancelAnimationFrame(focusFrame.current);
    focusFrame.current = 0;
    focusWaitCleanup.current?.();
    focusWaitCleanup.current = null;
  }, []);

  const cancelChapter = useCallback(() => {
    navigationGeneration.current += 1;
    transitionRef.current?.cancel();
    transitionRef.current = null;
    clearPendingFocus();
    syncWhenSettled.current = null;
    locked.current = 0;
  }, [clearPendingFocus]);

  const cancelPending = useCallback(() => {
    pageController.current?.cancelTurn();
    cancelChapter();
  }, [cancelChapter]);

  const setPaged = useCallback(next => {
    if (next === paged) return;
    // A moving page has no settled passage to anchor. Stop exactly where
    // the reader clicked and hand that viewport back to native scrolling.
    const interruptedY = !next && pageController.current?.isTurning() ? window.scrollY : null;
    cancelPending();
    const position = interruptedY === null ? captureReadingPosition(ids) : null;
    flushSync(() => setPagedState(next));
    if (interruptedY === null) restoreReadingPosition(ids, position, next);
    else window.scrollTo({top: interruptedY, behavior: 'instant'});
    try { window.localStorage.setItem(READING_MODE_KEY, next ? 'paged' : 'continuous'); }
    catch { /* The selection still applies when the browser blocks storage. */ }
  }, [paged, cancelPending, ids]);

  const setGuided = useCallback(value => {
    const next = typeof value === 'function' ? value(preferences.current.guided) : value;
    if (!next) cancelPending();
    preferences.current.guided = next;
    mode.current = next && preferences.current.desktop;
    setGuidedState(next);
  }, [cancelPending]);

  const derive = useCallback(() => {
    if (window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1) {
      return ids.length - 1;
    }
    // A small layout shift at the top of a chapter should not select its predecessor.
    const readingLine = Math.min(innerHeight * .3, 220);
    let current = 0;
    ids.forEach((id, i) => {
      const node = document.getElementById(id);
      if (node && node.getBoundingClientRect().top <= readingLine) current = i;
    });
    return current;
  }, [ids]);

  const go = useCallback((requested, {historyMode = 'replace', instant = false, focus = false} = {}) => {
    if (!Number.isFinite(requested) || !ids.length) return Promise.resolve(false);
    const i = Math.max(0, Math.min(ids.length - 1, Math.trunc(requested)));
    const el = document.getElementById(ids[i]);
    if (!el) return Promise.resolve(false);
    const sourceModal = focus ? document.querySelector('dialog:modal') : null;
    cancelPending();
    const generation = ++navigationGeneration.current;
    const previous = index.current; // The last committed chapter, never an uncommitted target.
    const animate = !instant && !preferences.current.reduced && mode.current && previous !== i;
    const behavior = instant || preferences.current.reduced || mode.current ? 'instant' : 'smooth';
    locked.current = performance.now() + (instant ? 100 : 380);

    const session = runTransition({
      kind: 'chapter',
      outgoing: document.getElementById(ids[previous]),
      incoming: el,
      direction: i > previous ? 'forward' : 'back',
      animate,
      onCancel() {
        if (generation !== navigationGeneration.current) return;
        navigationGeneration.current += 1;
        transitionRef.current = null;
        clearPendingFocus();
        locked.current = 0;
      },
      update() {
        if (generation !== navigationGeneration.current || el.isConnected === false) return false;
        flushSync(() => {
          index.current = i;
          setActive(i);
          setLong(el.offsetHeight > innerHeight + 100);
        });
        if (generation !== navigationGeneration.current) return false;
        if (historyMode && location.hash.split('?')[0] !== '#' + ids[i]) {
          writeExhibitionHash('#' + ids[i], historyMode);
        }
        el.scrollIntoView({behavior, block: 'start'});
        return true;
      }
    });
    if (session.playing) {
      transitionRef.current = session;
      session.finished.then(() => {
        if (transitionRef.current !== session) return;
        transitionRef.current = null;
        syncWhenSettled.current?.();
        syncWhenSettled.current = null;
      });
    }
    const isLatest = () => generation === navigationGeneration.current && session.isCurrent();
    return session.committed.then(committed => {
      if (!committed) {
        if (isLatest()) cancelPending();
        return false;
      }
      if (!isLatest()) return false;
      if (focus) {
        // A menu may still be closing when the navigation commit settles. Wait
        // only for the modal that initiated this navigation, never a new one.
        let sourceClosed = !sourceModal;
        const queueFocus = () => {
          if (!isLatest()) return;
          const modal = document.querySelector('dialog:modal');
          if (modal) {
            if (modal !== sourceModal || sourceClosed || !modal.addEventListener) return;
            if (focusWaitCleanup.current) return;
            const afterClose = () => {
              focusWaitCleanup.current?.();
              focusWaitCleanup.current = null;
              sourceClosed = true;
              // Reopening the same dialog must also retain its own focus.
              if (isLatest() && !document.querySelector('dialog:modal')) queueFocus();
            };
            modal.addEventListener('close', afterClose, {once: true});
            focusWaitCleanup.current = () => modal.removeEventListener('close', afterClose);
            return;
          }
          sourceClosed = true;
          focusFrame.current = requestAnimationFrame(() => {
            focusFrame.current = 0;
            if (!isLatest() || document.querySelector('dialog:modal')) return;
            const heading = el.querySelector('h1,h2');
            if (heading && heading.isConnected !== false) {
              heading.tabIndex = -1;
              heading.focus({preventScroll: true});
            }
          });
        };
        queueFocus();
      }
      return true;
    }).catch(() => false);
  }, [ids, cancelPending, clearPendingFocus]);

  useEffect(() => {
    if (!guided || !desktop || reduced) cancelPending();
  }, [guided, desktop, reduced, cancelPending]);

  useEffect(() => {
    if (!paged || !desktop || !guided) return;
    const controller = installPagedReading({ids, reduced, cancelNavigation: cancelChapter});
    pageController.current = controller;
    return () => {
      controller.destroy();
      pageController.current = null;
    };
  }, [paged, desktop, guided, reduced, ids, cancelChapter]);

  useEffect(() => {
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    let scrollFrame = 0, restoreFrame = 0, settleTimer = 0, disposed = false;
    const sync = () => {
      if (disposed || restoreFrame || performance.now() < locked.current) return;
      // Only the settled sections expose their real geometry. Native Home/End,
      // scrollbar dragging and resizing during the turn must still be reconciled.
      if (transitionRef.current) { syncWhenSettled.current = scheduleSync; return; }
      const i = derive();
      const changed = index.current !== i;
      index.current = i;
      setActive(i);
      const el = document.getElementById(ids[i]);
      setLong(el?.offsetHeight > innerHeight + 100);
      if (changed && location.hash.split('?')[0] !== '#' + ids[i]) {
        writeExhibitionHash('#' + ids[i], 'replace');
      }
    };
    const scheduleSync = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        clearTimeout(settleTimer);
        const remaining = locked.current - performance.now();
        if (remaining > 0) settleTimer = setTimeout(scheduleSync, remaining);
        else sync();
      });
    };
    // Scrolling belongs to the browser. A vertical gesture can also take over
    // from a directory animation without losing the first movement.
    const interruptChapterAnimation = e => {
      if (pageController.current || !transitionRef.current || !e.deltaY || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey ||
          Math.abs(e.deltaX) > Math.abs(e.deltaY) || document.querySelector('dialog:modal')) return;
      cancelPending();
      scheduleSync();
    };
    const preventChapterKeyScroll = e => {
      if (!mode.current || e.defaultPrevented || !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog:modal')) return;
      if (e.target.isContentEditable || e.target.closest?.('input,textarea,select')) return;

      // Let a focused list or evidence panel scroll within its own bounds.
      const down = e.key === 'ArrowDown' || e.key === 'PageDown';
      for (let node = e.target; node?.parentElement && node !== document.body; node = node.parentElement) {
        if (node.scrollHeight <= node.clientHeight) continue;
        const room = down ? node.scrollHeight - node.clientHeight - node.scrollTop : node.scrollTop;
        if (room > 1 && /^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)) return;
      }
      // Native key repeats would otherwise scroll the document past a chapter edge.
      e.preventDefault();
    };
    const restore = (traversing = false) => {
      const hash = location.hash.slice(1).split('?')[0];
      const legacy = hash === 'sources' && !ids.includes(hash);
      const i = traversing && !hash ? 0 : ids.indexOf(legacy ? 'archive' : hash);
      const oldChapter = document.activeElement?.closest('.chapter');
      const focus = traversing && !!oldChapter && oldChapter.id !== ids[i];
      if (i >= 0) go(i, {historyMode: legacy ? 'replace' : false, instant: true, focus});
      else cancelPending();
    };
    // The browser can fire both events for one traversal. Align after archive
    // panels have rendered and native focus/fragment navigation has settled.
    const scheduleRestore = () => {
      cancelPending();
      const generation = navigationGeneration.current;
      cancelAnimationFrame(restoreFrame);
      restoreFrame = requestAnimationFrame(() => {
        restoreFrame = 0;
        if (generation === navigationGeneration.current) restore(true);
      });
    };
    const sizeObserver = new ResizeObserver(() => {
      const el = document.getElementById(ids[index.current]);
      setLong(el?.offsetHeight > innerHeight + 100);
    });
    ids.forEach(id => { const el = document.getElementById(id); if (el) sizeObserver.observe(el); });
    window.addEventListener('scroll', scheduleSync, {passive: true});
    window.addEventListener('resize', scheduleSync);
    window.addEventListener('wheel', interruptChapterAnimation, {passive: true});
    window.addEventListener('keydown', preventChapterKeyScroll);
    window.addEventListener('popstate', scheduleRestore);
    window.addEventListener('hashchange', scheduleRestore);
    restore();
    document.fonts?.ready.then(sync)?.catch?.(() => {});
    return () => {
      disposed = true;
      cancelPending();
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(restoreFrame);
      clearTimeout(settleTimer);
      history.scrollRestoration = previousRestoration;
      sizeObserver.disconnect();
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('wheel', interruptChapterAnimation);
      window.removeEventListener('keydown', preventChapterKeyScroll);
      window.removeEventListener('popstate', scheduleRestore);
      window.removeEventListener('hashchange', scheduleRestore);
    };
  }, [ids, derive, go, setGuided, cancelPending]);

  return {active, guided: guided && desktop, setGuided, paged: paged && desktop && guided, setPaged, go, cancelPending, reduced, desktop, long};
}
