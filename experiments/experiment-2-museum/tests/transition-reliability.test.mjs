// Exercise both live chapter-layer animation ownership and native media snapshots.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createTransitionCoordinator} from '../src/transitionCoordinator.js';
const require = createRequire(import.meta.url);
const {build} = require('esbuild');
const bundled = await build({entryPoints: [new URL('../src/useExhibition.js', import.meta.url).pathname], bundle: true, platform: 'node', format: 'cjs', write: false, external: ['react', 'react-dom']});
const flushMicrotasks = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

function deferredTransition(update) {
  let readyResolve, readyReject, updateResolve, updateReject, finishedResolve, finishedReject;
  const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
  const updateCallbackDone = new Promise((resolve, reject) => { updateResolve = resolve; updateReject = reject; });
  const finished = new Promise((resolve, reject) => { finishedResolve = resolve; finishedReject = reject; });
  let ran = false;
  return {
    ready, updateCallbackDone, finished, skipped: 0,
    skipTransition() { this.skipped++; readyReject(new Error('Transition skipped')); },
    commit() { if (ran) return; ran = true; try { update(); updateResolve(); } catch (error) { updateReject(error); finishedReject(error); } },
    finish() { readyResolve(); finishedResolve(); },
    rejectReady() { readyReject(new Error('Snapshot unavailable')); },
    rejectUpdate() { const error = new Error('Update failed'); updateReject(error); finishedReject(error); }
  };
}

