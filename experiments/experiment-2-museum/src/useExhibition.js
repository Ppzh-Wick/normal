import {flushSync} from 'react-dom';
import {useCallback, useEffect, useRef, useState} from 'react';
import {runTransition} from './transitionCoordinator.js';
import {writeExhibitionHash} from './exhibitionLocation.js';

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
  const index = useRef(0), locked = useRef(0);
  const wheel = useRef({sum: 0, last: 0, gesture: null});
  const mode = useRef(true), preferences = useRef({desktop, reduced, guided});
  const transitionRef = useRef(null), navigationGeneration = useRef(0), focusFrame = useRef(0);
  const focusWaitCleanup = useRef(null);
  mode.current = guided && desktop;
  preferences.current = {desktop, reduced, guided};

  const clearPendingFocus = useCallback(() => {
    if (focusFrame.current) cancelAnimationFrame(focusFrame.current);
    focusFrame.current = 0;
    focusWaitCleanup.current?.();
    focusWaitCleanup.current = null;
  }, []);

  const cancelPending = useCallback(() => {
    navigationGeneration.current += 1;
    transitionRef.current?.cancel();
    transitionRef.current = null;
    clearPendingFocus();
    locked.current = 0;
    wheel.current = {sum: 0, last: 0, gesture: null};
  }, [clearPendingFocus]);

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

  const go = useCallback((requested, {historyMode = 'replace', instant = false, focus = false, pageTop = null} = {}) => {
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
      direction: i > previous ? 'forward' : 'back',
      animate,
      onCancel() {
        if (generation !== navigationGeneration.current) return;
        navigationGeneration.current += 1;
        clearPendingFocus();
        locked.current = 0;
        wheel.current = {sum: 0, last: 0, gesture: null};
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
        if (pageTop !== null) window.scrollTo({top:pageTop, behavior});
        else el.scrollIntoView({behavior, block: 'start'});
        return true;
      }
    });
    transitionRef.current = session;
    const isLatest = () => generation === navigationGeneration.current && session.isCurrent();
    return session.committed.then(committed => {
      if (!committed) {
        if (isLatest()) cancelPending();
        return false;
      }
      if (!isLatest()) return false;
      if (focus) {
        // A menu may still be closing when the snapshot commit settles. Wait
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
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    let scrollFrame = 0, restoreFrame = 0, settleTimer = 0, disposed = false;
    const sync = () => {
      if (disposed || restoreFrame || performance.now() < locked.current) return;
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
    const onWheel = e => {
      if (!mode.current || e.defaultPrevented || e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
          e.target.closest('dialog,input,textarea,select,[contenteditable="true"]') || document.querySelector('dialog:modal')) return;
      const i = index.current, el = document.getElementById(ids[i]);
      if (!el) return;
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (!d) return;
      const direction = Math.sign(d), now = performance.now();
      const input = wheel.current, magnitude = Math.abs(d), gap = now - input.last;
      const sameGesture = gap < 160;
      const turnAge = now - input.turnedAt, steady = magnitude >= (input.lastMagnitude || 0) * .98;
      const renewedPulse = turnAge >= 460 &&
        ((gap >= 45 && magnitude >= 8 && steady) ||
         (turnAge >= 850 && magnitude >= 12 && steady) ||
         (direction === -input.direction && magnitude >= 24) ||
         (magnitude >= Math.max(24, (input.lastMagnitude || 0) * 1.8)));
      const remember = gesture => {
        wheel.current = {sum: 0, last: now, gesture, turnedAt: now, direction, lastMagnitude: magnitude};
      };
      const hold = () => {
        e.preventDefault();
        if (input.gesture) { input.last = now; input.lastMagnitude = magnitude; }
      };
      if (now < locked.current || (input.gesture === 'chapter' && sameGesture && !renewedPulse)) {
        hold();
        return;
      }
      // Nested reading areas keep their own scroll and may not spill one
      // physical input into document scrolling or a new chapter.
      for (let node = e.target; node && node !== el && node !== document.body && node !== document.documentElement; node = node.parentElement) {
        if (!/^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)) continue;
        const remaining = direction > 0 ? node.scrollHeight - node.clientHeight - node.scrollTop : node.scrollTop;
        if (remaining <= 1) continue;
        e.preventDefault();
        node.scrollBy({top: direction * Math.min(magnitude, remaining), behavior: 'instant'});
        remember(magnitude >= remaining - 1 ? 'panel-edge' : 'panel');
        return;
      }
      if (sameGesture && input.direction === direction) {
        if (input.gesture === 'panel') {
          e.preventDefault(); remember('panel-edge'); return;
        }
        if ((input.gesture === 'panel-edge' || input.gesture === 'edge') && !renewedPulse) {
          hold(); return;
        }
      }
      const top = window.scrollY;
      const start = el.getBoundingClientRect().top + top;
      const next = document.getElementById(ids[i + 1]);
      const documentHeight = document.documentElement.scrollHeight;
      const chapterEnd = next ? next.getBoundingClientRect().top + top : documentHeight;
      const max = Math.max(0, documentHeight - innerHeight);
      const first = Math.max(0, Math.min(start, max));
      const last = Math.max(first, Math.min(chapterEnd - innerHeight, max));
      const room = direction > 0 ? last - top : top - first;
      e.preventDefault();
      if (room > 1) {
        window.scrollTo({top: top + direction * Math.min(magnitude, room), behavior: 'instant'});
        // A wheel event reaching the edge is still part of reading, not a turn.
        remember(magnitude >= room - 1 ? 'edge' : null);
        return;
      }
      const adjacentId = ids[i + direction];
      if (!adjacentId) { remember('edge'); return; }
      const sum = input.gesture === null && sameGesture && Math.sign(input.sum) === direction ? input.sum + d : d;
      wheel.current = {sum, last: now, gesture: null};
      if (e.deltaMode !== 0 || Math.abs(sum) >= 18 || (gap >= 45 && magnitude >= 12)) {
        if (direction < 0) {
          const prev = document.getElementById(adjacentId);
          const prevStart = prev ? prev.getBoundingClientRect().top + top : first;
          // Reverse into the final readable view, not the start of a long chapter.
          go(i - 1, {pageTop: Math.max(0, prevStart, first - innerHeight)});
        } else {
          go(i + 1);
        }
        remember('chapter');
      }
    };
    const key = e => {
      if (!mode.current || document.querySelector('dialog:modal')) return;
      if (e.target.closest('dialog,input,textarea,select,button,a,svg,[data-scroll-lock]')) return;
      const direction = {PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1}[e.key];
      if (!direction) return;
      if (e.repeat || performance.now() < locked.current) { e.preventDefault(); return; }
      const i = derive(), el = document.getElementById(ids[i]);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.height > innerHeight + 100 && ((direction > 0 && r.bottom > innerHeight + 5) || (direction < 0 && r.top < -5))) return;
      e.preventDefault();
      if (ids[i + direction]) go(i + direction, {focus: true});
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
    window.addEventListener('wheel', onWheel, {passive: false});
    window.addEventListener('keydown', key);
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
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', key);
      window.removeEventListener('popstate', scheduleRestore);
      window.removeEventListener('hashchange', scheduleRestore);
    };
  }, [ids, derive, go, setGuided, cancelPending]);

  return {active, guided: guided && desktop, setGuided, go, cancelPending, reduced, desktop, long};
}
