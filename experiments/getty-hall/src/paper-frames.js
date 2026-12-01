import {createPaperSheetCache} from './paper-sheet-cache.js';
import {createPaperDetail} from './paper-detail.js';

const lastSample = 272;
const samplesPerSheet = 6;
const normal = {width:1280, height:720};
const wide = {width:1920, height:1080};
const ultra = {width:3840, height:2160};

function drawTile(context, pixels, index, source, output) {
  const tile = index % samplesPerSheet;
  context.drawImage(pixels, tile % 3 * source.width, Math.floor(tile / 3) * source.height,
    source.width, source.height, 0, 0, output.width, output.height);
}

export function createPaperFrames(canvas, invalidate) {
  const context = canvas.getContext('2d', {alpha:false});
  const cache = createPaperSheetCache(invalidate);
  const detail = createPaperDetail(invalidate);
  let lastInput = null, direction = 1;
  let lastPainted = -1, lastWidth = 0;

  function paint(progress, screenPixels, fast, visibleInterior) {
    if (!context) return 'failed';
    const highDensity = screenPixels > normal.width;
    const target = progress * lastSample;
    if (lastInput !== null && target !== lastInput) direction = Math.sign(target - lastInput);
    lastInput = target;
    const lower = Math.floor(target), upper = Math.ceil(target);
    const group = Math.floor(lower / samplesPerSheet), nextGroup = Math.floor(upper / samplesPerSheet);
    // A fast flick may cross a 12-megapixel sheet in one display tick.
    // Reserve that decode for a pose the visitor can actually inspect.
    cache.warm(group, nextGroup, direction, highDensity && !fast);
    const full = highDensity && cache.pixels(group, true) && cache.pixels(nextGroup, true);
    const source = full ? wide : normal;
    detail.select(lower, upper, visibleInterior && screenPixels > wide.width && !fast);
    const firstDetail = detail.pixels(lower), secondDetail = detail.pixels(upper);
    const output = firstDetail || secondDetail ? ultra : highDensity ? wide : normal;
    const first = firstDetail || cache.pixels(group, !!full);
    const second = secondDetail || cache.pixels(nextGroup, !!full);
    if (!first || !second) {
      if (lastPainted === target && canvas.width === output.width) return 'ready';
      const broken = higher => cache.failed(group, higher) || cache.failed(nextGroup, higher);
      return broken(false) && (!highDensity || fast || broken(true)) ? 'failed' : 'pending';
    }
    if (canvas.width !== output.width) {
      canvas.width = output.width;
      canvas.height = output.height;
      lastPainted = -1;
    }
    // Refining resolution at rest uses the identical pair of Blender poses
    // and the identical blend. It cannot advance the paper or the camera.
    if (lastPainted === target && lastWidth >= source.width) return 'ready';
    if (firstDetail) context.drawImage(firstDetail, 0, 0, output.width, output.height);
    else drawTile(context, first, lower, source, output);
    if (lower !== upper) {
      context.globalAlpha = target - lower;
      if (secondDetail) context.drawImage(secondDetail, 0, 0, output.width, output.height);
      else drawTile(context, second, upper, source, output);
      context.globalAlpha = 1;
    }
    lastPainted = target;
    lastWidth = source.width;
    return 'ready';
  }

  function release() {
    cache.release();
    detail.release();
    lastInput = null;
    lastPainted = -1;
    lastWidth = 0;
  }
  return {paint, release};
}