function harness({desktop = true, reduced = false, layers = true} = {}) {
  const names = ['window', 'document', 'location', 'history', 'matchMedia', 'getComputedStyle', 'ResizeObserver', 'innerHeight', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame'];
  const saved = names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  const ids = ['opening', 'life', 'field', 'network', 'legacy', 'archive'];
  const slots = [], effects = [], listeners = new Map(), frames = new Map(), media = new Map();
  const listenerOptions = new Map();
  const scrolls = [], focused = [], historyCalls = [], transitions = [];
  let cursor = 0, clock = 1000, scrollY = 0, serial = 0, modal = false, mounted = true, nav;
  const nodes = ids.map((id, i) => {
    const heading = {isConnected: true, focus: options => focused.push({id, ...options})};
    return {id, isConnected: true, offsetHeight: 800,
      getBoundingClientRect: () => ({top: i * 800 - scrollY, bottom: (i + 1) * 800 - scrollY, height: 800}),
      scrollIntoView(options) { scrollY = i * 800; scrolls.push({id, ...options}); },
      querySelector: () => heading};
  });
  const doc = {getElementById: id => nodes[ids.indexOf(id)], querySelector: () => modal || null,
    documentElement: {dataset: {}, scrollHeight: ids.length * 800}, fonts: {ready: Promise.resolve()}};
  doc.startViewTransition = () => assert.fail('chapter turns must leave document controls live');
  for (const node of nodes) {
    node.dataset = {};
    const properties = new Map();
    node.style = {setProperty:(name, value)=>properties.set(name,value), removeProperty:name=>properties.delete(name), getPropertyValue:name=>properties.get(name)};
    if (layers) node.getAnimations = () => {
      if (node.dataset.chapterLayer !== 'outgoing') return [];
      let finish;
      const finished = new Promise(resolve => { finish = resolve; });
      transitions.push({finish, node});
      return [{animationName:'chapter-layer-push-out',finished}];
    };
  }
  const location = {hash: ''};
  const globals = {
    window: {addEventListener(name, callback, options) { listeners.set(name, callback); listenerOptions.set(name, options); }, removeEventListener: name => listeners.delete(name),
      dispatchEvent(event) {listeners.get(event.type)?.(event);}, get scrollY() {return scrollY;}, scrollTo({top}) {scrollY = top;}},
    document: doc, location,
    history: Object.fromEntries(['pushState', 'replaceState'].map(method => [method, (_, unused, hash) => { location.hash = hash; historyCalls.push({method, hash}); }])),
    matchMedia(query) {
      if (!media.has(query)) {
        const callbacks = new Set();
        media.set(query, {matches: query.includes('min-width') ? desktop : reduced, addEventListener: (_, callback) => callbacks.add(callback), removeEventListener: (_, callback) => callbacks.delete(callback), callbacks});
      }
      return media.get(query);
    },
    getComputedStyle: node => ({overflowY: node.overflowY || 'visible'}),
    ResizeObserver: class {observe() {} disconnect() {}}, innerHeight: 800, performance: {now: () => clock},
    requestAnimationFrame: callback => { frames.set(++serial, callback); return serial; }, cancelAnimationFrame: id => frames.delete(id)
  };
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, {configurable: true, writable: true, value});
  const changed = (old, deps) => !old || !deps || deps.some((value, i) => value !== old.deps[i]);
  const react = {
    useState(initial) { const i = cursor++; if (!slots[i]) slots[i] = {value: typeof initial === 'function' ? initial() : initial}; return [slots[i].value, value => { slots[i].value = typeof value === 'function' ? value(slots[i].value) : value; }]; },
    useRef(initial) { const i = cursor++; return slots[i] ??= {current: initial}; },
    useCallback(callback, deps) { const i = cursor++; if (changed(slots[i], deps)) slots[i] = {deps, callback}; return slots[i].callback; },
    useEffect(callback, deps) { const i = cursor++; if (changed(slots[i], deps)) effects.push(() => { slots[i]?.cleanup?.(); slots[i] = {deps, cleanup: callback()}; }); }
  };
  const module = {exports: {}};
  new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(name => name === 'react' ? react : {flushSync: callback => callback()}, module, module.exports);
  const render = () => { cursor = 0; nav = module.exports.default(ids); effects.splice(0).forEach(effect => effect()); return nav; };
  const unmount = () => { if (!mounted) return; mounted = false; slots.forEach(slot => slot?.cleanup?.()); };
  render();
  return {get nav() { return nav; }, render, nodes, doc, frames, scrolls, focused, historyCalls, transitions, listenerOptions,
    advance: amount => { clock += amount; },
    flushFrames() { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback(clock)); },
    setModal: value => { modal = value; },
    restoreHash(hash) { location.hash = hash; listeners.get('popstate')?.(); listeners.get('hashchange')?.(); },
    moveViewport(top, event) { scrollY = top; listeners.get(event)?.(); },
    setMedia(type, value) { const item = [...media].find(([query]) => query.includes(type))[1]; item.matches = value; item.callbacks.forEach(callback => callback()); render(); },
    wheel(overrides = {}) { const event = {deltaX: 0, deltaY: 100, deltaMode: 0, ctrlKey: false, metaKey: false, target: {closest: () => null}, prevented: false, preventDefault() { this.prevented = true; }, ...overrides}; listeners.get('wheel')?.(event); return event; },
    key(key) { listeners.get('keydown')?.({key, repeat: false, target: {closest: () => null}, preventDefault() {}}); },
    unmount,
    dispose() { unmount(); for (const [name, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else delete globalThis[name]; } }
  };
}
async function withHarness(options, run) {
  const h = harness(options);
  try { await run(h); await flushMicrotasks(); } finally { h.dispose(); }
}

test('a replacement turn preserves committed history and focuses only the latest chapter', async () => {
  await withHarness({}, async h => {
    const a = h.nav.go(3, {historyMode: 'push', focus: true});
    const b = h.nav.go(1, {historyMode: 'push', focus: true});
    assert.equal(h.transitions[0].node.dataset.chapterLayer, undefined);
    assert.equal(h.doc.documentElement.dataset.navDirection, 'back', 'direction is relative to the immediately committed chapter');
    assert.equal(await a, false); assert.equal(await b, true);
    h.flushFrames();
    assert.deepEqual(h.scrolls.map(item => item.id), ['network','life']);
    assert.deepEqual(h.historyCalls, [{method: 'pushState', hash: '#network'}, {method: 'pushState', hash: '#life'}]);
    assert.deepEqual(h.focused, [{id: 'life', preventScroll: true}]);
    h.transitions[0].finish(); await flushMicrotasks();
    assert.equal(h.doc.documentElement.dataset.transitionKind, 'chapter', 'old cleanup cannot remove the current owner metadata');
    h.transitions[1].finish(); await flushMicrotasks();
    assert.deepEqual(h.doc.documentElement.dataset, {});
  });
});

