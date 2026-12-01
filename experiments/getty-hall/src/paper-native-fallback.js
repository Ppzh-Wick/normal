import {createPaperPacks} from './paper-jpeg-packs.js';
import {paperDetailURL} from './paper-detail.js';

function closeImage(image) {
  if (image.close) image.close();
  else image.removeAttribute('src');
}

async function decode(index, jpeg) {
  if (jpeg && typeof createImageBitmap === 'function') {
    try {return await createImageBitmap(jpeg);} catch { /* Use the image decoder below. */ }
  }
  const url = jpeg ? URL.createObjectURL(jpeg) : paperDetailURL(index);
  const image = new Image();
  image.decoding = 'async';
  try {
    await new Promise((resolve,reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    try {await image.decode();} catch { /* A loaded WebKit image may still be drawable. */ }
    return image;
  } finally {
    image.onload = image.onerror = null;
    if (jpeg) URL.revokeObjectURL(url);
  }
}

// Used when neither media decoder can supply native UHD frames.
export function createPaperJpegFrames(onReady) {
  const frames = new Map(), jobs = new Set(), failed = new Set(), invalidJpeg = new Set();
  const packs = createPaperPacks(() => {pump();});
  let generation = 0, wanted = [], target = -1, taken = -1;
  function trim() {
    // A 4K RGBA decode occupies about 32 MiB. Retain a bounded set of poses,
    // evicting those furthest from the predicted path first.
    if (frames.size <= 8) return;
    const keep = new Set(wanted);
    const discard = [...frames.keys()].filter(i => !keep.has(i))
      .sort((a,b) => Math.abs(b-target)-Math.abs(a-target));
    while (frames.size > 8 && discard.length) {
      const index = discard.shift();
      closeImage(frames.get(index)); frames.delete(index);
    }
  }

  async function load(index, jpeg) {
    const session = generation;
    jobs.add(index);
    try {
      const image = await decode(index,jpeg);
      if (session !== generation) {closeImage(image); return;}
      if ((image.naturalWidth || image.width) !== 3840 || (image.naturalHeight || image.height) !== 2160) {
        closeImage(image); throw new Error('Unexpected paper resolution');
      }
      frames.set(index,image);
      trim();
      if (wanted.length) onReady();
    } catch {
      if (session === generation) (jpeg ? invalidJpeg : failed).add(index);
    } finally {
      if (session === generation) {jobs.delete(index); pump();}
    }
  }

  function pump() {
    if (!wanted.length) return;
    for (const index of wanted) {
      if (jobs.size >= 2) break;
      if (index === taken || frames.has(index) || jobs.has(index)) continue;
      const jpeg = !invalidJpeg.has(index) && packs.jpeg(index);
      if (jpeg) load(index,jpeg);
      else if (invalidJpeg.has(index) || packs.unavailable(index)) {
        if (!failed.has(index)) load(index,null);
      } else if (index === target) packs.focus(index);
    }
  }

  function request(indices) {
    if (!indices.length) return;
    wanted = indices;
    target = indices[0];
    packs.warm(target, (indices[1] ?? target + 1) - target);
    pump();
  }

  function take(index) {
    const frame = frames.get(index);
    frames.delete(index);
    taken = index;
    return frame;
  }

  function release() {
    generation++;
    wanted = []; taken = -1;
    packs.release(); jobs.clear(); failed.clear(); invalidJpeg.clear();
    for (const image of frames.values()) closeImage(image);
    frames.clear();
  }

  return {request, take, has:index => frames.has(index), release};
}
