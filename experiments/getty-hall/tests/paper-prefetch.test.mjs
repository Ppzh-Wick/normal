import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles} = await build({
  entryPoints: [fileURLToPath(new URL('../src/paper-avc-frames.js', import.meta.url))],
  bundle: true, write: false, format: 'iife', globalName: 'paper',
  define: {'import.meta.env.BASE_URL': '"/"'},
});

test('waiting at the opening leaves distant paper packs on demand, even after a reversal', async () => {
  const requests = [];
  class Decoder {
    static async isConfigSupported() { return {supported: true}; }
    constructor({output}) { this.output = output; }
    configure() {}
    decode({timestamp}) {
      this.output({timestamp, displayWidth: 3840, displayHeight: 2160, close() {}});
    }
    async flush() {}
    close() { this.state = 'closed'; }
  }
  const environment = {
    atob, AbortController, setTimeout, clearTimeout, queueMicrotask, VideoDecoder: Decoder,
    EncodedVideoChunk: class { constructor({timestamp}) { this.timestamp = timestamp; } },
    async fetch(url) {
      const name = url.split('/').at(-1);
      requests.push(name);
      return new Response(readFileSync(new URL('../public/chengsan/li-paper/avc/' + name, import.meta.url)));
    },
  };
  const {createPaperAvcFrames} = runInNewContext(outputFiles[0].text + '\npaper;', environment);
  const frames = createPaperAvcFrames(() => {});
  try {
    frames.request([0, 1, 2, 3, 4]);
    await setImmediate();
    assert.ok(frames.has(0));
    assert.equal(requests.includes('034.bin'), false, 'the last pose should not load at the opening');

    const beforeJump = requests.length;
    frames.request([272]);
    await setImmediate();
    assert.equal(requests[beforeJump], '034.bin', 'a cold jump requests its target first');
    assert.ok(frames.has(272));

    frames.request([0]);
    await setImmediate();
    assert.ok(frames.has(0));
    assert.equal(requests.filter(name => name === '000.bin').length, 1, 'reuse the compressed pack on return');
  } finally {
    frames.release();
  }
});