test('a newer navigation cancels heading focus already queued by a completed commit', async () => {
  await withHarness({}, async h => {
    const first = h.nav.go(1, {focus: true});
    assert.equal(await first, true); assert.equal(h.frames.size, 1);
    const next = h.nav.go(2, {focus: true});
    h.flushFrames(); assert.deepEqual(h.focused, []);
    assert.equal(await next, true);
    h.flushFrames(); assert.deepEqual(h.focused.map(item => item.id), ['field']);
    h.transitions.forEach(transition => transition.finish());
  });
});

test('outgoing FLIP preserves the previously visible part and both layers must settle', async () => {
  await withHarness({}, async h => {
    const [outgoing,incoming] = h.nodes;
    let finishIncoming;
    incoming.getAnimations = () => [
      {animationName:'chapter-layer-push-in',finished:new Promise(resolve=>{finishIncoming=resolve})},
      {animationName:'unrelated-ambient-motion',finished:new Promise(()=>{})}
    ];
    h.moveViewport(140, 'scroll'); h.flushFrames();
    await h.nav.go(1);
    assert.equal(outgoing.style.getPropertyValue('--chapter-anchor-y'),'660px');
    assert.equal(outgoing.dataset.chapterLayer,'outgoing');
    assert.equal(incoming.dataset.chapterLayer,'incoming');
    h.transitions[0].finish(); await flushMicrotasks();
    assert.equal(incoming.dataset.chapterLayer,'incoming');
    finishIncoming(); await flushMicrotasks();
    assert.equal(outgoing.style.getPropertyValue('--chapter-anchor-y'),undefined);
    assert.deepEqual(outgoing.dataset,{}); assert.deepEqual(incoming.dataset,{});
    assert.deepEqual(h.doc.documentElement.dataset,{});
  });
});

test('native scrolling during a live turn reconciles the settled position and hash', async () => {
  await withHarness({}, async h => {
    await h.nav.go(1);
    h.advance(500); h.moveViewport(4000, 'scroll'); h.flushFrames();
    assert.equal(location.hash,'#life');
    h.transitions[0].finish(); await flushMicrotasks(); h.flushFrames();
    assert.equal(location.hash,'#archive');
    assert.equal(h.render().active,5);
  });
});

test('native media snapshots handle both ready and update rejection', async () => {
  const jobs = [];
  const doc = {documentElement:{dataset:{}},startViewTransition(update) { const job=deferredTransition(update); jobs.push(job); return job; }};
  const coordinator = createTransitionCoordinator(() => doc);
  const updates = [];
  const first = coordinator.runTransition({kind:'media',update:()=>updates.push('image')});
  jobs[0].rejectReady(); jobs[0].commit(); jobs[0].finish();
  assert.equal(await first.finished,true);
  const second = coordinator.runTransition({kind:'artifact',update:()=>updates.push('artifact')});
  jobs[1].rejectUpdate(); assert.equal(await second.finished,false);
  assert.deepEqual(updates,['image']);
  assert.deepEqual(doc.documentElement.dataset,{});
});

test('explicit cancellation settles pending callers and cannot later scroll or focus', async () => {
  await withHarness({}, async h => {
    const result = h.nav.go(1, {focus: true});
    h.nav.cancelPending(); assert.equal(await result, false);
    h.transitions[0].finish();
    await flushMicrotasks(); h.flushFrames();
    assert.deepEqual(h.scrolls.map(item => item.id), ['life']); assert.deepEqual(h.focused, []);
    assert.equal(await h.nav.go(2), true, 'another directory choice can start immediately');
    h.transitions[1].finish();
  });
});

for (const change of ['free', 'mobile', 'reduced', 'unmount']) {
  test(`${change} releases live chapter layers without restoring the previous chapter`, async () => {
    await withHarness({}, async h => {
      const result = h.nav.go(1, {focus: true});
      if (change === 'free') { h.nav.setGuided(false); h.render(); }
      if (change === 'mobile') h.setMedia('min-width', false);
      if (change === 'reduced') h.setMedia('prefers-reduced-motion', true);
      if (change === 'unmount') h.unmount();
      assert.equal(await result, false);
      h.transitions[0].finish();
      await flushMicrotasks(); h.flushFrames();
      assert.deepEqual(h.scrolls.map(item => item.id), ['life']); assert.deepEqual(h.focused, []);
      assert.deepEqual(h.doc.documentElement.dataset, {});
    });
  });
}

