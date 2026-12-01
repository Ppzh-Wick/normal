import React, {useLayoutEffect, useRef, useState} from 'react';
import {createPaperFrames} from './paper-frames.js';
import {paperDetailURL} from './paper-detail.js';
import './paper-lesson.css';

const mediaRoot = import.meta.env.BASE_URL + 'li-paper/';
const fps = 24;
const lastFilmFrame = 136;

function posterSources(name) {
  const sample = name === 'classroom-opening' ? 0 : 272;
  return mediaRoot + name + '.webp 1280w, ' + mediaRoot + name + '-2560.webp 2560w, ' + paperDetailURL(sample) + ' 3840w';
}

function useDefaultPoster(event) {
  event.currentTarget.removeAttribute('srcset');
}

export default function PaperLesson({onNext, language='zh', still=false}) {
  const en = language === 'en';
  const track = useRef(null), frame = useRef(null), media = useRef(null), canvas = useRef(null);
  const [failed, setFailed] = useState(false);
  const staticView = still || failed;

  useLayoutEffect(() => {
    if (staticView) return;
    const section = track.current, stage = frame.current, video = media.current;
    const frames = createPaperFrames(canvas.current, queue);
    let nearby = false, requested = false, videoFailed = false;
    let request = 0, submitted = -1;
    let input = -1, pose = 0, displayed = 0;
    // A cold visit can first show a whole film frame. Keep that same pose
    // when its sheets arrive and when the visitor scrolls back to this point.
    const visitedPoses = new Map();
    let fast = false, fineTimer = 0, standbyTimer = 0, waitingForSheets = false;
    const opening = stage.querySelector('.pl-still'), ending = stage.querySelector('.pl-end');

    function queue() {
      if (nearby && !request) request = requestAnimationFrame(update);
    }
    function show(surface) {
      if (stage.dataset.surface !== surface) stage.dataset.surface = surface;
    }
    function rememberPose(target, value) {
      if (!visitedPoses.has(target)) {
        if (visitedPoses.size >= 8192) visitedPoses.delete(visitedPoses.keys().next().value);
        visitedPoses.set(target, value);
      }
      return visitedPoses.get(target);
    }
    function prepareFilm() {
      if (video.hasAttribute('src')) return;
      video.preload = 'metadata';
      video.src = mediaRoot + 'classroom-film.mp4';
    }
    function startBackup() {
      if (!nearby || requested) return;
      requested = true;
      prepareFilm();
      video.preload = 'auto';
    }
    function useFilm(target, sheetStatus, reveal = true) {
      if (videoFailed) {
        if (sheetStatus === 'failed') setFailed(true);
        return;
      }
      if (!requested || video.readyState < 1 || video.seeking) return;
      const index = Math.round(target * lastFilmFrame);
      if (reveal && submitted >= 0 && video.readyState >= 2) {
        const decoded = submitted / lastFilmFrame;
        if (submitted === index || Math.abs(target - decoded) < Math.abs(target - displayed)) {
          show('video');
          displayed = decoded;
          if (submitted === index) pose = rememberPose(target, decoded);
        }
      }
      if (submitted !== index) {
        submitted = index;
        video.currentTime = (index + .5) / fps;
      }
    }

    function update() {
      request = 0;
      if (!nearby) return;
      const rect = section.getBoundingClientRect();
      const height = stage.clientHeight, width = stage.clientWidth;
      const travel = Math.max(1, rect.height - height);
      const displacement = -rect.top;
      const inViewport = rect.top < window.innerHeight && rect.bottom > 0;
      if (inViewport && !videoFailed) startBackup();
      const target = displacement <= .5 ? 0 : displacement >= travel - .5 ? 1 : displacement / travel;
      if (target !== input) {
        fast = input >= 0 && Math.abs(target - input) * travel >= Math.max(24, height * .035);
        clearTimeout(fineTimer);
        clearTimeout(standbyTimer);
        if (inViewport) standbyTimer = setTimeout(() => {
          if (nearby && !waitingForSheets) useFilm(input, 'ready', false);
        }, 65);
        if (fast) fineTimer = setTimeout(() => {fast = false; queue();}, 80);
        input = target;
        pose = visitedPoses.get(target) ?? target;
      }
      const aspect = width / height;
      const imageWidth = aspect >= 1.6 && aspect <= 2 ? Math.max(width, height * 16/9) : Math.min(width, height * 16/9);
      const status = frames.paint(pose, imageWidth * window.devicePixelRatio, fast, inViewport && target > 0 && target < 1);
      if (status === 'ready') stage.classList.add('pl-drawn');
      const poster = target === 0 ? opening : target === 1 ? ending : null;
      waitingForSheets = status !== 'ready' && !(poster?.complete && poster.naturalWidth);
      if (poster?.complete && poster.naturalWidth) {
        displayed = target;
        show(target === 0 ? 'opening' : 'end');
      } else if (status === 'ready') {
        show('canvas');
        displayed = pose;
        rememberPose(target, pose);
        if (fast) useFilm(target, status, false);
      } else {
        useFilm(target, status);
      }
    }

    const visibility = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) {
        opening.loading = ending.loading = 'eager';
        prepareFilm();
        queue();
      }
      else {
        clearTimeout(fineTimer);
        clearTimeout(standbyTimer);
        fast = waitingForSheets = false;
        frames.release();
      }
    }, {rootMargin:'180% 0px'});
    const geometry = new ResizeObserver(queue);
    visibility.observe(section);
    geometry.observe(stage);
    geometry.observe(section);
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    opening.addEventListener('load', queue);
    ending.addEventListener('load', queue);
    const onError = () => {videoFailed = true; queue();};
    function onSeeked() {
      // Start the next seek at decoder completion, even between display ticks.
      if (nearby && waitingForSheets) useFilm(input, 'pending');
      queue();
    }
    for (const event of ['loadedmetadata','loadeddata']) video.addEventListener(event, queue);
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    return () => {
      visibility.disconnect();
      geometry.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      opening.removeEventListener('load', queue);
      ending.removeEventListener('load', queue);
      cancelAnimationFrame(request);
      clearTimeout(fineTimer);
      clearTimeout(standbyTimer);
      for (const event of ['loadedmetadata','loadeddata']) video.removeEventListener(event, queue);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      frames.release();
      stage.classList.remove('pl-drawn');
      delete stage.dataset.surface;
      if (video.hasAttribute('src')) {video.removeAttribute('src'); video.load();}
    };
  }, [staticView]);

  const poster = staticView ? 'classroom-section' : 'classroom-opening';
  return <section id="classroom" className={'pl-track' + (staticView ? ' pl-static' : '')} ref={track} aria-labelledby="pl-title" data-header-tone="dark">
    <div className="pl-frame" ref={frame}>
      <figure className="pl-model" role="img" aria-label={en?'Coloured sheets settle one by one. At the edge of the stack their thin lines trace the shape of sedimentary beds.':'彩纸逐张落下。镜头贴近时，叠起的纸边勾勒出岩层般的纹路。'}>
        <img className="pl-still" src={mediaRoot + poster + '.webp'} srcSet={posterSources(poster)} sizes="100vw" alt="" decoding="async" loading="lazy" onError={useDefaultPoster}/>
        {!staticView && <>
          <video ref={media} aria-hidden="true" muted playsInline preload="none" disablePictureInPicture/>
          <canvas ref={canvas} width={1280} height={720} aria-hidden="true"/>
          <img className="pl-end" src={mediaRoot + 'classroom-section.webp'} srcSet={posterSources('classroom-section')} sizes="100vw" alt="" decoding="async" loading="lazy" onError={useDefaultPoster}/>
        </>}
      </figure>
      <div className="pl-caption">
        <h2 id="pl-title">{en?'Reading strata in a stack of paper':'从一叠纸看地层'}</h2>
        <p>{en?'His student Li Zhengji recalled how Li used a stack of paper to demonstrate the formation of sedimentary beds.':'学生李正积记得，李先生曾用一叠纸演示沉积岩层的形成。'}</p>
      </div>
      {onNext && <button className="pl-next" onClick={onNext}>{en?'[View the model photograph]':'[查看模型工作照]'}</button>}
    </div>
  </section>;
}
