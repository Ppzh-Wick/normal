const available = new Set([0, 16, 32, 48, 64, 80, 96, 112, 128, 136, 144, 160, 176, 192, 208, 272]);
const root = import.meta.env.BASE_URL + 'li-paper/uhd/';

export function paperDetailURL(index) {
  return root + String(index).padStart(3, '0') + '.webp';
}

// The preview has isolated 4K samples. Only one can occur in a pair of
// consecutive poses. Keep the most recently decoded sample for reversals.
export function createPaperDetail(invalidate) {
  let wanted = -1, loaded = -1, image = null, loading = null, timer = 0;
  const failed = new Set();

  function cancel() {
    clearTimeout(timer);
    if (loading) {
      loading.onload = loading.onerror = null;
      loading.removeAttribute('src');
      loading = null;
    }
  }

  function select(lower, upper, enabled) {
    let index = -1;
    if (enabled) index = available.has(lower) ? lower : available.has(upper) ? upper : -1;
    if (wanted === index) return;
    cancel();
    wanted = index;
    if (index < 0 || index === loaded || failed.has(index)) return;
    timer = setTimeout(() => {
      const candidate = new Image();
      loading = candidate;
      candidate.decoding = 'async';
      candidate.fetchPriority = 'low';
      candidate.onerror = () => {
        if (loading !== candidate) return;
        failed.add(index);
        loading = null;
      };
      candidate.onload = async () => {
        try { await candidate.decode(); } catch { /* WebKit can reject a drawable image. */ }
        if (loading !== candidate) return;
        loading = null;
        if (candidate.naturalWidth !== 3840 || candidate.naturalHeight !== 2160) {
          failed.add(index);
          return;
        }
        image = candidate;
        loaded = index;
        invalidate();
      };
      candidate.src = paperDetailURL(index);
    }, 110);
  }

  function release() {
    cancel();
    image = null;
    wanted = loaded = -1;
    failed.clear();
  }

  return {select, pixels: index => wanted === index && loaded === index ? image : null, release};
}