test('pixel, line and page wheel input preserves native scrolling without programmatic displacement', async () => {
  await withHarness({}, async h => {
    assert.equal(h.listenerOptions.get('wheel')?.passive, true);
    for (const [deltaMode, deltaY] of [[0,1],[0,12],[0,240],[0,1200],[0,-3],[1,1],[2,-1]]) {
      const event = h.wheel({deltaMode, deltaY});
      assert.equal(event.prevented, false);
      assert.equal(window.scrollY, 0, 'only the browser default may move the viewport');
    }
    assert.deepEqual(h.transitions, []); assert.deepEqual(h.scrolls, []);
    assert.deepEqual(h.historyCalls, []); assert.deepEqual(h.focused, []);
  });
});

test('native reading across a tall chapter and back follows the viewport in one continuous gesture', async () => {
  await withHarness({}, async h => {
    const tops = [0,800,2400,3200,4000,4800];
    h.doc.documentElement.scrollHeight = 5600;
    h.nodes.forEach((node, i) => {
      node.offsetHeight = (tops[i + 1] ?? 5600) - tops[i];
      node.getBoundingClientRect = () => ({top: tops[i] - window.scrollY, height: node.offsetHeight});
    });
    for (const [top, id] of [[10,'opening'],[800,'life'],[1500,'life'],[1612,'life'],[2412,'field'],[1500,'life'],[10,'opening']]) {
      const event = h.wheel({deltaY:top - window.scrollY});
      assert.equal(event.prevented, false);
      h.moveViewport(top, 'scroll'); h.flushFrames(); h.advance(16);
      assert.equal(h.nodes[h.render().active].id, id);
      assert.equal(window.scrollY, top);
    }
    assert.deepEqual(h.historyCalls, ['#life','#field','#life','#opening'].map(hash => ({method:'replaceState', hash})));
    assert.deepEqual(h.scrolls, []); assert.deepEqual(h.focused, []); assert.deepEqual(h.transitions, []);
  });
});

test('scroll reuses chapter boundaries and remeasures after the layout changes', async () => {
  await withHarness({}, async h => {
    let reads = 0;
    const tops = [0,800,1600,2400,3200,4000];
    h.nodes.forEach((node, i) => {
      node.getBoundingClientRect = () => { reads++; return {top: tops[i] - window.scrollY}; };
    });
    for (const y of [50,100,200,300,400,800,1650]) {
      h.moveViewport(y, 'scroll');
      h.flushFrames();
    }
    assert.equal(reads, h.nodes.length);
    assert.equal(h.nodes[h.render().active].id, 'field');
    tops[2] += 600; // The previous chapter now contains an expanded entry.
    h.moveViewport(1650, 'resize');
    h.flushFrames();
    assert.equal(h.nodes[h.render().active].id, 'life');
    assert.equal(reads, h.nodes.length * 2);
  });
});

test('reading input interrupts a directory animation before the browser scrolls, without stealing focus', async () => {
  await withHarness({}, async h => {
    await h.nav.go(1, {focus:true, historyMode:'push'});
    const first = h.transitions[0];
    for (const overrides of [{ctrlKey:true}, {metaKey:true}, {deltaX:120,deltaY:0}, {defaultPrevented:true}]) {
      const event = h.wheel(overrides);
      assert.equal(event.prevented, false);
      assert.equal(first.node.dataset.chapterLayer, 'outgoing');
    }
    assert.equal(h.wheel({deltaY:1}).prevented, false);
    assert.equal(first.node.dataset.chapterLayer, undefined);
    assert.deepEqual(h.doc.documentElement.dataset, {});
    h.moveViewport(2000, 'scroll'); h.flushFrames();
    assert.equal(location.hash, '#field');
    first.finish(); await flushMicrotasks(); h.flushFrames();
    assert.equal(window.scrollY, 2000);
    assert.equal(h.render().active, 2);
    assert.deepEqual(h.scrolls.map(item=>item.id), ['life']);
    assert.deepEqual(h.focused, []);
  });
});

