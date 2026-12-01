// Each file starts at a closed IDR picture and contains up to eight AVC
// access units in decode/display order. There are no B pictures.
const root = import.meta.env.BASE_URL + 'li-paper/avc/';
const count = 273, groupSize = 8, groups = Math.ceil(count / groupSize);
const description = 'AWQANP/hABxnZAA0rLQB4AIfYC1AQ0BQAAADABAAAAYA8YMqAQAGaO4EyyLA/fj4AA==';

function readGroup(buffer, group) {
  const header = new DataView(buffer);
  const first = group * groupSize;
  const length = Math.min(groupSize, count - first);
  if (header.getUint32(0) !== 0x4c415631 || header.getUint16(4, true) !== first ||
      header.getUint16(6, true) !== length) throw new Error('Invalid paper video group');
  const offsets = Array.from({length:length + 1}, (_, i) => header.getUint32(8 + 4*i, true));
  if (offsets[0] !== 8 + 4*(length + 1) || offsets[length] !== buffer.byteLength ||
      offsets.some((v, i) => i && v <= offsets[i-1])) throw new Error('Incomplete paper video group');
  return offsets.slice(0, -1).map((start, i) => new Uint8Array(buffer, start, offsets[i+1] - start));
}

// request() accepts integer frame indices in priority order. take() returns
// an owned VideoFrame that the caller can draw on a 2D canvas and close.
export function createPaperAvcFrames(onReady) {
  const compressed = new Map(), downloads = new Map(), attempts = new Map();
  const frames = new Map();
  let wanted = [], priority = [], direction = 1, session = 0;
  let decoder = null, pending = null, initialized = false;
  let lastAhead = -1, arrivals = 0, software = false, unavailable = false, notice = null;

  function notify() {
    if (notice !== null || !initialized) return;
    const token = session;
    notice = token;
    queueMicrotask(() => {
      if (notice !== token) return;
      notice = null;
      if (token === session) onReady();
    });
  }

  function score(index) {
    const rank = wanted.indexOf(index);
    return rank >= 0 ? rank : 16 + Math.abs(index - wanted[0]);
  }

  function trim() {
    if (frames.size <= 12) return;
    const order = [...frames.keys()].sort((a, b) => score(a) - score(b));
    for (const i of order.slice(12)) {frames.get(i).close(); frames.delete(i);}
  }

  function received(frame) {
    const index = Math.round(frame.timestamp * 48 / 1e6);
    if (frame.displayWidth !== 3840 || frame.displayHeight !== 2160 || index < 0 || index >= count) {
      frame.close(); fail(); return;
    }
    if (Math.floor(index / groupSize) === pending) arrivals++;
    if (frames.has(index)) {frame.close(); return;}
    frames.set(index, frame);
    trim();
    if (frames.has(index)) notify();
  }

  function fail() {
    unavailable = true;
    if (decoder && decoder.state !== 'closed') decoder.close();
    decoder = null; pending = null;
    for (const job of downloads.values()) job.abort();
    notify();
  }

  function recover(active) {
    if (active !== decoder || !initialized || unavailable) return;
    if (active.state !== 'closed') active.close();
    decoder = null; pending = null;
    if (software) {fail(); return;}
    software = true;
    configure();
  }

  async function configure() {
    const token = session;
    let timer;
    try {
      if (typeof VideoDecoder !== 'function' || typeof EncodedVideoChunk !== 'function') {fail(); return;}
      const config = {codec:'avc1.640034', codedWidth:3840, codedHeight:2160,
        description:Uint8Array.from(atob(description), x => x.charCodeAt(0)),
        optimizeForLatency:true, hardwareAcceleration:software ? 'prefer-software' : 'no-preference'};
      const support = await Promise.race([VideoDecoder.isConfigSupported(config),
        new Promise(resolve => {timer = setTimeout(() => resolve({supported:false}), 1800);})]);
      if (token !== session) return;
      if (!support.supported) {
        if (!software) {software = true; configure();} else fail();
        return;
      }
      const active = new VideoDecoder({
        output(frame) {if (active === decoder) received(frame); else frame.close();},
        error() {recover(active);}
      });
      decoder = active;
      active.configure(config);
      pump();
    } catch {
      if (token === session) {
        if (decoder) recover(decoder);
        else fail();
      }
    } finally {clearTimeout(timer);}
  }

  async function download(group) {
    const token = session;
    const controller = new AbortController();
    downloads.set(group, controller);
    let timedOut = false;
    const timeout = setTimeout(() => {timedOut = true; controller.abort();}, 8000);
    try {
      const url = root + String(group).padStart(3, '0') + '.bin';
      const response = await fetch(url, {signal:controller.signal,
        priority:group === priority[0] ? 'high' : 'low'});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const units = readGroup(await response.arrayBuffer(), group);
      if (token === session && !unavailable) compressed.set(group, units);
    } catch {
      if (token === session && (timedOut || !controller.signal.aborted)) {
        attempts.set(group, (attempts.get(group) || 0) + 1);
        if (group === priority[0]) notify();
      }
    } finally {
      clearTimeout(timeout);
      if (downloads.get(group) === controller) downloads.delete(group);
      if (token === session) pump();
    }
  }

  // Finish in-flight groups even when a flick crosses several boundaries.
  // Their bytes stay useful for reversals. Keep a lane free for the new target.
  function fetchAhead() {
    for (const group of priority) {
      if (compressed.has(group) || downloads.has(group) || attempts.get(group) >= 2) continue;
      if (downloads.size >= (group === priority[0] ? 3 : 2)) continue;
      download(group);
    }
  }

  function nextGroup() {
    for (const index of wanted) {
      const group = Math.floor(index / groupSize);
      if (!frames.has(index) && compressed.has(group)) return group;
    }
    const target = wanted[0];
    let distance = Infinity, closest = -1;
    for (const index of frames.keys()) distance = Math.min(distance, Math.abs(index - target));
    // A nearby finished download can improve the visible pose while the
    // target's group is still crossing the network.
    for (const group of compressed.keys()) {
      const begin = group * groupSize, end = Math.min(count - 1, begin + groupSize - 1);
      const delta = Math.max(0, begin-target, target-end);
      if (delta < distance) {closest = group; distance = delta;}
    }
    if (closest >= 0) return closest;
    const ahead = Math.floor(target / groupSize) + direction;
    if (frames.size < 12 && ahead !== lastAhead && compressed.has(ahead)) {
      lastAhead = ahead; return ahead;
    }
    return -1;
  }

  async function decodeGroup(active, group) {
    const units = compressed.get(group);
    pending = group; arrivals = 0;
    const timeout = setTimeout(() => {
      if (decoder === active && pending === group) recover(active);
    }, 1800);
    try {
      for (let k = 0; k < units.length; k++) {
        const index = group * groupSize + k;
        active.decode(new EncodedVideoChunk({type:k ? 'delta' : 'key',
          timestamp:Math.round(index * 1e6 / 48), data:units[k]}));
      }
      await active.flush();
      if (decoder === active && arrivals !== units.length) recover(active);
    } catch {recover(active);}
    finally {
      clearTimeout(timeout);
      if (decoder === active) {pending = null; pump();}
    }
  }

  function pump() {
    if (!decoder || !wanted.length || unavailable) return;
    fetchAhead();
    if (pending === null) {
      const next = nextGroup();
      if (next >= 0) decodeGroup(decoder, next);
    }
  }

  function request(indices) {
    const next = [...new Set(indices.filter(i => Number.isInteger(i) && i >= 0 && i < count))].slice(0, 8);
    if (!next.length || unavailable) return;
    if (wanted.length === next.length && wanted.every((i, n) => i === next[n])) return;
    if (wanted.length && wanted[0] !== next[0]) direction = Math.sign(next[0] - wanted[0]);
    wanted = next;
    const activeGroups = wanted.map(i => Math.floor(i / groupSize));
    const current = activeGroups[0];
    // At most 11.34 MB for the whole shot; compressed groups can be warmed
    // before the section arrives without allocating additional pixel surfaces.
    const neighbors = Array.from({length:groups}, (_, n) => n)
      .sort((a, b) => Math.abs(a-current)-Math.abs(b-current) || direction*(b-a));
    priority = [...new Set([...activeGroups, ...neighbors])];
    if (!initialized) {initialized = true; configure();}
    else pump();
  }

  function has(index) {
    return frames.has(index);
  }

  function take(index) {
    return frames.get(index)?.clone() || null;
  }

  function state() {
    if (unavailable || (priority.length && attempts.get(priority[0]) >= 2)) return 'unavailable';
    if (!initialized) return 'idle';
    return frames.size ? 'ready' : 'loading';
  }

  function release() {
    session++; initialized = false; unavailable = false; software = false; notice = null;
    if (decoder && decoder.state !== 'closed') decoder.close();
    decoder = null; pending = null;
    for (const job of downloads.values()) job.abort();
    downloads.clear(); compressed.clear(); attempts.clear();
    for (const frame of frames.values()) frame.close();
    frames.clear(); wanted = []; priority = []; lastAhead = -1; direction = 1;
  }

  return {request, has, take, state, release};
}
