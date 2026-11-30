import React, {useEffect, useRef, useState} from 'react';
import {drawTitle} from './lettering.js';
import {photo} from './chapters.js';

const clamp = n => Math.max(0, Math.min(1, n));
export const limitedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Coalesce native scrolling and resizing into one layout read per painted frame.
export function useScene(ref, render) {
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    let frame = 0;
    let nearby = true;
    let lastProgress = -1;
    const update = () => {
      frame = 0;
      const {top, height} = host.getBoundingClientRect();
      const progress = clamp(-top / Math.max(1, height - innerHeight));
      if (progress !== lastProgress) {
        lastProgress = progress;
        render(progress);
      }
    };
    const queue = () => { if (nearby && !frame) frame = requestAnimationFrame(update); };
    const observer = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) queue();
    }, {rootMargin: '100% 0px'});
    observer.observe(host);
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [ref, render]);
}

export function Title({rows, className = ''}) {
  const host = useRef(null);
  const label = rows.join('|');
  useEffect(() => { drawTitle(host.current, label.split('|')); }, [label]);
  return <div className={'type-art ' + className} ref={host}/>;
}

export function Opening({onEnter, entered}) {
  const scene = useRef(null), panel = useRef(null), type = useRef(null), write = useRef(null);
  const pointer = useRef(.5), progress = useRef(0), word = useRef(null);
  const [drawing, setDrawing] = useState(null);
  const update = React.useCallback(p => {
    progress.current = p;
    panel.current.style.setProperty('--travel', String(p));
    write.current?.(p, pointer.current);
  }, []);
  useScene(scene, update);
  useEffect(() => {
    write.current = drawTitle(type.current, ['SCULPTING', 'HARMONY'], {mode:'opening'});
    write.current(progress.current, pointer.current);
    const ctl = new AbortController();
    fetch(import.meta.env.BASE_URL + 'art/hall-lines.json', {signal:ctl.signal})
      .then(response=>response.json()).then(setDrawing).catch(()=>{});
    return () => ctl.abort();
  }, []);
  useEffect(() => {
    const element = panel.current;
    let frame = 0, timer;
    const words = ['A curve catches the light.', 'A room gathers around sound.', 'Six thousand pipes rise above the stage.'];
    function motion(e) {
      if (!entered || limitedMotion() || progress.current > .9) return;
      pointer.current = e.clientX / element.clientWidth;
      const label = word.current;
      label.style.left = Math.min(element.clientWidth - 245, Math.max(12, e.clientX + 17)) + 'px';
      label.style.top = Math.max(55, e.clientY - 25) + 'px';
      label.textContent = words[Math.min(2, Math.floor(pointer.current * 3))];
      label.classList.add('visible');
      clearTimeout(timer);
      timer = setTimeout(()=>label.classList.remove('visible'), 640);
      if (!frame) frame = requestAnimationFrame(()=>{frame=0; write.current?.(progress.current, pointer.current);});
    }
    element.addEventListener('pointermove', motion, {passive:true});
    return () => {element.removeEventListener('pointermove',motion);clearTimeout(timer);cancelAnimationFrame(frame);};
  }, [entered]);
  return <section className={'opening' + (entered ? ' entered':'')} id="opening" ref={scene} aria-label="Introduction">
    <div className="opening-panel" ref={panel} onClick={e=>{if(!entered && !e.target.closest('button'))onEnter(true);}}>
      {drawing && <svg className="hall-ink" viewBox={drawing.viewBox} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {drawing.paths.map((d,i)=><path key={i} d={d} pathLength="1" style={{'--delay':(Math.min(i,48)*.021)+'s','--weight':(i<14?2.1:i%4===0?1.55:1.05)}}/>)}
      </svg>}
      <h1 className="opening-letters" ref={type} aria-label="Sculpting Harmony"/>
      <p className="opening-deck">How a room for music took shape in Los Angeles.</p>
      <span className="pointer-word" ref={word} aria-hidden="true"/>
      {!entered && <div className="sound-gate">
        <button onClick={()=>onEnter(true)} className="enter-primary">[ Click to enter with sound ]</button>
        <p>A study of Frank Gehry’s Walt Disney Concert Hall.</p>
        <button className="quiet-entry" onClick={()=>onEnter(false)}>Continue without sound</button>
      </div>}
    </div>
  </section>;
}

const captions = [
  'On Grand Avenue, steel catches the changing light of Los Angeles.',
  'Inside those folds is a room built around the orchestra.',
  'Follow the hall from the seats to the skin, then up to the organ.',
];
// The prologue is encoded at 24 fps. Seek once per distinct source frame.
const prologueFps = 24;
export function Prologue() {
  const scene=useRef(null), frame=useRef(null), video=useRef(null), target=useRef(0);
  const [ready,setReady]=useState(false);
  function sync() {
    const v=video.current;
    if (!v || !Number.isFinite(v.duration) || v.seeking || limitedMotion()) return;
    const lastFrame = Math.max(0, Math.round(v.duration * prologueFps) - 1);
    const frameIndex = Math.round(target.current * lastFrame);
    if (Math.floor(v.currentTime * prologueFps) !== frameIndex) {
      v.currentTime = (frameIndex + .05) / prologueFps;
    }
  }
  const render=React.useCallback(p=>{
    target.current=p;
    if (frame.current) {
      frame.current.querySelectorAll('.prologue-caption').forEach((el,i)=>{
        const local=p*3-i;
        const opacity=clamp(local*9+.1)*clamp((1-local)*9);
        el.style.opacity=String(opacity);
      });
    }
    sync();
  },[]);
  useScene(scene,render);
  return <section className="prologue" ref={scene} aria-label="The concert hall on Grand Avenue"><div className="prologue-frame" ref={frame}>
    <img src={photo('district')} alt="Walt Disney Concert Hall in downtown Los Angeles" />
    <video className={ready?'ready':''} ref={video} muted playsInline preload="metadata" onLoadedData={()=>{setReady(true);sync();}} onSeeked={sync} aria-hidden="true" src={import.meta.env.BASE_URL+'media/prologue.mp4'}/>
    {captions.map((c,i)=><p key={c} className={'prologue-caption pos-'+i}>{c}</p>)}
  </div></section>;
}
