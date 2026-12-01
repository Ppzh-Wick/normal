// The two words on the reference poster share one vertical space.
// Each glyph grows towards the seam from its own fixed outer edge.
export const nameWidths = [.93, 1.14, .93];
export const nameFont = '900 100px "PingFang SC", "Heiti SC", "Microsoft YaHei", sans-serif';
export const nameStroke = 2.5;
export const dateWidths = [.64, 1, .96, 1.03, .76, .64, .98, 1.05, .94];
export const latinWidths = [.83, .43, .35, 1.1, .96, .87, 1.21, .98, 1.05, .86, 1.22];

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const palette = ['#ffa441', '#ff6359', 'var(--ex-purple)', '#4596ff'];

// The reference animates a stagger clock for 1.4s with quadratic ease-out.
// This inverse gives the instant at which each letter receives its new height.
function letterDelay(index, count, stagger) {
  const progress = index * stagger / (count * stagger + 1);
  return 1400 * (1 - Math.sqrt(1 - progress));
}

export function mountCoverMotion(section, {reading}) {
  const stage = section.querySelector('.li-intro-cover');
  const rows = [...section.querySelectorAll('.li-intro-line')].map(line =>
    [...line.children].map(element => ({
      element, current: 0, target: 0, next: 0, start: Infinity, x: 0, left: 0, right: 0,
    }))
  );
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let entry = null, mode = 'initial', near = false, frame = 0, timer = 0, lastTime = 0;
  let step = -1, held = false, lastPalette = 0, progress = 0, width = 0, height = 0;
  let heightFactor = .5, factorFrom = .5, factorTo = .5, factorStart = 0;
  let proportions = [0, 0];
  const reduced = () => reading || motion.matches;
  const region = section.querySelector('.li-intro-ink');

  const mask = region.querySelector('mask');
  const print = region.querySelector('image');
  const sweeps = mask ? Array.from(mask.children, path => ({path, length:path.getTotalLength() + 200})) : [];
  const posterDelay = mask ? 440 : 0;
  function startSketch() {
    if (!mask) return;
    for (const {path, length} of sweeps) {
      path.style.strokeDasharray = length + ' ' + length;
      path.style.strokeDashoffset = length;
    }
    print.setAttribute('mask', 'url(#' + mask.id + ')');
  }
  function drawSketch(elapsed) {
    if (!print?.hasAttribute('mask')) return;
    if (elapsed >= 1400) {print.removeAttribute('mask'); return;}
    sweeps.forEach(({path, length}, i) => {
      const t = clamp((elapsed - i * 86) / 1050, 0, 1);
      path.style.strokeDashoffset = length * (1 - t * t * (3 - 2 * t));
    });
  }
  function fit() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    for (const row of rows) {
      for (const glyph of row) {
        const box = glyph.element.getBoundingClientRect();
        glyph.left = box.left;
        glyph.right = box.right;
        glyph.x = (glyph.left + glyph.right) / 2;
      }
    }
  }
  function targetRows(upper, lower, now, stagger = .4) {
    const total = upper + lower;
    const values = [upper / total, lower / total];
    rows.forEach((row, i) => {
      const value = values[i];
      const delay = proportions[i] > value ? 0 : 150;
      row.forEach((glyph, j) => {
        glyph.next = value;
        glyph.start = now + delay + letterDelay(j, row.length, stagger);
      });
    });
    proportions = values;
  }
  function settle(upper, lower) {
    proportions = [upper, lower];
    rows.forEach((row, i) => row.forEach(glyph => {
      glyph.current = glyph.target = glyph.next = proportions[i];
      glyph.start = Infinity;
    }));
  }
  function changeFactor(value, now) {
    if (value === factorTo) return;
    factorFrom = heightFactor;
    factorTo = value;
    factorStart = now;
  }
  function draw(rise = 0) {
    const edge = width <= 768 ? 12 : 20;
    const gap = 10;
    const area = Math.max(0, height - edge * 2 - gap) * heightFactor;
    stage.style.setProperty('--title-top', (height - edge - gap - area + rise) + 'px');
    stage.style.setProperty('--title-height', area + 'px');
    for (const glyph of rows[0]) glyph.element.style.transform = 'scaleY(' + glyph.current.toFixed(5) + ')';
    for (const glyph of rows[1]) {
      // A three-character name and a nine-character lifespan have different
      // boundaries. Keep a clear seam even at the most uneven pointer angles.
      let available = 1;
      for (const upper of rows[0]) {
        if (upper.left < glyph.right && glyph.left < upper.right) {
          available = Math.min(available, 1 - upper.current);
        }
      }
      glyph.element.style.transform = 'scaleY(' + Math.min(available, glyph.current).toFixed(5) + ')';
    }
  }
  function schedule() {
    if (near && !reduced() && !document.hidden && !frame) {
      const now = performance.now();
      if (now - lastTime > 100) lastTime = now;
      frame = requestAnimationFrame(tick);
    }
  }
  function clearIdle() {clearTimeout(timer);timer = 0;}
  function idleAfter(ms) {
    clearIdle();
    if (mode !== 'idle' || !near || reduced() || document.hidden) return;
    timer = window.setTimeout(() => {
      if (mode !== 'idle' || !near || reduced() || document.hidden) return;
      const randomHeight = value => clamp(value + Math.random() * 2 - 1, .15, 1);
      targetRows(randomHeight(proportions[1]), randomHeight(proportions[0]), performance.now());
      schedule();
      idleAfter(6000);
    }, ms);
  }
  function tick(now) {
    frame = 0;
    if (!near || reduced() || document.hidden) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .1) : 1 / 60;
    lastTime = now;
    let moving = false, rise = 0;
    if (mode === 'enter') {
      const elapsed = now - entry;
      drawSketch(elapsed);
      const titleTime = Math.max(0, elapsed - posterDelay);
      const phase = Math.min(2, Math.floor(titleTime / 1200));
      if (phase !== step) {
        const upper = [1, .2, .6][phase];
        targetRows(upper, 1 - upper, entry + posterDelay + phase * 1200);
        step = phase;
      }
      rise = .5 * height * (1 - clamp(titleTime / 1600, 0, 1)) ** 4;
      if (titleTime >= 3600) {mode = 'idle'; idleAfter(1000);}
      else moving = true;
    }
    if (mode === 'scroll') {
      heightFactor = .5 + progress * (.5 - width * .03 / height);
      factorTo = heightFactor;
    } else if (heightFactor !== factorTo) {
      const p = clamp((now - factorStart) / 1200, 0, 1);
      heightFactor = p === 1 ? factorTo : factorFrom + (factorTo - factorFrom) * (1 - 2 ** (-10 * p));
      moving ||= p < 1;
    }
    const speed = mode === 'idle' || mode === 'scroll' ? 2 : 3;
    const damping = 1 - Math.exp(-dt * speed);
    for (const row of rows) {
      for (const glyph of row) {
        if (now >= glyph.start) {glyph.target = glyph.next; glyph.start = Infinity;}
        if (Math.abs(glyph.current - glyph.target) < .00035) glyph.current = glyph.target;
        else {glyph.current += (glyph.target - glyph.current) * damping; moving = true;}
        moving ||= Number.isFinite(glyph.start);
      }
    }
    draw(rise);
    if (moving) schedule();
  }
  function reset() {
    clearIdle();
    held = false;
    stage.style.removeProperty('--cover-color');
    region.style.removeProperty('--cover-travel');
    if (reduced()) {
      print?.removeAttribute('mask');
      mode = 'static'; heightFactor = .5; settle(.6, .4); draw(); return;
    }
    entry = performance.now(); lastTime = entry; step = -1; mode = 'enter';
    heightFactor = factorFrom = factorTo = .5;
    startSketch();
    settle(0, 0); draw(.5 * height);
    schedule();
  }
  function onScroll() {
    if (!near || reduced()) return;
    const distance = Math.max(0, -section.getBoundingClientRect().top);
    progress = clamp(distance / Math.max(1, section.offsetHeight - height), 0, 1);
    region.style.setProperty('--cover-travel', progress);
    if (distance >= .1 * height && mode !== 'scroll') {
      print?.removeAttribute('mask');
      clearIdle(); held = false; mode = 'scroll'; entry = null;
      stage.style.removeProperty('--cover-color');
      targetRows(.8, .2, performance.now(), 0);
    } else if (distance < .1 * height && mode === 'scroll') {
      mode = 'idle'; changeFactor(.5, performance.now()); idleAfter(1000);
    }
    schedule();
  }
  function pointerMove(event) {
    if (mode !== 'idle' || reduced() || held || event.pointerType === 'touch') return;
    const y = height - 20 - 10 - heightFactor * (height - 50);
    const span = Math.max(1, width - 40);
    rows.forEach((row, rowIndex) => row.forEach(glyph => {
      const distance = clamp(Math.hypot(glyph.x - event.clientX, y - event.clientY) / span, 0, 1);
      glyph.start = Infinity;
      glyph.target = .92 * (rowIndex === 0 ? distance : 1 - distance);
    }));
    schedule();
  }
  function pointerDown(event) {
    if (mode !== 'idle' || reduced() || event.button !== 0 || event.pointerType === 'touch') return;
    held = true; mode = 'hold'; clearIdle();
    lastPalette = 1 + lastPalette % (palette.length - 1);
    stage.style.setProperty('--cover-color', palette[lastPalette]);
    changeFactor(1, performance.now());
    targetRows(.7, .2, performance.now(), 0); schedule();
  }
  function pointerUp() {
    if (!held) return;
    held = false; mode = 'idle';
    stage.style.removeProperty('--cover-color');
    changeFactor(.5, performance.now()); idleAfter(1000); schedule();
  }
  function preference() {
    if (reduced()) {clearIdle(); cancelAnimationFrame(frame); frame = 0; reset();}
    else if (near) {reset(); onScroll();}
  }
  function onVisibility() {
    clearIdle();
    if (document.hidden) {cancelAnimationFrame(frame); frame = 0; pointerUp();}
    else if (near) {lastTime = 0; idleAfter(1000); schedule();}
  }
  const size = new ResizeObserver(() => {
    fit();
    if (reduced()) {settle(.6,.4); draw();}
    else if (near) onScroll();
  });
  const seen = new IntersectionObserver(([item]) => {
    near = item.isIntersecting;
    if (near) {
      if (mode === 'initial') reset();
      else if (mode === 'idle') idleAfter(1000);
      onScroll(); schedule();
    } else {
      clearIdle(); cancelAnimationFrame(frame); frame = 0;
      pointerUp();
    }
  });
  fit();
  if (reduced()) reset();
  else if (section.getBoundingClientRect().top >= 0 && section.getBoundingClientRect().top < height) reset();
  size.observe(stage); seen.observe(section);
  section.addEventListener('li-replay-opening',reset);
  section.addEventListener('pointermove',pointerMove,{passive:true});
  section.addEventListener('pointerdown',pointerDown,{passive:true});
  window.addEventListener('pointerup',pointerUp);
  window.addEventListener('pointercancel',pointerUp);
  window.addEventListener('blur',pointerUp);
  window.addEventListener('scroll',onScroll,{passive:true});
  document.addEventListener('visibilitychange',onVisibility);
  motion.addEventListener('change',preference);
  return () => {
    clearIdle(); cancelAnimationFrame(frame); size.disconnect(); seen.disconnect();
    section.removeEventListener('li-replay-opening',reset);
    section.removeEventListener('pointermove',pointerMove); section.removeEventListener('pointerdown',pointerDown);
    window.removeEventListener('pointerup',pointerUp); window.removeEventListener('pointercancel',pointerUp);
    window.removeEventListener('blur',pointerUp); window.removeEventListener('scroll',onScroll);
    document.removeEventListener('visibilitychange',onVisibility); motion.removeEventListener('change',preference);
  };
}
