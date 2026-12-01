const root = import.meta.env.BASE_URL + 'li-paper/uhd/';
export const lastPaperSample = 272;

export function paperDetailURL(index) {
  return root + String(index).padStart(3, '0') + '.webp';
}

// Keep a small decoded neighborhood. The current pose gets the first slot,
// then the next poses in the direction of travel and one for a reversal.
export function createPaperDetail(invalidate) {
  const frames = new Map();
  let wanted = [];
  let current = -1, step = 0;

  function discard(index, frame) {
    frames.delete(index);
    frame.image.onload = frame.image.onerror = null;
    frame.image.removeAttribute('src');
  }

  function load(index) {
    const image = new Image();
    const frame = {image, state:'loading'};
    frames.set(index, frame);
    image.decoding = 'async';
    image.fetchPriority = index === current ? 'auto' : 'low';
    function finish(ready) {
      if (frames.get(index) !== frame) return;
      frame.state = ready ? 'ready' : 'failed';
      if (ready && index === current) invalidate();
      pump();
    }
    image.onerror = () => finish(false);
    image.onload = async () => {
      try { await image.decode(); } catch { /* A drawable WebKit image can reject decode(). */ }
      finish(image.naturalWidth === 3840 && image.naturalHeight === 2160);
    };
    image.src = paperDetailURL(index);
  }

  function pump() {
    let pending = 0;
    for (const frame of frames.values()) if (frame.state === 'loading') pending++;
    for (const index of wanted) {
      if (pending >= 2) break;
      if (!frames.has(index)) {load(index); pending++;}
    }
  }

  function select(index, direction, enabled) {
    if (!enabled) {
      if (current !== -1) release();
      return;
    }
    if (current === index && step === direction) return;
    current = index;
    step = direction;
    wanted = [index, index+step, index+2*step, index-step, index+3*step]
      .filter(i => i >= 0 && i <= lastPaperSample);
    for (const [i, frame] of frames) if (!wanted.includes(i)) discard(i, frame);
    pump();
  }

  function release() {
    wanted = [];
    current = -1;
    for (const [index, frame] of frames) discard(index, frame);
  }
  return {
    select, release,
    pixels(index) {
      const frame = frames.get(index);
      return frame?.state === 'ready' ? frame.image : null;
    }
  };
}
