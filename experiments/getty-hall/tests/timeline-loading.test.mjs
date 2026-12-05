import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const bridge = readFileSync(new URL('../public/chengsan/life-timeline/exhibition-bridge.js', import.meta.url), 'utf8');

// Drive the embedded page through the same visibility events and host messages
// as the browser. A pending browser timer can run late after a tab is restored.
function embeddedTimeline() {
  let time = 0, pending, sceneReady = false;
  const redirects = [], messages = [], renderEvents = [];
  const location = {pathname:'/life-timeline/index.html', hash:'', origin:'https://example.test',
    replace:url => redirects.push(url)};
  const parent = {postMessage:message => messages.push(message.type)};
  const area = {style:{}, scrollHeight:1000, clientHeight:600};
  const document = Object.assign(new EventTarget(), {hidden:false, readyState:'complete',
    documentElement:{style:{}}, querySelector:() => area, querySelectorAll:() => []});
  const AppState = {get:key => key === 'Global/loadFinished' && sceneReady, bind() {}};
  const window = Object.assign(new EventTarget(), {parent, AppState, CMSData:{workPages:[{}]},
    _UNSUPPORTED_PAGE_:'unsupported.html#life',
    Render:{pause:() => renderEvents.push('pause'), resume:() => renderEvents.push('resume')}});
  runInNewContext(bridge, {window, document, parent, AppState, location, frameElement:{dataset:{}},
    HTMLVideoElement:class {}, performance:{now:() => time}, setTimeout:callback => {pending = callback;}});
  return {
    advance(ms) {time += ms; const callback = pending; pending = undefined; callback?.();},
    hide(value) {document.hidden = value; document.dispatchEvent(new Event('visibilitychange'));},
    activate(value) {
      window.dispatchEvent(Object.assign(new Event('message'), {source:parent, origin:location.origin,
        data:{source:'li-exhibition', type:'active', value}}));
    },
    finish() {sceneReady = true;}, redirects, messages, renderEvents,
  };
}

test('returning to a loading timeline after a long background interval keeps the 3D edition', () => {
  const frame = embeddedTimeline();
  frame.advance(10_000);
  frame.hide(true);
  frame.advance(90_000);
  frame.hide(false);
  frame.advance(150);
  frame.finish();
  frame.advance(150);
  assert.deepEqual(frame.redirects, []);
  assert.deepEqual(frame.messages, ['ready']);
  frame.hide(true);
  frame.hide(false);
  assert.deepEqual(frame.renderEvents, ['pause', 'resume']);
});

test('only visible time in the active chapter counts toward the fallback', () => {
  const frame = embeddedTimeline();
  frame.advance(30_000);
  frame.activate(false);
  frame.hide(true);
  frame.advance(90_000);
  frame.hide(false);
  frame.advance(60_000);
  frame.activate(true);
  frame.advance(29_900);
  assert.deepEqual(frame.redirects, []);
  frame.advance(150);
  assert.deepEqual(frame.redirects, ['unsupported.html#life']);
});

test('a timeline that stays in the foreground still offers the reader after a minute', () => {
  const frame = embeddedTimeline();
  frame.advance(60_000);
  assert.deepEqual(frame.redirects, ['unsupported.html#life']);
});
