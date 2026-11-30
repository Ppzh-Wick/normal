import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installPagedReading, pageStops} from '../src/pagedReading.js';

test('unmarked overflow keeps overlapping views and the last page reachable', () => {
  assert.deepEqual(pageStops([0, 900, 2962, 3862], 4762, 900, 56),
    [0, 900, 1587, 2275, 2962, 3862]);
  assert.deepEqual(pageStops([0, 900], 2640, 900, 56), [0, 900, 1320, 1740]);
  assert.deepEqual(pageStops([0, 400], 800, 900, 56), [0]);
});

test('physical sheets remain the only stops when they fit and an oversized sheet repeats a whole crossing block', () => {
  // A closing border can move a measured edge by a fractional pixel.
  const sheets = [0, 900, 900, 1800.3, 2700, 3600];
  assert.deepEqual(pageStops(sheets, 4500, 900, 56),
    [0, 900, 1800, 2700, 3600]);
  const portrait = {top: 620, bottom: 1010};
  const article = {top: 1250, bottom: 1540};
  const stops = pageStops([0, 2000], 2900, 900, 56, () => [portrait, article]);
  for (const block of [portrait, article]) {
    assert.ok(stops.some(y => block.top >= y + 56 && block.bottom <= y + 900),
      'both edges of the block must be visible together');
  }
  assert.equal(stops.at(-1), 2000);
});

function reader(t, reduced = false) {
  const listeners = new Map(), calls = [];
  const frames = new Map();
  let clock = 0, sequence = 0;
  const body = {closest: () => null};
  const tops = [0, 900, 2962, 3862];
  const win = {
    scrollY: 0,
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: type => listeners.delete(type),
    scrollTo(options) { calls.push(options); this.scrollY = options.top; }
  };
  const doc = {
    body, documentElement: {scrollHeight: 4762},
    querySelector: selector => selector === '.masthead' ? {offsetHeight: 56} : null,
    getElementById: id => ({getBoundingClientRect: () => ({top: tops[id] - win.scrollY})})
  };
  for (const [key, value] of Object.entries({window: win, document: doc, innerHeight: 900,
    performance:{now:()=>clock},
    requestAnimationFrame:fn => {frames.set(++sequence, fn);return sequence;},
    cancelAnimationFrame:id => frames.delete(id),
    getComputedStyle: el => ({overflowY: el.overflowY})})) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {value, configurable: true});
    t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
  }
  const controller = installPagedReading({ids: tops.map((_, i) => i), reduced, cancelNavigation() {}});
  const send = (timeStamp, deltaY, options) => {
    let prevented = false;
    listeners.get('wheel')({timeStamp, deltaY, deltaX: 0, deltaMode: 0, target: body,
      preventDefault() { prevented = true; }, ...options});
    return prevented;
  };
  const move = y => { win.scrollY = y; listeners.get('scroll')(); };
  const tick = ms => {
    clock += ms;
    const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn(clock));
  };
  return {send, move, tick, calls, win, doc, listeners, controller, tops};
}

test('one small swipe and its decaying tail turn once; a fresh swipe or reversal takes over immediately', t => {
  const r = reader(t);
  for (const [i, dy] of [2, 12, 35, 29, 10, 4, 1, -.5, 1].entries()) {
    assert.equal(r.send(i * 16, dy), true);
  }
  r.tick(120); assert.ok(r.win.scrollY > 0 && r.win.scrollY < 900);
  r.send(150, 18); // New flick before the prior scroll has settled.
  r.tick(510); assert.equal(r.win.scrollY, 1587);
  r.send(166, -10); r.tick(510); assert.equal(r.win.scrollY, 900);
  r.send(200, 10);
  for (let i = 1; i <= 100; i++) { r.tick(16); r.send(200 + i * 16, 10); }
  assert.equal(r.win.scrollY, 1587, 'continuous input outlasts the animation and still turns once');
});

