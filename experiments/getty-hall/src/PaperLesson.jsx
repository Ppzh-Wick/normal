import React, {useLayoutEffect, useRef, useState} from 'react';
import {createPaperFrames} from './paper-frames.js';
import './paper-lesson.css';

const mediaRoot = import.meta.env.BASE_URL + 'li-paper/';
const framesPerSecond = 24;
export default function PaperLesson({onNext, language='zh', still=false}) {
  const en = language === 'en';
  const track = useRef(null);
  const frame = useRef(null);
  const media = useRef(null);
  const canvas = useRef(null);
  const [mode, setMode] = useState('frames');
  const staticView = still || mode === 'still';

  useLayoutEffect(() => {
    if (staticView) return;
    const section = track.current;
    const stage = frame.current;
    const video = media.current;
    const frames = mode === 'frames' ? createPaperFrames(canvas.current, queue, () => setMode('video')) : null;
    let nearby = false;
    let requested = false;
    let request = 0;
    let progress = 0;
    let submitted = -1;

    function seek() {
      if (!nearby || video.readyState < 1 || !Number.isFinite(video.duration)) return;
      const lastFrame = Math.max(0, Math.round(video.duration * framesPerSecond) - 1);
      const target = Math.round(progress * lastFrame);
      // Allow a single seek in flight. Its completion takes the newest position,
      // even when the visitor has reversed direction during decoding.
      if (video.seeking) return;
      if (submitted !== target) {
        submitted = target;
        video.currentTime = (target + .5) / framesPerSecond;
      } else if (video.readyState >= 2) {
        stage.classList.add('pl-drawn');
      }
    }
    function update() {
      request = 0;
      if (!nearby) return;
      const rect = section.getBoundingClientRect();
      const distance = Math.max(1, rect.height - stage.clientHeight);
      progress = Math.min(1, Math.max(0, -rect.top / distance));
      if (frames) {
        if (frames.paint(progress)) stage.classList.add('pl-drawn');
        return;
      }
      if (!requested) {
        requested = true;
        video.preload = 'auto';
        video.src = mediaRoot + 'classroom-film.mp4';
      }
      seek();
    }
    function queue() {
      if (nearby && !request) request = requestAnimationFrame(update);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) queue();
      else frames?.release();
    }, {rootMargin:'100% 0px'});
    const geometry = new ResizeObserver(queue);
    visibility.observe(section);
    geometry.observe(stage);
    geometry.observe(section);
    window.addEventListener('scroll', queue, {passive:true});
    const fail = () => setMode('still');
    video?.addEventListener('loadedmetadata', seek);
    video?.addEventListener('loadeddata', seek);
    video?.addEventListener('seeked', seek);
    video?.addEventListener('error', fail);
    return () => {
      visibility.disconnect();
      geometry.disconnect();
      window.removeEventListener('scroll', queue);
      cancelAnimationFrame(request);
      video?.removeEventListener('loadedmetadata', seek);
      video?.removeEventListener('loadeddata', seek);
      video?.removeEventListener('seeked', seek);
      video?.removeEventListener('error', fail);
      frames?.release();
      stage.classList.remove('pl-drawn');
      if (requested) {
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [staticView, mode]);

  return <section id="classroom" className={'pl-track' + (staticView ? ' pl-static' : '')} ref={track} aria-labelledby="pl-title" data-header-tone="dark">
    <div className="pl-frame" ref={frame}>
      <figure className="pl-model" role="img" aria-label={en?'Coloured sheets settle one by one. At the edge of the stack their thin lines trace the shape of sedimentary beds.':'彩纸逐张落下。镜头贴近时，叠起的纸边勾勒出岩层般的纹路。'}>
        <img className="pl-still" src={mediaRoot + (staticView ? 'classroom-section.webp' : 'classroom-opening.webp')} alt="" loading="lazy"/>
        {!staticView && mode === 'frames' && <canvas ref={canvas} width={1280} height={720} aria-hidden="true"/>}
        {!staticView && mode === 'video' && <video ref={media} aria-hidden="true" muted playsInline preload="none" disablePictureInPicture/>}
      </figure>
      <div className="pl-caption">
        <h2 id="pl-title">{en?'Reading strata in a stack of paper':'从一叠纸看地层'}</h2>
        <p>{en?'His student Li Zhengji recalled how Li used a stack of paper to demonstrate the formation of sedimentary beds.':'学生李正积记得，李先生曾用一叠纸演示沉积岩层的形成。'}</p>
      </div>
      {onNext && <button className="pl-next" onClick={onNext}>{en?'[View the model photograph]':'[查看模型工作照]'}</button>}
    </div>
  </section>;
}
