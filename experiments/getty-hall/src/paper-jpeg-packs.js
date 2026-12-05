import offsets from './paper-jpeg-offsets.json';

const root = import.meta.env.BASE_URL + 'li-paper/jpeg-4k/';
const perPack = 12, perBlock = 3, lastBlock = 90;
const retainedBlocks = 48;

export function createPaperPacks(onChange) {
  const blocks = new Map(), requests = new Map(), failed = new Set();
  const local = location.protocol === 'file:';
  let priority = [], current = -1, stride = 0;
  let urgent = null, single = null, bytesPerMs = 0;
  const missedSingles = new Set();

  async function read(group, first, count, controller, priority) {
    const table = offsets[group], from = table[first], to = table[first+count];
    const started = performance.now();
    const response = await fetch(root+String(group).padStart(3,'0')+'.bin?bytes='+from+'-'+(to-1),{
      headers:{Range:'bytes='+from+'-'+(to-1)}, signal:controller.signal, priority
    });
    if (!response.ok) throw new Error('Paper pack '+response.status);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (controller.signal.aborted) throw new DOMException('Aborted','AbortError');
    const rate = bytes.length / Math.max(1,performance.now()-started);
    bytesPerMs = bytesPerMs ? .7*bytesPerMs + .3*rate : rate;
    if (response.status === 206 && bytes.length === to-from &&
        response.headers.get('Content-Range') === 'bytes '+from+'-'+(to-1)+'/'+table[table.length-1]) return bytes;
    if (response.status === 200 && bytes.length === table[table.length-1]) {
      // Some static hosts return the complete pack even for a byte range.
      for (let n=0; n<table.length-1; n+=perBlock)
        store(group*4+n/perBlock,bytes.subarray(table[n],table[n+perBlock]));
      return bytes.subarray(from,to);
    }
    throw new Error('Incomplete paper pack');
  }

  // On a cold jump, get the exact JPEG first. Limit this to one request
  // while neighboring blocks arrive, so the first visit and return match.
  function focus(index) {
    if (local || urgent || single?.index === index || missedSingles.has(index)) return;
    const controller = new AbortController();
    urgent = {index, controller};
    read(Math.floor(index/perPack),index%perPack,1,controller,'high')
      .then(bytes => {if (!controller.signal.aborted) single = {index,bytes};})
      .catch(() => {if (!controller.signal.aborted) missedSingles.add(index);})
      .finally(() => {
        if (urgent?.controller === controller) {urgent = null; onChange(); pump();}
      });
  }

  function store(id, bytes) {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Invalid JPEG block');
    blocks.set(id,bytes);
    if (blocks.size > retainedBlocks) {
      const oldest = [...blocks.keys()].find(i => !priority.includes(i));
      blocks.delete(oldest);
    }
  }

  async function download(id) {
    const group = Math.floor(id/4), first = (id%4) * perBlock;
    const controller = new AbortController();
    requests.set(id,controller);
    try {
      const bytes = await read(group,first,perBlock,controller,id === current ? 'high' : 'low');
      if (!controller.signal.aborted) store(id,bytes);
    } catch {
      if (!controller.signal.aborted) failed.add(id);
    } finally {
      if (requests.get(id) === controller) {
        requests.delete(id);
        onChange();
        pump();
      }
    }
  }

  function pump() {
    if (local) return;
    // Reserve the connection for the requested pose on a slow or unknown
    // link. A four-request lookahead can otherwise queue several megabytes
    // ahead of the next frame after a direction change.
    const slowLink = bytesPerMs < 6000;
    if (urgent && slowLink) return;
    const window = slowLink ? priority.slice(0,3) : priority;
    for (const id of window) {
      if (requests.size >= (slowLink ? 1 : 4)) break;
      if (!blocks.has(id) && !requests.has(id) && !failed.has(id)) download(id);
    }
  }

  function warm(index, step) {
    const id = Math.floor(index/perBlock);
    const advance = Math.sign(step)*Math.max(1,Math.round(Math.abs(step)/perBlock));
    if (current === id && stride === advance) return;
    const jump = current < 0 || Math.abs(id-current) > 2;
    current=id; stride=advance;
    if (jump) {
      // Finish nearby seeks while scrubbing, but give a distant jump the
      // single-frame connection immediately, including on a slow link.
      if (urgent && urgent.index !== index) {
        urgent.controller.abort();
        urgent = null;
      }
      if (!blocks.has(id) && !failed.has(id)) focus(index);
    }
    const dir = Math.sign(step);
    priority = [...new Set([id,id+advance,id+2*advance,id+dir,id+3*advance,id-dir,
      id+4*advance,id+2*dir,id+5*advance,id+6*advance,id+7*advance,id+8*advance])]
      .filter(i => i >= 0 && i <= lastBlock);
    if (requests.size && !requests.has(id) && !blocks.has(id) && (jump || requests.size >= 4)) {
      const stale = [...requests.keys()].reverse().find(i => !priority.includes(i));
      if (stale !== undefined) {requests.get(stale).abort(); requests.delete(stale);}
    }
    pump();
  }

  function jpeg(index) {
    const block = Math.floor(index/perBlock), data = blocks.get(block);
    if (!data) return single?.index === index ? new Blob([single.bytes],{type:'image/jpeg'}) : null;
    blocks.delete(block); blocks.set(block,data);
    const table = offsets[Math.floor(index/perPack)], tile = index%perPack;
    const start = table[tile-tile%perBlock];
    return new Blob([data.subarray(table[tile]-start,table[tile+1]-start)],{type:'image/jpeg'});
  }

  function release() {
    priority = []; current = -1;
    urgent?.controller.abort(); urgent = single = null; missedSingles.clear();
    for (const controller of requests.values()) controller.abort();
    requests.clear(); blocks.clear(); failed.clear();
  }

  return {warm,jpeg,focus,release,unavailable:index => local || (failed.has(Math.floor(index/perBlock)) && missedSingles.has(index))};
}