test('wheel input inside a scrollable index stays under browser control', async () => {
  await withHarness({}, async h => {
    const panel = {overflowY:'auto',clientHeight:240,scrollHeight:320,scrollTop:0,closest:()=>null,
      scrollBy() { assert.fail('the browser owns nested scrolling'); }};
    for (const scrollTop of [0,37,80]) {
      panel.scrollTop = scrollTop;
      assert.equal(h.wheel({target:panel,deltaY:20}).prevented, false);
      assert.equal(panel.scrollTop, scrollTop);
    }
    assert.deepEqual(h.scrolls, []); assert.deepEqual(h.transitions, []);
  });
});

test('Escape does not interrupt chapter navigation or switch reading modes', async () => {
  await withHarness({}, async h => {
    const result = h.nav.go(1);
    h.key('Escape');
    h.transitions[0].finish();
    assert.equal(await result, true);
    assert.equal(h.render().guided, true);
  });
});

test('native End and Home update the chapter URL without adding history entries', async () => {
  await withHarness({}, async h => {
    h.moveViewport(4000, 'scroll'); h.flushFrames();
    assert.equal(h.render().active, 5);
    h.moveViewport(0, 'scroll'); h.flushFrames();
    assert.equal(h.render().active, 0);
    assert.deepEqual(h.historyCalls, [{method:'replaceState', hash:'#archive'}, {method:'replaceState', hash:'#opening'}]);
  });
});

test('subpixel layout shifts preserve the current chapter and its full archive link', async () => {
  await withHarness({}, async h => {
    const hash = '#archive?view=works&q=1917';
    h.restoreHash(hash); h.flushFrames();
    assert.equal(h.render().active, 5);
    h.advance(250);
    h.moveViewport(3996.67, 'resize'); h.flushFrames();
    assert.equal(h.render().active, 5);
    assert.equal(location.hash, hash);
    assert.deepEqual(h.historyCalls, []);
  });
});

test('modal opened before the focus frame retains focus and reduced/fallback navigation remains usable', async () => {
  await withHarness({}, async h => {
    const result = h.nav.go(1, {focus: true}); await result;
    h.setModal(true); h.flushFrames(); assert.deepEqual(h.focused, []); h.transitions[0].finish();
  });
  for (const options of [{reduced: true}, {layers: false}]) {
    await withHarness(options, async h => {
      assert.equal(await h.nav.go(1, {focus: true}), true);
      h.flushFrames(); assert.deepEqual(h.focused.map(item => item.id), ['life']);
      assert.equal(h.transitions.length, 0); assert.equal(h.scrolls[0].behavior, 'instant');
    });
  }
});

test('shared coordinator invalidates foreign work and owns metadata without touching a newer owner', async () => {
  const jobs = [], doc = {documentElement: {dataset: {}}, startViewTransition(update) { const job = deferredTransition(update); jobs.push(job); return job; }};
  const coordinator = createTransitionCoordinator(() => doc);
  const updates = []; let cancelled = 0;
  const media = coordinator.runTransition({kind: 'media', update: () => updates.push('media'), onCancel: () => cancelled++});
  const artifact = coordinator.runTransition({kind: 'artifact', update: () => updates.push('artifact')});
  assert.equal(cancelled, 1); assert.equal(await media.committed, false);
  jobs[0].commit(); jobs[0].finish(); jobs[1].commit();
  assert.equal(await artifact.committed, true); assert.deepEqual(updates, ['artifact']);
  await flushMicrotasks(); assert.deepEqual(doc.documentElement.dataset, {transitionKind: 'artifact'});
  jobs[1].finish(); await artifact.finished;
  assert.equal(artifact.isCurrent(), true);
  coordinator.cancelPendingTransition(); assert.equal(artifact.isCurrent(), false, 'global interruption also invalidates post-finish focus');
});

