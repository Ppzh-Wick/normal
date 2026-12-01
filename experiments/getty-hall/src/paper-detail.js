const root = import.meta.env.BASE_URL + 'li-paper/uhd/';

export function paperDetailURL(index) {
  return root + String(index).padStart(3, '0') + '.webp';
}

// At rest, refine the same two poses used for the moving crossfade.
export function createPaperDetail(invalidate) {
  const frames = new Map();
  let first = -1, last = -1;

  function discard(index, frame) {
    frames.delete(index);
    frame.image.onload = frame.image.onerror = null;
    if (!frame.ready) frame.image.removeAttribute('src');
  }

  function load(index) {
    if (frames.has(index)) return;
    const image = new Image();
    const frame = {image, ready: false};
    frames.set(index, frame);
    image.decoding = 'async';
    image.fetchPriority = 'low';
    image.onload = async () => {
      try { await image.decode(); } catch { /* WebKit can reject a drawable image. */ }
      if (frames.get(index) !== frame) return;
      frame.ready = image.naturalWidth === 3840 && image.naturalHeight === 2160;
      if (frame.ready && frames.get(first)?.ready && frames.get(last)?.ready) invalidate();
    };
    image.src = paperDetailURL(index);
  }

  function select(lower, upper, enabled) {
    const start = enabled ? lower : -1;
    const end = enabled ? upper : -1;
    if (first === start && last === end) return;
    first = start;
    last = end;
    for (const [index, frame] of frames) {
      if (enabled ? index !== first && index !== last : !frame.ready) discard(index, frame);
    }
    if (enabled) {
      load(first);
      if (last !== first) load(last);
    }
  }

  function pixels(index) {
    if (first < 0 || !frames.get(first)?.ready || !frames.get(last)?.ready) return null;
    return frames.get(index)?.image;
  }

  function release() {
    for (const [index, frame] of frames) discard(index, frame);
    first = last = -1;
  }

  return {select, pixels, release};
}
