// Local display outlines keep the poster independent of web-font loading and OS metrics.
const svgNamespace = 'http://www.w3.org/2000/svg';
const glyphSheet = new URL('../public/type/display-caps.svg', import.meta.url).href;
const openingWidths = [
  [74, 151, 298, 100, 92, 126, 45, 208, 267],
  [230, 103, 196, 298, 185, 102, 267],
];
const standardWidths = { I: 0.40, J: 0.76, L: 0.83, M: 1.47, T: 0.88, W: 1.54, ' ': 0.31 };
const clamp = (number, min, max) => Math.max(min, Math.min(number, max));

function createGlyph(character) {
  if (character === ' ') return null;
  if (/^[0-9A-Z]$/.test(character)) {
    const glyph = document.createElementNS(svgNamespace, 'use');
    glyph.setAttribute('href', glyphSheet + '#g' + character);
    glyph.setAttribute('width', '1');
    glyph.setAttribute('height', '1');
    return glyph;
  }

  const glyph = document.createElementNS(svgNamespace, 'text');
  glyph.setAttribute('y', '.88');
  glyph.setAttribute('font-size', '1');
  glyph.setAttribute('font-family', 'system-ui, sans-serif');
  glyph.setAttribute('font-weight', '900');
  glyph.setAttribute('textLength', '1');
  glyph.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  glyph.setAttribute('fill', 'currentColor');
  glyph.textContent = character;
  return glyph;
}

function shapeRow(row, rowIndex, opening) {
  const characters = Array.from(row);
  const measured = opening && openingWidths[rowIndex]?.length === characters.length
    ? openingWidths[rowIndex]
    : null;
  return characters.map((character, index) => {
    const rhythm = 1 + 0.12 * Math.sin(index * 2.09 + rowIndex);
    return {
      node: createGlyph(character),
      weight: measured ? measured[index] : (standardWidths[character] ?? 1) * rhythm,
      left: 0,
      right: 0,
      height: 0,
    };
  });
}

function fitRow(row, gap, pointer, opening, progress) {
  if (!row.length) return;
  let total = 0;
  row.forEach((glyph, index) => {
    const phase = (index + 0.5) / row.length;
    const shift = opening ? 0.32 * (pointer - 0.5) * (1 - progress) : 0;
    glyph.width = glyph.weight * (1 + shift * Math.sin((phase - pointer) * Math.PI * 2));
    total += glyph.width;
  });
  const inkWidth = 1000 - gap * (row.length - 1);
  let cursor = 0;
  row.forEach(glyph => {
    glyph.left = cursor;
    glyph.right = cursor + glyph.width / total * inkWidth;
    cursor = glyph.right + gap;
  });
}

function place(glyph, top, height) {
  if (!glyph.node) return;
  glyph.node.setAttribute('transform',
    'translate(' + glyph.left.toFixed(2) + ' ' + top.toFixed(2) + ') scale(' +
    (glyph.right - glyph.left).toFixed(2) + ' ' + height.toFixed(2) + ')');
}

/**
 * Fits each letter to a separate cell in the host. Its parent supplies the desired
 * height. Layout uses a normalized coordinate system so resizing needs no remeasurement.
 * Call the returned function with scroll progress and the pointer's horizontal fraction.
 */
export function drawTitle(host, rows, { mode = 'poster' } = {}) {
  const words = rows.map(row => String(row).toUpperCase().trim()).filter(Boolean);
  const opening = mode === 'opening' && words.length === 2;
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 1000');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', words.join(' '));
  svg.style.cssText = 'display:block;width:100%;height:100%;overflow:visible;pointer-events:none';
  const lines = words.map((row, i) => shapeRow(row, i, opening));
  for (const line of lines) {
    for (const glyph of line) {
      if (glyph.node) svg.append(glyph.node);
    }
  }
  host.replaceChildren(svg);

  let lastProgress = -1;
  let lastPointer = -1;
  function update(progress = 0, pointerX = 0.5) {
    const p = clamp(progress, 0, 1);
    const x = clamp(pointerX, 0, 1);
    if (p === lastProgress && x === lastPointer) return;
    lastProgress = p;
    lastPointer = x;
    const gap = opening ? 3.1 : 4;
    for (const line of lines) fitRow(line, gap, x, opening, p);

    if (!opening) {
      const rowGap = 13;
      const height = (1000 - rowGap * (lines.length - 1)) / Math.max(1, lines.length);
      lines.forEach((line, index) => {
        for (const glyph of line) place(glyph, index * (height + rowGap), height);
      });
      return;
    }

    // The seam rises or falls across the word. The lower line fits beneath every
    // upper cell it spans, so the two outlines never paint over one another.
    const [upper, lower] = lines;
    for (const glyph of upper) {
      const midpoint = (glyph.left + glyph.right) / 2000;
      const slope = 0.30 + 0.75 * Math.pow(midpoint, 2.35);
      const cursorWave = 0.25 * Math.sin((x - 0.5) * Math.PI) * Math.cos((midpoint - x) * Math.PI);
      glyph.height = 1000 * ((1 - p) * clamp(slope + cursorWave, 0.17, 0.92) + p * 0.49);
      place(glyph, 0, glyph.height);
    }
    for (const glyph of lower) {
      let bottomOfUpper = 0;
      for (const upperGlyph of upper) {
        if (upperGlyph.right > glyph.left && upperGlyph.left < glyph.right) {
          bottomOfUpper = Math.max(bottomOfUpper, upperGlyph.height);
        }
      }
      const midpoint = (glyph.left + glyph.right) / 2000;
      const restingTop = 0.37 + 0.77 * Math.pow(midpoint, 1.62);
      const cursorWave = 0.25 * Math.sin((x - 0.5) * Math.PI) * Math.cos((midpoint - x) * Math.PI);
      const rhythm = 1000 * ((1 - p) * clamp(restingTop + cursorWave, 0.2, 0.97) + p * 0.503);
      const top = Math.max(bottomOfUpper + 13, rhythm);
      place(glyph, top, 1000 - top);
    }
  }
  update();
  return update;
}
