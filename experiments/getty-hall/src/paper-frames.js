import {createPaperSheetCache} from './paper-sheet-cache.js';
import {createPaperDetail} from './paper-detail.js';

const lastSample = 272;
const samplesPerSheet = 6;
const normal = {width:1280, height:720};
const wide = {width:1920, height:1080};
const ultra = {width:3840, height:2160};

function drawFrame(context, sheet, detail, index, source, output) {
  if (detail) {
    context.drawImage(detail, 0, 0, output.width, output.height);
    return;
  }
  const tile = index % samplesPerSheet;
  context.drawImage(sheet, tile % 3 * source.width, Math.floor(tile / 3) * source.height,
    source.width, source.height, 0, 0, output.width, output.height);
}

export function createPaperFrames(motionCanvas, detailCanvas, invalidate) {
  const motion = motionCanvas.getContext('2d', {alpha:false});
  const still = detailCanvas.getContext('2d', {alpha:false});
  const cache = createPaperSheetCache(invalidate);
  const detail = createPaperDetail(invalidate);
  let lastInput = null, direction = 1;
  let motionPose = -1, detailPose = -1, detailQuality = '';

  function paint(progress, screenPixels, refine) {
    if (!motion) return 'failed';
    const target = progress * lastSample;
    if (lastInput !== null && target !== lastInput) direction = Math.sign(target - lastInput);
    lastInput = target;
    const lower = Math.floor(target), upper = Math.ceil(target);
    const group = Math.floor(lower / samplesPerSheet), nextGroup = Math.floor(upper / samplesPerSheet);
    const highDensity = refine && still && screenPixels > normal.width;
    cache.warm(group, nextGroup, direction, highDensity);
    detail.select(lower, upper, highDensity && screenPixels > wide.width);

    const firstDetail = detail.pixels(lower), secondDetail = detail.pixels(upper);
    const full = highDensity && cache.pixels(group, true) && cache.pixels(nextGroup, true);
    const source = full ? wide : normal;
    const first = cache.pixels(group, !!full), second = cache.pixels(nextGroup, !!full);
    const output = firstDetail || secondDetail ? ultra : source;
    const isDetail = output !== normal;
    const quality = source.width + '/' + output.width;
    if (isDetail && detailPose === target && detailQuality === quality) return 'detail';
    if (!isDetail && motionPose === target) return 'canvas';
    if ((!first && !firstDetail) || (!second && !secondDetail)) {
      if (motionPose === target) return 'canvas';
      const broken = higher => cache.failed(group, higher) || cache.failed(nextGroup, higher);
      return broken(false) && (!highDensity || broken(true)) ? 'failed' : 'pending';
    }

    // Only the stationary surface ever allocates a large backing store.
    // Resuming a gesture just reveals the existing 720p motion canvas.
    const context = isDetail ? still : motion;
    if (isDetail && detailCanvas.width !== output.width) {
      detailCanvas.width = output.width;
      detailCanvas.height = output.height;
    }
    drawFrame(context, first, firstDetail, lower, source, output);
    if (lower !== upper) {
      context.globalAlpha = target - lower;
      drawFrame(context, second, secondDetail, upper, source, output);
      context.globalAlpha = 1;
    }
    if (isDetail) {
      detailPose = target;
      detailQuality = quality;
      return 'detail';
    }
    motionPose = target;
    return 'canvas';
  }

  function release() {
    cache.release();
    detail.release();
    lastInput = null;
    motionPose = detailPose = -1;
    detailQuality = '';
    if (detailCanvas.width > 1) detailCanvas.width = detailCanvas.height = 1;
  }
  return {paint, release};
}
