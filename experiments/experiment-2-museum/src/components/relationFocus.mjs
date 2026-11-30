// Pure presentation math. Node positions are reading layout, not historical coordinates.
export const SELECTED_PORTRAIT_SCALE = 1.55;
export const CENTER_PORTRAIT_SCALE = 1.22;
export function portraitScale(selectedId, nodeId) {
  return selectedId && selectedId === nodeId ? SELECTED_PORTRAIT_SCALE : 1;
}
export function centerPortraitScale(selectedId) {
  return selectedId ? CENTER_PORTRAIT_SCALE : 1;
}
export function portraitTransform(x, y, scale) {
  return `translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`;
}
export function pairCamera(x, y, overview) {
  const cx = overview ? 620 : 480, cy = overview ? 205 : 260;
  return { x: -(x - cx) / 2, y: (overview ? 20 : 0) - (y - cy) / 2, scale: 1 };
}

// SVG units per CSS pixel depend on both the available column and its height.
// Measure before panning so the most distant name stays inside the drawing.
export function fitAtlasFrame(bounds, width, height) {
  const margin = 12;
  if (width <= 2 * margin || height <= 2 * margin || !bounds.width || !bounds.height) return null;
  const units = Math.max(bounds.width / (width - 2 * margin), bounds.height / (height - 2 * margin));
  const w = width * units, h = height * units;
  const cx = bounds.x + bounds.width / 2, cy = bounds.y + bounds.height / 2;
  const edge = 7 * units;
  return {
    viewBox: [cx - w / 2, cy - h / 2, w, h].join(' '),
    cx, cy,
    panX: Math.max(0, (w - bounds.width) / 2 - edge),
    panY: Math.max(0, (h - bounds.height) / 2 - edge),
  };
}

export function keepAtlasInFrame(view, frame) {
  if (!frame) return view;
  return {
    ...view,
    x: Math.max(-frame.panX, Math.min(frame.panX, view.x)),
    y: Math.max(-frame.panY, Math.min(frame.panY, view.y)),
  };
}

export function overviewLabelY(x, y, lineCount, selected, compact) {
  // Keep a selected top portrait's multiline name above it, away from Li's face.
  if (selected && compact && Math.abs(x - 620) < 80 && y < 205) {
    return y - 28 * SELECTED_PORTRAIT_SCALE - 12 - (lineCount - 1) * 17;
  }
  return y + 39 + (selected ? 18 : 0);
}
