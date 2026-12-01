import {createPaperSheetCache} from './paper-sheet-cache.js';
import {createPaperDetail, lastPaperSample} from './paper-detail.js';

const samplesPerSheet = 6;

export function createPaperFrames(motionCanvas, detailCanvas, invalidate) {
  const motion = motionCanvas.getContext('2d', {alpha:false});
  const still = detailCanvas.getContext('2d', {alpha:false});
  const cache = createPaperSheetCache(invalidate);
  const detail = createPaperDetail(invalidate);
  let previous = -1, direction = 1, resumePreloadAt = 0;
  let motionPose = -1, motionSource = 0, detailPose = -1;

  function paint(progress, screenPixels, nearby, filmBuffered) {
    if (!motion) return 'failed';
    // Mixing two falling sheets makes two translucent edges, even at 4K.
    const index = Math.round(progress * lastPaperSample);
    const now = performance.now();
    if (previous >= 0 && index !== previous) {
      direction = Math.sign(index - previous);
      if (Math.abs(index - previous) >= 3) resumePreloadAt = now + 80;
    }
    previous = index;
    const group = Math.floor(index / samplesPerSheet);
    const wide = screenPixels > 1280;
    const ultra = nearby && still && screenPixels > 1920;
    // A buffered all-keyframe movie can follow a flick without decoding
    // sprite sheets that are already several poses behind the scroll.
    const prefetch = !filmBuffered || now >= resumePreloadAt;
    if (prefetch) cache.warm(group, direction, wide);
    if (prefetch || !ultra) detail.select(index, direction, ultra);
    if (ultra) {
      if (detailPose === index) return 'detail';
      const image = detail.pixels(index);
      if (image) {
        if (detailCanvas.width !== 3840) {
          detailCanvas.width = 3840;
          detailCanvas.height = 2160;
        }
        still.drawImage(image, 0, 0);
        detailPose = index;
        return 'detail';
      }
    }
    const full = wide && cache.pixels(group, true);
    const sheet = full || cache.pixels(group);
    if (!sheet) return cache.failed(group) && (!wide || cache.failed(group, true)) ? 'failed' : 'pending';
    const sourceWidth = full ? 1920 : 1280;
    const width = wide ? 1920 : 1280;
    if (motionCanvas.width !== width) {
      motionCanvas.width = width;
      motionCanvas.height = width * 9/16;
      motionPose = -1;
    }
    if (motionPose !== index || motionSource !== sourceWidth) {
      const tile = index % samplesPerSheet, sourceHeight = sourceWidth * 9/16;
      motion.drawImage(sheet, tile % 3 * sourceWidth, Math.floor(tile / 3) * sourceHeight,
        sourceWidth, sourceHeight, 0, 0, width, motionCanvas.height);
      motionPose = index;
      motionSource = sourceWidth;
    }
    return 'canvas';
  }

  function release() {
    cache.release();
    detail.release();
    previous = motionPose = detailPose = -1;
    resumePreloadAt = 0;
    if (detailCanvas.width > 1) detailCanvas.width = detailCanvas.height = 1;
  }
  return {paint, release};
}
