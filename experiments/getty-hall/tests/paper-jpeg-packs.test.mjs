import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {setImmediate} from 'node:timers/promises';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles} = await build({
  entryPoints: [fileURLToPath(new URL('../src/paper-jpeg-packs.js', import.meta.url))],
  bundle: true, write: false, format: 'esm', define: {'import.meta.env.BASE_URL': '"/"'},
});
const {createPaperPacks} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

test('a cold jump gets the single JPEG request even when the previous seek has not settled', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', (url, options) => new Promise(resolve => {
    requests.push({url, options, resolve});
  }));
  globalThis.location = new URL('https://example.test/');
  const packs = createPaperPacks(() => {});
  t.after(() => { packs.release(); delete globalThis.location; });

  async function finish(request) {
    const name = new URL(request.url, location).pathname.split('/').at(-1);
    const file = await readFile(new URL('../public/chengsan/li-paper/jpeg-4k/' + name, import.meta.url));
    const [first, last] = request.options.headers.Range.slice(6).split('-').map(Number);
    request.resolve(new Response(file.subarray(first, last + 1), {status: 206,
      headers: {'Content-Range': `bytes ${first}-${last}/${file.length}`}}));
    await setImmediate();
  }

  packs.warm(4, 1);
  const first = requests[0];
  packs.warm(200, 1);
  assert.equal(requests.length, 2, 'start the new target immediately');
  const second = requests[1];
  assert.equal(first.options.signal.aborted, true);
  assert.match(second.url, /016\.bin\?/);

  // Adjacent motion and a late response for the aborted request must both
  // leave the new request in charge of the single-frame connection.
  packs.warm(201, 1);
  packs.focus(201);
  await finish(first);
  packs.focus(201);
  assert.equal(requests.length, 2);
  assert.equal(packs.jpeg(4), null);

  packs.warm(4, -1);
  const returned = requests[2];
  assert.equal(second.options.signal.aborted, true);
  assert.equal(requests.filter(r => !r.options.signal.aborted).length, 1);
  await finish(returned);
  assert.ok(packs.jpeg(4)?.size > 0, 'a held target eventually becomes drawable');
  await finish(second);
  assert.ok(packs.jpeg(4));
  assert.equal(packs.jpeg(200), null);

  packs.release();
  globalThis.location = new URL('file:///exhibit/index.html');
  const local = createPaperPacks(() => {});
  const count = requests.length;
  local.warm(200, 1);
  local.focus(200);
  assert.equal(requests.length, count);
  assert.equal(local.unavailable(200), true, 'local previews use the individual WebP');
  local.release();
});