test('mouse detents advance one page per step, including backwards under reduced motion', t => {
  const r = reader(t, true);
  r.send(10, 120); r.send(70, 120); r.send(120, -120);
  r.send(136, 3, {deltaMode:1}); r.send(152, 3, {deltaMode:1});
  assert.deepEqual(r.calls.map(call => call.top), [900,1587,900,1587,2275]);
  assert.ok(r.calls.every(call => call.behavior === 'instant'));
});

test('one delayed event in a trackpad flick does not make a second page; a new nudge or reversal still works', t => {
  const r = reader(t, true);
  const flick = [26, 38, 51, 65, 58, 50, 44, 38, 33, 29, 25, 22, 19, 16, 14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  for (let delayed = 1; delayed < flick.length; delayed++) {
    r.controller.cancelTurn();
    r.move(0);
    r.calls.length = 0;
    let time = 0;
    flick.forEach((delta, i) => {
      time += i === delayed ? 185 : 16;
      r.send(time, delta);
    });
    assert.deepEqual(r.calls.map(call => call.top), [900], 'delay at sample ' + delayed);
    r.send(time + 40, 3);
    r.send(time + 56, -4);
    assert.deepEqual(r.calls.map(call => call.top), [900, 1587, 900]);
  }
  r.controller.cancelTurn();
  r.move(0);
  r.calls.length = 0;
  r.send(0, 4);
  r.send(165, 4);
  assert.deepEqual(r.calls.map(call => call.top), [900, 1587], 'separate light taps');
});

test('nested lists keep the gesture at their edges; horizontal input, forms and zoom stay native', t => {
  const r = reader(t, true);
  const panel = {parentElement:r.doc.body, scrollHeight:850, clientHeight:240, scrollTop:560,
    overflowY:'auto', closest:()=>null};
  assert.equal(r.send(0, 50, {target:panel}), false);
  panel.scrollTop = 610;
  assert.equal(r.send(16, 22, {target:panel}), true);
  assert.equal(r.send(32, 12), true);
  assert.deepEqual(r.calls, []);
  assert.equal(r.send(300, 12, {target:panel}), true);
  assert.equal(r.calls.length, 1);
  for (const options of [{shiftKey:true},{ctrlKey:true},{deltaX:40},{target:{closest:()=>({})}}]) {
    assert.equal(r.send(600, 7, options), false);
  }
});

test('manual position jumps supersede smooth destinations and changing the mode ends a turn in place', t => {
  const r = reader(t);
  r.send(1, 100);
  r.tick(60);
  r.move(2000); // Native jump past the previous destination at 900.
  r.send(250, 100);
  r.tick(510); assert.equal(r.win.scrollY, 2275);
  r.send(500, 100); r.tick(60);
  const atCancellation = r.win.scrollY;
  assert.ok(atCancellation > 2275 && atCancellation < 2962);
  r.controller.destroy();
  r.tick(600); assert.equal(r.win.scrollY, atCancellation);
  assert.equal(r.listeners.size, 0);
});

test('the continuous reading button can capture an unfinished turn before changing the layout', t => {
  const r = reader(t);
  const target = {closest: selector => selector === '[data-reading-mode-control]' ? target : null};
  for (const activation of [{type:'pointerdown'}, {type:'keydown', key:'Enter'}, {type:'keydown', key:' '}]) {
    r.send(10, 64);
    r.tick(60);
    r.listeners.get(activation.type)({...activation, target});
    assert.equal(r.controller.isTurning(), true);
    const offset = r.win.scrollY;
    r.controller.cancelTurn();
    r.tick(500);
    assert.equal(r.controller.isTurning(), false);
    assert.equal(r.win.scrollY, offset);
  }
  r.send(500, 64);
  r.listeners.get('pointerdown')({type:'pointerdown', target:r.doc.body});
  assert.equal(r.controller.isTurning(), false);
});
