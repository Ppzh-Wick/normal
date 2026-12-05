import {createPaperAvcFrames} from './paper-avc-frames.js';
import {createPaperJpegFrames} from './paper-native-fallback.js';
import {lastPaperSample} from './paper-detail.js';

const filmURL = import.meta.env.BASE_URL + 'li-paper/classroom-scrub-4k.mp4';
const samplesPerSecond = 48;

export function followNativePaper(section, stage, canvas, video) {
  const context = canvas.getContext('2d', {alpha:false});
  const opening = stage.querySelector('.pl-still'), end = stage.querySelector('.pl-end');
  const avc = createPaperAvcFrames(queue);
  let source = avc, mode = 'avc', nearby = false, raf = 0;
  let target = -1, shown = -1, lastMove = 0, wanted = [];
  let sought = -1, decoded = -1, timeout = 0;

  function queue() {
    if (nearby && !raf) raf = requestAnimationFrame(update);
  }

  function show(surface, index) {
    if (stage.dataset.surface !== surface) stage.dataset.surface = surface;
    shown = index;
  }

  function closeFilm() {
    clearTimeout(timeout);
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    sought = decoded = -1;
  }

  function useImages() {
    if (!nearby || mode !== 'film') return;
    mode = 'images';
    closeFilm();
    source = createPaperJpegFrames(queue);
    source.request(wanted);
    queue();
  }

  function useFilm() {
    mode = 'film';
    source.release();
    if (!video.canPlayType('video/mp4; codecs="avc1.640034"')) {
      useImages();
      return;
    }
    video.preload = 'auto';
    video.src = filmURL;
    timeout = setTimeout(useImages, 6000);
  }

  function filmReady() {
    if (!nearby || mode !== 'film' || video.seeking || video.readyState < 2) return;
    if (video.videoWidth !== 3840 || video.videoHeight !== 2160) {useImages(); return;}
    clearTimeout(timeout);
    decoded = sought >= 0 ? sought : 0;
    queue();
  }

  function seekFilm() {
    if (video.readyState < 1 || video.seeking || target === sought) return;
    sought = target;
    video.currentTime = (target + .25) / samplesPerSecond;
    clearTimeout(timeout);
    timeout = setTimeout(useImages, 6000);
  }

  function select(index) {
    if (index === target) return false;
    const now = performance.now();
    const delta = index-target, elapsed = now-lastMove;
    const stride = target < 0 ? 1 : Math.sign(delta) * (elapsed < 100
      ? Math.max(1, Math.min(10, Math.round(Math.abs(delta)*16.7/Math.max(8,elapsed)))) : 1);
    target = index;
    lastMove = now;
    wanted = [0,1,2,3,-1,4].map(k => index+k*stride).filter(i => i >= 0 && i <= lastPaperSample);
    if (mode !== 'film') source.request(wanted);
    return true;
  }

  function draw(image, index) {
    if (canvas.width !== 3840) {canvas.width = 3840; canvas.height = 2160;}
    context.drawImage(image, 0, 0);
    canvas.dataset.frame = String(index);
    show('detail', index);
  }

  function paint(targetChanged) {
    // An endpoint poster is an exact pose. Showing it in the middle of a
    // gesture can make the whole stack appear to collapse in a single tick.
    const poster = target === 0 ? opening : target === lastPaperSample ? end : null;
    if (poster?.complete && poster.naturalWidth === 3840) {
      show(target === 0 ? 'opening' : 'end', target);
      return;
    }
    if (!context || target === shown) return;
    if (canvas.dataset.frame === String(target)) {
      show('detail', target);
      return;
    }
    // Only new scroll travel may display an intermediate pose. A decode that
    // finishes after the visitor stops may supply the exact held pose once.
    if (mode === 'film') {
      if ((targetChanged || decoded === target) && decoded >= 0 && (decoded-shown)*(target-shown) > 0 &&
          Math.abs(decoded-shown) <= Math.abs(target-shown) && !video.seeking && video.readyState >= 2) {
        draw(video, decoded);
      }
      return;
    }
    const previous = targetChanged ? Math.max(0, shown) : target;
    const direction = Math.sign(target-previous) || 1;
    for (let i=target; (i-previous)*direction >= 0; i-=direction) {
      if (i === shown) return;
      if (!source.has(i)) continue;
      const image = source.take(i);
      try {draw(image, i);} finally {image.close?.();}
      return;
    }
  }

  function update() {
    raf = 0;
    const r = section.getBoundingClientRect();
    const progress = Math.max(0,Math.min(1,-r.top / Math.max(1,r.height-stage.clientHeight)));
    const targetChanged = select(Math.round(progress*lastPaperSample));
    if (mode === 'avc' && avc.state() === 'unavailable') useFilm();
    paint(targetChanged);
    if (mode === 'film') seekFilm();
  }

  function release() {
    cancelAnimationFrame(raf); raf = 0;
    closeFilm();
    source.release();
    source = avc; mode = 'avc';
    target = shown = -1; wanted = [];
    if (canvas.width > 1) canvas.width = canvas.height = 1;
    delete canvas.dataset.frame;
    delete stage.dataset.surface;
  }

  const visibility = new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    if (nearby) {opening.loading = end.loading = 'eager'; queue();}
    else release();
  },{rootMargin:'450% 0px'});
  const geometry = new ResizeObserver(queue);
  visibility.observe(section); geometry.observe(section); geometry.observe(stage);
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  for (const poster of [opening,end]) poster.addEventListener('load',queue);
  for (const event of ['loadeddata','seeked']) video.addEventListener(event,filmReady);
  video.addEventListener('error',useImages);
  return () => {
    nearby = false; visibility.disconnect(); geometry.disconnect();
    window.removeEventListener('scroll',queue); window.removeEventListener('resize',queue);
    for (const poster of [opening,end]) poster.removeEventListener('load',queue);
    for (const event of ['loadeddata','seeked']) video.removeEventListener(event,filmReady);
    video.removeEventListener('error',useImages);
    release();
  };
}