test('synchronous native failure falls back once and no-animation update exceptions resolve safely', async () => {
  const doc = {documentElement: {dataset: {}}, startViewTransition() { throw new Error('Unsupported'); }};
  const coordinator = createTransitionCoordinator(() => doc);
  let updates = 0;
  const fallback = coordinator.runTransition({kind: 'media', update: () => updates++});
  assert.equal(await fallback.committed, true); assert.equal(await fallback.finished, true); assert.equal(updates, 1);
  const failed = coordinator.runTransition({kind: 'artifact', animate: false, update() { throw new Error('Commit failed'); }});
  assert.equal(await failed.committed, false); assert.equal(await failed.finished, false);
  assert.deepEqual(doc.documentElement.dataset, {});
});

test('Back/Forward restoration immediately supersedes a pending visual navigation', async () => {
  await withHarness({}, async h => {
    const pending = h.nav.go(3, {historyMode: 'push', focus: true});
    h.restoreHash('#field');
    assert.equal(await pending, false);
    h.transitions[0].finish();
    await flushMicrotasks(); h.flushFrames();
    assert.deepEqual(h.scrolls.map(item=>item.id), ['network','field']);
    assert.deepEqual(h.historyCalls, [{method:'pushState',hash:'#network'}], 'restoration does not write another history entry');
    assert.deepEqual(h.focused, [], 'restoration does not steal focus');
  });
});

test('mode cancellation after commit stops remaining decoration/focus without rolling back content', async () => {
  await withHarness({}, async h => {
    const result = h.nav.go(1, {focus: true});
    assert.equal(await result, true);
    h.nav.setGuided(false); h.render();
    h.transitions[0].finish(); await flushMicrotasks(); h.flushFrames();
    assert.equal(h.transitions[0].node.dataset.chapterLayer, undefined);
    assert.deepEqual(h.scrolls.map(item => item.id), ['life']);
    assert.deepEqual(h.focused, []);
    assert.equal(h.wheel().prevented, false, 'switching to free reading preserves native wheel scrolling');
    assert.deepEqual(h.doc.documentElement.dataset, {});
  });
  await withHarness({desktop: false}, async h => {
    assert.equal(h.wheel().prevented, false);
    assert.equal(h.transitions.length, 0);
    assert.deepEqual(h.scrolls, []);
  });
});

function modalFixture() {
  const callbacks = new Set();
  return {addEventListener: (_, callback) => callbacks.add(callback), removeEventListener: (_, callback) => callbacks.delete(callback),
    close() { [...callbacks].forEach(callback => callback()); }, get listeners() { return callbacks.size; }};
}

test('chapter-menu closure after commit still delivers requested heading focus', async () => {
  await withHarness({}, async h => {
    const menu = modalFixture(); h.setModal(menu);
    const result = h.nav.go(1, {focus: true});
    assert.equal(await result, true);
    assert.equal(h.frames.size, 0); assert.equal(menu.listeners, 1);
    h.setModal(false); menu.close(); h.flushFrames();
    assert.deepEqual(h.focused, [{id: 'life', preventScroll: true}]);
    assert.equal(menu.listeners, 0); h.transitions[0].finish();
  });
});

test('a new or reopened modal never loses focus to a closing menu navigation', async () => {
  for (const reopened of [false, true]) {
    await withHarness({}, async h => {
      const menu = modalFixture(); h.setModal(menu);
      const result = h.nav.go(1, {focus: true}); await result;
      h.setModal(reopened ? menu : modalFixture()); menu.close(); h.flushFrames();
      assert.deepEqual(h.focused, []); assert.equal(menu.listeners, 0);
      h.transitions[0].finish();
    });
  }
});

test('newer navigation removes a pending menu-close focus listener', async () => {
  await withHarness({}, async h => {
    const menu = modalFixture(); h.setModal(menu);
    const first = h.nav.go(1, {focus: true}); await first;
    assert.equal(menu.listeners, 1);
    h.setModal(false);
    const next = h.nav.go(2, {focus: true});
    assert.equal(menu.listeners, 0); menu.close();
    await next; h.flushFrames();
    assert.deepEqual(h.focused.map(item => item.id), ['field']);
    h.transitions.forEach(transition => transition.finish());
  });
});
