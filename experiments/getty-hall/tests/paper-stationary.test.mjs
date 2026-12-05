import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {build} from 'esbuild';

// Control when native samples finish decoding while driving the real scroll
// player through its usual DOM events and observing the visible canvas.
const {outputFiles} = await build({
  entryPoints: [fileURLToPath(new URL('../src/paper-native-player.js', import.meta.url))],
  bundle: true, write: false, format: 'iife', globalName: 'lesson',
  define: {'import.meta.env.BASE_URL': '"/"'},
  plugins: [{name: 'deferred-decoder', setup(builder) {
    builder.onResolve({filter: /paper-avc-frames\.js$/}, () => ({path:'decoder', namespace:'fixture'}));
    builder.onLoad({filter: /.*/, namespace:'fixture'}, () => ({
      contents:'export const createPaperAvcFrames = globalThis.createFrameSource;',
    }));
  }}],
});

function lesson(mode) {
  const window = new EventTarget(), frames = new Set(), drawn = [];
  let index = 0, onDecoded, raf, visible;
  const poster = Object.assign(new EventTarget(), {complete:true, naturalWidth:3840});
  const stage = {clientHeight:600, dataset:{}, querySelector:() => poster};
  const canvas = {width:1, height:1, dataset:{}, getContext:() => ({
    drawImage(image) { drawn.push(image.index); },
  })};
  const video = Object.assign(new EventTarget(), {
    videoWidth:3840, videoHeight:2160, readyState:2, seeking:false,
    canPlayType:() => 'probably', hasAttribute:() => false,
  });
  const app = {window, performance, setTimeout, clearTimeout,
    IntersectionObserver:class {constructor(fn) {visible = fn;} observe() {} disconnect() {}},
    ResizeObserver:class {observe() {} disconnect() {}},
    requestAnimationFrame:fn => {raf = fn; return 1;}, cancelAnimationFrame:() => {raf = null;},
    createFrameSource(fn) {
      onDecoded = fn;
      return {state:() => mode === 'film' ? 'unavailable' : 'ready', request() {}, release() {},
        has:i => frames.has(i), take:i => ({index:i})};
    },
  };
  runInNewContext(outputFiles[0].text, app);
  const section = {getBoundingClientRect:() => ({top:-index, height:872})};
  const release = app.lesson.followNativePaper(section, stage, canvas, video);
  function tick() {const fn = raf; raf = null; fn?.();}
  visible([{isIntersecting:true}]); tick();
  return {drawn, canvas, stage, release,
    scroll(i) {index=i; window.dispatchEvent(new Event('scroll')); tick();},
    arrive(i) {frames.add(i); onDecoded(); tick();},
    startSeek() {video.seeking=true;},
    finishSeek(i) {video.index=i; video.seeking=false; video.dispatchEvent(new Event('seeked')); tick();},
  };
}

test('a held scroll position accepts its exact frame without replaying late intermediate frames', t => {
  const p = lesson('avc');
  t.after(p.release);
  p.scroll(130);
  p.arrive(124);
  p.arrive(127);
  p.arrive(130);
  assert.deepEqual(p.drawn, [130]);
  assert.deepEqual([p.canvas.width, p.canvas.height], [3840,2160]);

  p.scroll(110); // On a new reversal a cached intermediate pose can be used.
  assert.deepEqual(p.drawn, [130,124]);
  p.arrive(120);
  p.arrive(110);
  assert.deepEqual(p.drawn, [130,124,110]);
  p.scroll(272);
  assert.equal(p.stage.dataset.surface, 'end');
  p.scroll(0);
  assert.equal(p.stage.dataset.surface, 'opening');
});

test('late native-video seeks preserve the held pose until the latest seek completes', t => {
  const p = lesson('film');
  t.after(p.release);
  p.scroll(124);
  p.startSeek();
  p.scroll(130);
  p.finishSeek(124);
  p.finishSeek(130);
  assert.deepEqual(p.drawn, [130]);
});
