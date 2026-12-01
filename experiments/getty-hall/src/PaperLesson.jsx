import React, {useLayoutEffect, useRef, useState} from 'react';
import './paper-lesson.css';

const mediaRoot = import.meta.env.BASE_URL + 'li-paper/';
const framesPerSecond = 24;
const frameCount = 137;
const tileWidth = 896, tileHeight = 504;
const columns = 4, framesPerSheet = 12;

export default function PaperLesson({onNext, language='zh', still=false}) {
  const en = language === 'en';
  const track = useRef(null);
  const frame = useRef(null);
  const media = useRef(null);
  const canvas = useRef(null);
  const [useSheets, setUseSheets] = useState(false);
  const [failed, setFailed] = useState(false);
  const staticView = still || failed;

  useLayoutEffect(() => {
    if (staticView) return;
    const section = track.current;
    const stage = frame.current;
    const video = media.current;
    const context = canvas.current?.getContext('2d', {alpha:false});
    const sheets = new Map();
    let drawn = -1;
    let nearby = false;
    let requested = false;
    let request = 0;
    let progress = 0;
    let submitted = -1;

    function loadSheet(index) {
      if (sheets.has(index)) return sheets.get(index);
      const image = new Image();
      sheets.set(index, image);
      image.onload = queue;
      image.onerror = () => {
        if (index === Math.floor(Math.round(progress * (frameCount - 1)) / framesPerSheet)) setFailed(true);
        else sheets.delete(index);
      };
      image.src = mediaRoot + 'classroom-frames-' + String(index).padStart(2, '0') + '.webp';
      return image;
    }
    function drawSheet() {
      if (!context) {setFailed(true); return;}
      const target = Math.round(progress * (frameCount - 1));
      if (drawn === target) return;
      const index = Math.floor(target / framesPerSheet);
      const tile = target % framesPerSheet;
      for (const [key, image] of sheets) {
        if (Math.abs(key - index) > 1) {
          image.onload = image.onerror = null;
          sheets.delete(key);
        }
      }
      const image = loadSheet(index);
      if (!image.complete || !image.naturalWidth) return;
      context.drawImage(image, (tile % columns) * tileWidth, Math.floor(tile / columns) * tileHeight,
        tileWidth, tileHeight, 0, 0, tileWidth, tileHeight);
      drawn = target;
      stage.classList.add('pl-drawn');
      if (tile < 3 && index > 0) loadSheet(index - 1);
      if (tile >= framesPerSheet - 3 && (index + 1) * framesPerSheet < frameCount) loadSheet(index + 1);
    }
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
      if (useSheets) {drawSheet(); return;}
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
    }, {rootMargin:'100% 0px'});
    const geometry = new ResizeObserver(queue);
    visibility.observe(section);
    geometry.observe(stage);
    geometry.observe(section);
    window.addEventListener('scroll', queue, {passive:true});
    const fail = () => setUseSheets(true);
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
      for (const image of sheets.values()) image.onload = image.onerror = null;
      stage.classList.remove('pl-drawn');
      if (requested) {
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [staticView, useSheets]);

  return <section id="classroom" className={'pl-track' + (staticView ? ' pl-static' : '')} ref={track} aria-labelledby="pl-title" data-header-tone="dark">
    <div className="pl-frame" ref={frame}>
      <figure className="pl-model" role="img" aria-label={en?'Coloured sheets settle one by one. At the edge of the stack their thin lines trace the shape of sedimentary beds.':'彩纸逐张落下。镜头贴近时，叠起的纸边勾勒出岩层般的纹路。'}>
        <img className="pl-still" src={mediaRoot + (staticView ? 'classroom-section.webp' : 'classroom-opening.webp')} alt="" loading="lazy"/>
        {!staticView && useSheets && <canvas ref={canvas} width={tileWidth} height={tileHeight} aria-hidden="true"/>}
        {!staticView && !useSheets && <video ref={media} aria-hidden="true" muted playsInline preload="none" disablePictureInPicture/>}
      </figure>
      <div className="pl-caption">
        <h2 id="pl-title">{en?'Reading strata in a stack of paper':'从一叠纸看地层'}</h2>
        <p>{en?'His student Li Zhengji recalled how Li used a stack of paper to demonstrate the formation of sedimentary beds.':'学生李正积记得，李先生曾用一叠纸演示沉积岩层的形成。'}</p>
      </div>
      {onNext && <button className="pl-next" onClick={onNext}>{en?'[View the model photograph]':'[查看模型工作照]'}</button>}
    </div>
  </section>;
}
