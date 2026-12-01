const mediaRoot = import.meta.env.BASE_URL + 'li-paper/';
const groupCount = 46;
const networkLimit = 3;

function discard(pixels) {
  if (pixels?.close) pixels.close();
  else pixels?.removeAttribute('src');
}

async function decodeSheet(asset, signal) {
  if (asset.blob && typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(asset.blob); }
    catch (error) { if (signal.aborted) throw error; }
  }

  // Direct image URLs also work in WebKit when a local file cannot use fetch.
  const objectURL = asset.blob ? URL.createObjectURL(asset.blob) : null;
  const image = new Image();
  image.decoding = 'async';
  try {
    await new Promise((resolve, reject) => {
      const abort = () => {
        image.removeAttribute('src');
        reject(new DOMException('Aborted', 'AbortError'));
      };
      signal.addEventListener('abort', abort, {once:true});
      const finish = callback => () => {
        signal.removeEventListener('abort', abort);
        callback();
      };
      image.onload = finish(resolve);
      image.onerror = finish(() => reject(new Error('Cannot load ' + asset.url)));
      if (signal.aborted) abort();
      else image.src = objectURL || asset.url;
    });
    if (typeof image.decode === 'function') {
      // Some WebKit versions reject decode() for an already drawable image.
      try { await image.decode(); }
      catch (error) { if (!image.naturalWidth) throw error; }
    }
    return image;
  } catch (error) {
    discard(image);
    throw error;
  } finally {
    image.onload = image.onerror = null;
    if (objectURL) URL.revokeObjectURL(objectURL);
  }
}

export function createPaperSheetCache(onReady) {
  const localFile = location.protocol === 'file:';
  const entries = new Map();
  const downloads = new Map();
  let required = [], decodeWindow = [], fetchWindow = [];
  let decoder = null, previous = '', retryPump = 0, lastPreemption = -Infinity;

  function entry(id, wide) {
    const key = id + (wide ? groupCount : 0);
    if (!entries.has(key)) {
      const quality = wide ? 'fhd' : 'hd';
      const url = mediaRoot + 'classroom-' + quality + '-' + String(id).padStart(2, '0') + '.webp';
      entries.set(key, {url, blob:null, pixels:null, failed:false});
    }
    return entries.get(key);
  }

  async function download(asset) {
    const controller = new AbortController();
    downloads.set(asset, controller);
    try {
      const response = await fetch(asset.url, {
        signal:controller.signal, priority:required.includes(asset) ? 'high' : 'low'
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = await response.blob();
      if (!controller.signal.aborted) asset.blob = bytes;
    } catch {
      if (!controller.signal.aborted) {
        asset.failed = true;
        if (required.includes(asset)) onReady();
      }
    } finally {
      downloads.delete(asset);
      pump();
    }
  }

  async function decode(asset) {
    const controller = new AbortController();
    decoder = {asset, controller};
    try {
      const pixels = await decodeSheet(asset, controller.signal);
      if (controller.signal.aborted || !decodeWindow.includes(asset)) discard(pixels);
      else {
        asset.pixels = pixels;
        if (required.includes(asset)) onReady();
      }
    } catch {
      if (!controller.signal.aborted) {
        asset.failed = true;
        if (required.includes(asset)) onReady();
      }
    } finally {
      decoder = null;
      pump();
    }
  }

  function pump() {
    if (!decoder) {
      const next = decodeWindow.find(a => !a.failed && !a.pixels && (localFile || a.blob));
      if (next) decode(next);
    }
    if (localFile) return;
    for (const asset of fetchWindow) {
      if (asset.failed || asset.blob || downloads.has(asset)) continue;
      const urgent = required.includes(asset);
      // Keep one network slot available for a sudden reversal or long flick.
      if (!urgent && downloads.size >= networkLimit - 1) break;
      if (downloads.size < networkLimit) {download(asset); continue;}
      const stale = [...downloads].reverse().find(([a,c]) => !required.includes(a) && !c.signal.aborted);
      if (urgent && stale) {
        const wait = 75 - (performance.now() - lastPreemption);
        if (wait <= 0) {
          lastPreemption = performance.now();
          stale[1].abort();
        } else if (!retryPump) {
          retryPump = setTimeout(() => {retryPump = 0; pump();}, wait);
        }
      }
      break;
    }
  }

  function warm(group, upperGroup, direction, wide) {
    const step = direction < 0 ? -1 : 1;
    const signature = [group, upperGroup, step, !!wide].join('/');
    if (previous === signature) return;
    previous = signature;
    const leading = step > 0 ? upperGroup : group;
    const ids = [...new Set([group, upperGroup, leading+step, leading+2*step, leading-step, leading+3*step])]
      .filter(id => Number.isInteger(id) && id >= 0 && id < groupCount);
    const targets = ids.filter(id => id === group || id === upperGroup);
    const motion = ids.map(id => entry(id,false));
    required = targets.map(id => entry(id,false));
    if (wide) required.push(...targets.map(id => entry(id,true)));
    // Look ahead along the gesture at motion resolution. Decode full-HD
    // sheets only for the pose the visitor has stopped to inspect.
    decodeWindow = [...new Set([...required,...motion.slice(0,4)])];
    fetchWindow = [...new Set([...decodeWindow,...motion])];
    for (const asset of entries.values()) {
      if (asset.pixels && !decodeWindow.includes(asset)) {discard(asset.pixels); asset.pixels = null;}
    }
    if (decoder && !decodeWindow.includes(decoder.asset)) decoder.controller.abort();
    pump();
  }

  function release() {
    required = []; decodeWindow = []; fetchWindow = []; previous = '';
    clearTimeout(retryPump); retryPump = 0; lastPreemption = -Infinity;
    for (const controller of downloads.values()) controller.abort();
    decoder?.controller.abort();
    for (const asset of entries.values()) {discard(asset.pixels); asset.pixels = asset.blob = null;}
    entries.clear();
  }

  const get = (id, wide) => Number.isInteger(id) && id >= 0 && id < groupCount
    ? entries.get(id + (wide ? groupCount : 0)) : undefined;
  return {
    warm, release,
    pixels:(id,wide=false) => get(id,wide)?.pixels || null,
    failed:(id,wide=false) => get(id,wide)?.failed || false
  };
}
