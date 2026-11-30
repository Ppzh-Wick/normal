import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {chapters, photo} from './chapters.js';
import {Opening, Prologue, Title, useScene} from './Opening.jsx';
import {Story} from './Story.jsx';
import {Menu, Archive, Detail} from './Archive.jsx';

const reading = new URLSearchParams(location.search).get('reading') === '1';
const headerSampleX = .55;

function measureNavigation() {
  const y = window.scrollY;
  const headerSampleY = Math.min(65, innerHeight * .15);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sections = Array.from(document.querySelectorAll('main > section[id]'), element => ({
    id: element.id, top: element.getBoundingClientRect().top + y,
  }));
  const darkSurfaces = Array.from(document.querySelectorAll('.prologue, .chapter-turn, .conclusion'), element => {
    const rect = element.getBoundingClientRect();
    const top = rect.top + y;
    let end = rect.bottom + y - headerSampleY;
    if (element.classList.contains('chapter-turn')) {
      // The solid editorial sheet slides left across the pinned film. Keep the
      // toolbar light only while the film is visible at the sampling position.
      const wipeAtHeader = 1 - headerSampleX;
      end = reducedMotion ? top + innerHeight - headerSampleY : top + (rect.height - innerHeight) * wipeAtHeader;
    }
    return {start: top - headerSampleY, end};
  });
  return {sections, darkSurfaces, sectionProbe: Math.min(innerHeight * .28, 230)};
}

function useSound() {
  const [enabled,setEnabled]=useState(false);
  const output=useRef(null);
  const change=useCallback(async on=>{
    if (on && !output.current) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      const context=new Audio(), gain=context.createGain();
      gain.gain.value=0;gain.connect(context.destination);
      const voices=[130.81,196,261.63].map((frequency,i)=>{
        const voice=context.createOscillator(), level=context.createGain();
        voice.type='sine';voice.frequency.value=frequency;level.gain.value=[.35,.18,.08][i];
        voice.connect(level);level.connect(gain);voice.start();return voice;
      });
      output.current={context,gain,voices};
    }
    const bus=output.current;
    if (bus) {
      if(on && bus.context.state==='suspended') {
        try { await bus.context.resume(); } catch { return; }
      }
      bus.gain.gain.setTargetAtTime(on && !document.hidden ? .065 : 0,bus.context.currentTime,.16);
    }
    setEnabled(on);
  },[]);
  useEffect(()=>{
    function visibility() {
      const bus=output.current;
      if (bus) bus.gain.gain.setTargetAtTime(enabled && !document.hidden ? .065 : 0,bus.context.currentTime,.12);
    }
    document.addEventListener('visibilitychange',visibility);
    return ()=>document.removeEventListener('visibilitychange',visibility);
  },[enabled]);
  useEffect(()=>()=>{output.current?.context.close().catch(()=>{});output.current=null;},[]);
  const tune=useCallback(id=>{
    const bus=output.current;if(!bus)return;
    const root={interior:146.83,exterior:164.81,organ:110,conclusion:123.47}[id]||130.81;
    bus.voices.forEach((v,i)=>v.frequency.setTargetAtTime(root*[1,1.5,2][i],bus.context.currentTime,.8));
  },[]);
  return {enabled,change,tune};
}

function Model({chapter, close}) {
  const host=useRef(null),reset=useRef(null);
  const [touched,touch]=useState(false);
  useEffect(()=>{
    let cancelled=false,dispose;
    import('./model.js').then(({mountModel})=>{
      if(cancelled)return;
      dispose=mountModel(host.current,{kind:chapter.id,poster:photo(chapter.poster),label:chapter.model});
      reset.current=dispose.reset;
    }).catch(()=>{});
    return ()=>{cancelled=true;dispose?.();reset.current=null;};
  },[chapter]);
  return <div className="model-stage">
    <div className="model-host" ref={host} style={{backgroundImage:'url('+photo(chapter.poster)+')'}} onPointerDown={()=>touch(true)} onKeyDown={()=>touch(true)}/>
    <h3>{chapter.model}</h3>
    {!touched && <span className="model-invite">Drag to look around</span>}
    <div className="model-controls"><span>{chapter.hint}</span><button onClick={close} autoFocus>[ Back to story ]</button><button onClick={()=>reset.current?.()}>[ Reset view ]</button></div>
  </div>;
}
function ChapterTitle({chapter, readingMode}) {
  const ref=useRef(null), surface=useRef(null);
  const paint=useCallback(progress=>{
    surface.current?.style.setProperty('--card', String(progress));
  },[]);
  useScene(ref,paint);
  return <div className="chapter-card-track" ref={ref}>
    <div className="chapter-title" ref={surface}>
      <span className="kicker">Chapter {chapter.number}</span>
      {!readingMode && <img className="study-drawing" src={import.meta.env.BASE_URL+'art/'+chapter.id+'-study.svg'} alt="" loading="lazy"/>}
      <Title rows={chapter.masthead}/>
      <p>{chapter.heading}</p>
    </div>
  </div>;
}

