import {createPaperPacks} from './paper-jpeg-packs.js';
import {lastPaperSample, paperDetailURL} from './paper-detail.js';

function closeImage(image) {
  if (image.close) image.close();
  else image.removeAttribute('src');
}

async function decode(index, jpeg, bitmap) {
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
    return bitmap ? await createImageBitmap(image) : image;
  } finally {
    image.onload = image.onerror = null;
    if (jpeg) URL.revokeObjectURL(url);
  }
}

export function followNativePaper(section, stage, canvas) {
  const bitmap = typeof createImageBitmap === 'function' && canvas.getContext('bitmaprenderer');
  const context = bitmap || canvas.getContext('2d',{alpha:false});
  const opening = stage.querySelector('.pl-still'), end = stage.querySelector('.pl-end');
  const frames = new Map(), jobs = new Set(), failed = new Set(), invalidJpeg = new Set();
  const packs = createPaperPacks(() => {pump(); queue();});
  let nearby = false, raf = 0, target = -1, drawn = -1, step = 1, wanted = [];
  let generation = 0, lastMove = 0;

  function queue() {
    if (nearby && !raf) raf = requestAnimationFrame(update);
  }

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
      const image = await decode(index,jpeg,bitmap);
      if (session !== generation) {closeImage(image); return;}
      if ((image.naturalWidth || image.width) !== 3840 || (image.naturalHeight || image.height) !== 2160) {
        closeImage(image); throw new Error('Unexpected paper resolution');
      }
      frames.set(index,image);
      trim();
      if (drawn < 0 || Math.abs(index-target) < Math.abs(drawn-target)) queue();
    } catch {
      if (session === generation) (jpeg ? invalidJpeg : failed).add(index);
    } finally {
      if (session === generation) {jobs.delete(index); pump();}
    }
  }

  function pump() {
    if (!nearby) return;
    for (const index of wanted) {
      if (jobs.size >= 2) break;
      if (index === drawn || frames.has(index) || jobs.has(index)) continue;
      const jpeg = !invalidJpeg.has(index) && packs.jpeg(index);
      if (jpeg) load(index,jpeg);
      else if (invalidJpeg.has(index) || packs.unavailable(index)) {
        if (!failed.has(index)) load(index,null);
      } else if (index === target) packs.focus(index);
    }
  }

  function select(index) {
    if (index === target) return;
    const now = performance.now();
    if (target >= 0) {
      const delta = index-target, elapsed = now-lastMove;
      const speed = elapsed < 100 ? Math.round(Math.abs(delta)*16.7/Math.max(8,elapsed)) : 1;
      step = Math.sign(delta)*Math.min(10,Math.max(1,speed));
    }
    lastMove = now;
    target = index;
    // During a flick, spend decode time on the next screen refreshes instead
    // of neighbors that the gesture has already skipped.
    const path = Math.abs(step) > 1 ? [0,1,2,3,-1] : [0,1,2,-1,3,4];
    wanted = path.map(offset => index+offset*step).filter(i => i >= 0 && i <= lastPaperSample);
    packs.warm(index,step);
    pump();
  }

  function paint() {
    let best = drawn, distance = drawn < 0 ? Infinity : Math.abs(drawn-target);
    for (const index of frames.keys()) {
      const delta = Math.abs(index-target);
      if (delta < distance) {best = index; distance = delta;}
    }
    for (const [index, poster] of [[0,opening],[lastPaperSample,end]]) {
      if (poster.complete && poster.naturalWidth === 3840 && Math.abs(index-target) <= distance) {
        best = index; distance = Math.abs(index-target);
      }
    }
    if (best < 0 || !context) return;
    if ((best === 0 && opening.complete && opening.naturalWidth === 3840) ||
        (best === lastPaperSample && end.complete && end.naturalWidth === 3840)) {
      stage.dataset.surface = best === 0 ? 'opening' : 'end';
      return;
    }
    if (best !== drawn) {
      if (canvas.width !== 3840) {canvas.width = 3840; canvas.height = 2160;}
      const image = frames.get(best);
      if (bitmap) {
        bitmap.transferFromImageBitmap(image);
        frames.delete(best);
      } else context.drawImage(image,0,0);
      canvas.dataset.frame = String(best);
      drawn = best;
    }
    stage.dataset.surface = 'detail';
  }

  function update() {
    raf = 0;
    if (!nearby) return;
    const r = section.getBoundingClientRect();
    const travel = Math.max(1,r.height-stage.clientHeight);
    const index = Math.round(lastPaperSample * Math.max(0,Math.min(1,-r.top/travel)));
    select(index);
    paint();
  }

  function release() {
    generation++;
    cancelAnimationFrame(raf);
    raf = 0; target = drawn = -1; step = 1; wanted = [];
    packs.release(); jobs.clear(); failed.clear(); invalidJpeg.clear();
    for (const image of frames.values()) closeImage(image);
    frames.clear();
    if (canvas.width > 1) canvas.width = canvas.height = 1;
    delete canvas.dataset.frame;
    delete stage.dataset.surface;
  }

  const visibility = new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    if (nearby) {opening.loading = end.loading = 'eager'; queue();}
    else release();
  },{rootMargin:'180% 0px'});
  const geometry = new ResizeObserver(queue);
  visibility.observe(section); geometry.observe(section); geometry.observe(stage);
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  opening.addEventListener('load',queue); end.addEventListener('load',queue);
  return () => {
    nearby = false; visibility.disconnect(); geometry.disconnect();
    window.removeEventListener('scroll',queue); window.removeEventListener('resize',queue);
    opening.removeEventListener('load',queue); end.removeEventListener('load',queue);
    release();
  };
}
