// The HD sheets hold consecutive Blender samples. The overview covers the
// entire shot in one request, including jumps to parts that haven't loaded yet.
const root = import.meta.env.BASE_URL + 'li-paper/';
const lastFrame = 272;
const framesPerSheet = 6;
const hd = {width:1280, height:720, columns:3};
const overview = {width:384, height:216, columns:9};

function loadImage(filename, priority, invalidate) {
  const image = new Image();
  const asset = {pixels:null, failed:false, release};
  let released = false;
  image.decoding = 'async';
  image.fetchPriority = priority;
  const decoded = typeof image.decode === 'function' ? null : new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });
  image.src = root + filename;
  prepare();
  return asset;

  async function prepare() {
    try {
      await (decoded || image.decode());
      if (released) return;
      let pixels = image;
      if (typeof createImageBitmap === 'function') {
        try { pixels = await createImageBitmap(image); }
        catch { /* The decoded image can also be drawn directly. */ }
      }
      if (released) {pixels.close?.(); return;}
      asset.pixels = pixels;
    } catch {
      if (released) return;
      asset.failed = true;
    }
    invalidate();
  }

  function release() {
    released = true;
    image.onload = image.onerror = null;
    image.removeAttribute('src');
    asset.pixels?.close?.();
    asset.pixels = null;
  }
}

function drawTile(ctx, image, tile, grid) {
  ctx.drawImage(image, tile % grid.columns * grid.width, Math.floor(tile / grid.columns) * grid.height,
    grid.width, grid.height, 0, 0, hd.width, hd.height);
}

export function createPaperFrames(canvas, invalidate, unavailable) {
  const ctx = canvas.getContext('2d', {alpha:false});
  const sheets = new Map();
  let preview = null;
  let lastTarget = null, lastGroup = -1, lastDrawn = -1;
  let settle = 0;

  function warm(group, direction) {
    if (lastGroup === group) return;
    lastGroup = group;
    // Three decoded HD sheets cover both directions without retaining the film.
    for (const [id, asset] of sheets) {
      if (Math.abs(id - group) > 1) {asset.release(); sheets.delete(id);}
    }
    for (const id of [group, group + direction, group - direction]) {
      if (id < 0 || id * framesPerSheet > lastFrame || sheets.has(id)) continue;
      const file = 'classroom-hd-' + String(id).padStart(2, '0') + '.webp';
      sheets.set(id, loadImage(file, id === group ? 'high' : 'low', invalidate));
    }
  }

  function paint(progress) {
    if (!ctx) {unavailable(); return false;}
    if (!preview) preview = loadImage('classroom-overview.webp', 'high', invalidate);
    const target = progress * lastFrame;
    const lower = Math.floor(target), upper = Math.ceil(target);
    const group = Math.floor(lower / framesPerSheet);
    const delta = lastTarget === null ? 0 : target - lastTarget;
    if (lastTarget !== target) {
      lastTarget = target;
      clearTimeout(settle);
      // Large flicks still paint from the overview on every scroll. Avoid
      // starting downloads for every HD group crossed on the way.
      if (Math.abs(delta) >= framesPerSheet && preview.pixels) {
        settle = setTimeout(() => warm(group, Math.sign(delta)), 45);
      } else {
        warm(group, delta < 0 ? -1 : 1);
      }
    }

    // A download may finish after the hand has stopped. Keep the exact
    // pixels on screen and pick up that detail on the next movement.
    if (lastDrawn === target) return true;
    const a = sheets.get(group), b = sheets.get(Math.floor(upper / framesPerSheet));
    const detailed = !!(a?.pixels && b?.pixels);
    if (!detailed && !preview.pixels) {
      if (preview.failed && (a?.failed || b?.failed)) unavailable();
      return false;
    }
    // The initial poster already shows the full-resolution opening pose.
    if (lastDrawn < 0 && target === 0 && !detailed) return false;
    const position = detailed ? target : target / 4;
    const low = Math.floor(position), mix = position - low;
    const grid = detailed ? hd : overview;
    const first = detailed ? a.pixels : preview.pixels;
    const tile = detailed ? low % framesPerSheet : low;
    drawTile(ctx, first, tile, grid);
    // Blend only the fractional distance between adjacent rendered poses.
    // No clock or inertia advances this blend once scrolling stops.
    if (mix > 0) {
      ctx.globalAlpha = mix;
      drawTile(ctx, detailed ? b.pixels : preview.pixels, detailed ? upper % framesPerSheet : low + 1, grid);
      ctx.globalAlpha = 1;
    }
    lastDrawn = target;
    return true;
  }

  function release() {
    clearTimeout(settle);
    for (const asset of sheets.values()) asset.release();
    sheets.clear();
    preview?.release();
    preview = null;
    lastGroup = lastDrawn = -1;
    lastTarget = null;
  }
  return {paint, release};
}