function Chapter({chapter,blocked, readingMode}) {
  const ref=useRef(null),trigger=useRef(null),turn=useRef(null),veil=useRef(null);
  const [covered,setCovered]=useState(false);
  const previousWipe=useRef(-1);
  const renderTurn=useCallback(fraction=>{
    const previous=previousWipe.current;
    if (!veil.current || fraction===previous) return;
    previousWipe.current=fraction;
    veil.current.style.setProperty('--wipe', String(fraction));
    if ((previous>.98)!==(fraction>.98)) veil.current.style.pointerEvents=fraction>.98?'auto':'none';
    if ((previous>.97)!==(fraction>.97)) setCovered(fraction>.97);
  },[]);
  useScene(turn,renderTurn);
  const [active,setActive]=useState(false),[model,setModel]=useState(false);
  const dismiss=useCallback(()=>{setModel(false);requestAnimationFrame(()=>trigger.current?.querySelector('button:last-of-type')?.focus({preventScroll:true}));},[]);
  useEffect(()=>{
    if(!ref.current)return;
    const observer=new IntersectionObserver(([entry])=>{
      const on=entry.intersectionRatio>=.35;
      setActive(on);if(!on)setModel(false);
    },{threshold:[0,.35,.65,1]});
    observer.observe(ref.current);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const key=e=>{if(e.key==='Escape' && model){e.preventDefault();dismiss();}};
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
  },[model,dismiss]);
  const cover=<><Title rows={chapter.essay}/><p>{chapter.lead}</p></>;
  return <section id={chapter.id} className="chapter" style={{'--paper':chapter.color}} aria-label={chapter.title}>
    <ChapterTitle chapter={chapter} readingMode={readingMode}/>
    {!readingMode && <div className="chapter-turn" ref={turn}><div className="turn-stage"><div className="story-frame" ref={ref} inert={covered || undefined}>
      <div className="story-slot" ref={trigger} hidden={model}><Story chapter={chapter} active={active} blocked={blocked||model||covered} openModel={()=>setModel(true)}/></div>
      {model && <Model chapter={chapter} close={dismiss}/>}
    </div><div className="essay-cover turn-veil" ref={veil}>{cover}</div></div></div>}
    <article className="essay">
      {readingMode && <div className="essay-cover">{cover}</div>}
      <figure className="panorama"><img loading="lazy" src={photo(chapter.poster)} alt={chapter.heading}/></figure>
      <div className="essay-spread"><div><h3>{chapter.heading}</h3><p>{chapter.body}</p></div><figure><img loading="lazy" src={photo(chapter.detail)} alt={chapter.id==='exterior'?'Exposed steel frame of the concert hall under construction':'View of the stage and organ'}/><figcaption>{chapter.id==='exterior'?'Structural frame · May 2001':'The stage at Walt Disney Concert Hall'}</figcaption></figure></div>
      <div className="essay-end"><p>{chapter.close}</p></div>
    </article>
  </section>;
}

export function App() {
  const [entered,setEntered]=useState(reading || Boolean(location.hash)),[modal,setModal]=useState(null);
  const [section,setSection]=useState('opening'), [lightHeader,setLightHeader]=useState(false);
  const dialog=useRef(null),focusBefore=useRef(null),destination=useRef(null);
  const layout=useRef(null),lastHeader=useRef({section:'opening',light:false});
  const hasEntered=useRef(entered);
  const sound=useSound();
  const markEntered=useCallback(()=>{
    if (hasEntered.current) return;
    hasEntered.current=true;
    setEntered(true);
  },[]);
  function enter(on){markEntered();sound.change(on);}
  useEffect(()=>{
    if (entered) return;
    const timer=setTimeout(markEntered,3200);
    return ()=>clearTimeout(timer);
  },[entered,markEntered]);
  const close=useCallback(()=>setModal(null),[]);
  function show(value) {focusBefore.current=document.activeElement;setModal(value);}
  const updateSection=useCallback(()=>{
    if (!layout.current) layout.current=measureNavigation();
    const {sections,darkSurfaces,sectionProbe}=layout.current;
    const y=window.scrollY;
    let id='opening';
    for (const section of sections) {
      if (section.top>y+sectionProbe) break;
      id=section.id;
    }
    if (id!==lastHeader.current.section) {
      lastHeader.current.section=id;
      setSection(id);
    }
    if (!dialog.current?.open) {
      const light=darkSurfaces.some(range=>y>=range.start && y<range.end);
      if (light!==lastHeader.current.light) {
        lastHeader.current.light=light;
        setLightHeader(light);
      }
    }
    if (y>30) markEntered();
  },[markEntered]);
  useEffect(()=>{
    let queued=0;
    const update=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;updateSection();});};
    const invalidate=()=>{layout.current=null;update();};
    const resize=new ResizeObserver(invalidate);
    document.querySelectorAll('main, main > section, .chapter-card-track, .chapter-turn').forEach(el=>resize.observe(el));
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change',invalidate);
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',invalidate);
    update();
    return ()=>{
      cancelAnimationFrame(queued);
      resize.disconnect();
      motion.removeEventListener('change',invalidate);
      window.removeEventListener('scroll',update);
      window.removeEventListener('resize',invalidate);
    };
  },[updateSection]);
  useEffect(()=>{sound.tune(section);},[section,sound.enabled,sound.tune]);
  function move(id){
    const node=document.getElementById(id);
    if(!node)return;
    markEntered();
    const target=(!reading && node.classList.contains('chapter') && node.querySelector('.story-frame')) || node;
    target.scrollIntoView({behavior:'instant',block:'start'});
    updateSection();
  }
  function navigate(id) {
    if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
    if (dialog.current?.open) {
      destination.current=id;
      setModal(null);
    } else {
      move(id);
    }
  }
  useEffect(()=>{
    const go=()=>{
      const id=location.hash.slice(1)||'opening';
      if (dialog.current?.open) {destination.current=id;setModal(null);}
      else move(id);
    };
    if(location.hash)go();
    window.addEventListener('popstate',go);
    return ()=>window.removeEventListener('popstate',go);
  },[]);
  const kind=modal?.kind;
  useLayoutEffect(()=>{
    const el=dialog.current;
    if(kind && !el.open) {el.showModal();document.documentElement.classList.add('has-dialog');}
    else if(!kind && el.open) {
      el.close();
      document.documentElement.classList.remove('has-dialog');
      focusBefore.current?.focus({preventScroll:true});
      if (destination.current) {move(destination.current);destination.current=null;}
    }
    return ()=>document.documentElement.classList.remove('has-dialog');
  },[kind]);
  const current=chapters.find(c=>c.id===section);
  return <>
    <header className={'topbar'+(lightHeader?' light':'')}>
      <button className="wordmark" onClick={()=>navigate('opening')} aria-label="Return to opening">Study</button>
      {current && <span className="header-chapter">Chapter {current.number}<br/>{current.title}</span>}
      <div className="tools"><button className="sound-toggle" aria-pressed={sound.enabled} onClick={()=>{markEntered();sound.change(!sound.enabled);}}>Sound <span aria-hidden="true">{sound.enabled?'●':'○'}</span> {sound.enabled?'On':'Off'}</button><button onClick={()=>show({kind:'menu'})}>[Menu]</button></div>
    </header>
    <main className={reading?'read-mode':''}>
      {reading?<section id="opening" className="reading-title"><h1>Sculpting Harmony</h1><p>A study of Walt Disney Concert Hall</p><a href="./">Interactive edition</a></section>:<><Opening onEnter={enter} entered={entered}/><Prologue/></>}
      {chapters.map(chapter=><Chapter key={chapter.id} chapter={chapter} readingMode={reading} blocked={!!modal}/>)}
      <section id="conclusion" className="conclusion"><figure><img src={photo('street')} loading="lazy" alt="The concert hall seen from across the street"/></figure><div><span className="kicker">Conclusion</span><h2>A Place to Gather</h2><p>From the sidewalk, curved steel leads you toward the entrance. Inside, the room turns everyone toward the music.</p><button onClick={()=>navigate('index')}>[ View the index ]</button></div></section>
      <section id="index"><Archive openItem={index=>show({kind:'item',index})}/></section>
    </main>
    <dialog ref={dialog} className={'layer '+(kind||'')} aria-label={kind==='menu'?'Chapters':'Collection detail'} onCancel={e=>{e.preventDefault();close();}}>
      {kind==='menu' && <Menu navigate={navigate} close={close}/>}
      {kind==='item' && <Detail index={modal.index} setIndex={index=>setModal({kind:'item',index})} close={close}/>}
    </dialog>
  </>;
}
