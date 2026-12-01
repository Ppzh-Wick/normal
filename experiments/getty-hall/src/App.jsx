import React, {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import Opening from './Opening.jsx';
import Bookends from './Bookends.jsx';
import LongChapter from './LongChapters.jsx';
import {getArchiveFilm, getChapters} from './li-chapters.js';
import Story from './Story.jsx';
import PaperLesson from './PaperLesson.jsx';
import ExhibitIndex from './ExhibitIndex.jsx';
import Archive from './Archive.jsx';
import RelationshipAtlas from './RelationshipAtlas.jsx';
import LifeTimeline from './LifeTimeline.jsx';
import useExhibitionScroll from './useExhibitionScroll.js';
import './exhibition.css';

const base=import.meta.env.BASE_URL;
const labels={
  zh:{name:'李承三',start:'封面',intro:'序章',end:'尾声',index:'展品索引',menu:'目录',close:'关闭',sources:'图像与制作',read:'阅读版',interactive:'互动版',sound:'声音',on:'开',off:'关',withSound:'有声进入',silent:'静音进入',top:'回到开头'},
  en:{name:'Li Chengsan',start:'Cover',intro:'Introduction',end:'Epilogue',index:'Collection index',menu:'Contents',close:'Close',sources:'Credits',read:'Reading edition',interactive:'Interactive edition',sound:'Sound',on:'on',off:'off',withSound:'Enter with sound',silent:'Enter quietly',top:'Back to the opening'},
};
const legacy = {
  portrait:'people-chapter', prologue:'people-chapter', intro:'people-chapter',
  interior:'campus-chapter', 'classroom-chapter':'campus-chapter', teacher:'classroom',
  exterior:'life-chapter', 'river-chapter':'life-chapter', drawing:'life-timeline',
  organ:'campus-chapter', conclusion:'memory-chapter',
  'classroom-chapter-essay':'campus-chapter-essay', 'river-chapter-essay':'life-chapter-essay',
};
const readingMarks='.lc-passage h3, .lc-passage p, .li-index-entry';
function visiblePassage(id){
  const nodes=document.getElementById(id)?.querySelectorAll(readingMarks);
  if(!nodes?.length)return null;
  const line=innerHeight*.22;
  let mark=null,best=Infinity;
  nodes.forEach((node,index)=>{
    const rect=node.getBoundingClientRect();
    if(rect.bottom<=0 || rect.top>=innerHeight)return;
    const distance=Math.abs(rect.top-line);
    if(distance<best){mark={id,index,top:rect.top};best=distance;}
  });
  return mark;
}
function locationSettings(){
  const q=new URLSearchParams(location.search);
  return {language:q.get('lang')==='en'?'en':'zh',reading:q.get('reading')==='1'};
}
function moveTo(id,record=true){
  id=legacy[id]||id;
  const node=document.getElementById(id);
  if(!node)return;
  const appendix=node.closest('.ex-index-appendix');
  if(appendix) appendix.open=true;
  if(record&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
  const runway=node.closest('.lc-film-holder')?.closest('.lc-story-track');
  if(runway && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const fullScene = runway.querySelector('.lc-scene-hold')?.offsetTop ?? innerHeight;
    window.scrollTo({top:scrollY + runway.getBoundingClientRect().top + fullScene + 1, behavior:'instant'});
  }else node.scrollIntoView({block:'start',behavior:'instant'});
  node.setAttribute('tabindex','-1');node.focus({preventScroll:true});
  // WebKit can retain the end of a sticky track after a backward fragment jump.
  const title = node.matches('.lc-chapter') && node.querySelector('.lc-title-card');
  if (title && Math.abs(title.getBoundingClientRect().top-node.getBoundingClientRect().top)>1) {
    title.style.position='relative';
    title.getBoundingClientRect();
    title.style.removeProperty('position');
  }
}

function Navigation({language,reading,entries,current,onClose,onNavigate,onLanguage,onReading,onCredits}){
  const l=labels[language],dialog=useRef(null);
  useLayoutEffect(()=>{const d=dialog.current;d.showModal();return()=>d.close();},[]);
  return <dialog ref={dialog} className="ex-contents" aria-labelledby="contents-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <div className="ex-contents-sheet">
      <div className="ex-contents-top">
        <button onClick={onReading}>[{reading?l.interactive:l.read}]</button>
        <div className="ex-language" aria-label={language==='en'?'Language':'语言'}>{[['zh','中文'],['en','English']].map(([code,label])=><button key={code}
          aria-pressed={language===code} lang={code} onClick={()=>onLanguage(code)}>{label}</button>)}</div>
        <button onClick={onCredits}>[{l.sources}]</button><button onClick={onClose} autoFocus>[{l.close}]</button>
      </div>
      <nav aria-label={language==='en'?'Exhibition chapters':'展览章节'}>
        {entries.filter(x=>x.number).map(e=><a key={e.id} href={'#'+e.id} aria-current={current===e.id?'location':undefined}
          onClick={event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();onNavigate(e.id);}}>{e.text}{e.number&&<small>{e.number}</small>}</a>)}
      </nav><div className="ex-contents-secondary"><button onClick={()=>onNavigate('index')}>[{l.index}]</button></div><h2 id="contents-title">{l.menu}</h2>
    </div>
  </dialog>;
}
function Credits({language,onClose}){
  const en=language==='en', ref=useRef(null);
  useLayoutEffect(()=>{const d=ref.current;d.showModal();return()=>d.close();},[]);
  return <dialog className="ex-credits" ref={ref} aria-labelledby="credits-title" onCancel={e=>{e.preventDefault();onClose();}}>
    <button autoFocus className="ex-credits-close" onClick={onClose}>[{labels[language].close}]</button>
    <h2 id="credits-title">{labels[language].sources}</h2>
    <dl><div><dt>{en?'Photographs and testimony':'照片与回忆'}</dt><dd><a href="https://www.cdut.edu.cn/info/1061/22207.htm" target="_blank" rel="noreferrer">{en?'Chengdu University of Technology · Profile of Li Chengsan':'成都理工大学《攀登志》李承三人物专文'}</a></dd></div>
      <div><dt>{en?'University history':'校史档案'}</dt><dd><a href="https://xsg.cdut.edu.cn/info/1007/1073.htm" target="_blank" rel="noreferrer">{en?'CDUT Online Museum of University History':'成都理工大学网络校史馆'}</a></dd></div>
      <div><dt>{en?'Drawings and publications':'手绘图与出版物'}</dt><dd>{en?'The collection links each illustrated item to its published source or digitized volume.':'展品查看器逐件标明图版出处、出版物或扫描本。'}</dd></div>
      <div><dt>{en?'Films, models and sound':'影像、模型与声音'}</dt><dd>{en?'The chapter films combine historical photographs and drawings with a new score. The teaching models are exhibition reconstructions.':'章节短片由历史照片和图版剪辑而成，配以本展编写的音乐。可转动的模型是本展制作的教学示意。'}</dd></div>
      <div><dt>{en?'Interaction reference':'交互设计参考'}</dt><dd><a href="https://gehry.getty.edu/" target="_blank" rel="noreferrer">Getty · Sculpting Harmony</a></dd></div>
    </dl>
  </dialog>;
}
function ReadingFilm({chapter,language,onOpen}) {
  const en=language==='en';
  const anchor={'classroom-chapter':'teacher','river-chapter':'drawing','campus-chapter':'campus-story'}[chapter.id];
  return <section className="ex-reading-film" id={anchor} data-header-tone="dark"><h3>{en?'Film transcript':'影像文字'}</h3>
    <ol>{chapter.stops.map(s=><li key={s.item}><button onClick={()=>onOpen(s.item)}>{s.caption}</button></li>)}</ol>
  </section>;
}

function ArchiveFilmButton({kind, language, sound, blocked, onOpen}) {
  const [open,setOpen]=useState(false);
  const ref=useRef(null), trigger=useRef(null);
  const film=getArchiveFilm(kind,language);
  useLayoutEffect(()=>{
    if(!open)return;
    const dialog=ref.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[open]);
  function close(){
    setOpen(false);
    requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));
  }
  const en=language==='en';
  return <>
    <button ref={trigger} className="lc-archive-film-link" aria-haspopup="dialog" onClick={()=>setOpen(true)}>
      [{en?'Watch':'观看'} · {film.title}]
    </button>
    {open && <dialog ref={ref} className="ex-film-dialog" data-lenis-prevent="" aria-label={film.title}
      onCancel={event=>{
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}>
      <Story chapter={film} language={language} sound={sound} blocked={blocked} onOpen={onOpen}/>
      <button type="button" className="ex-film-dialog-close" onClick={close}>[{en?'Back to chapter':'返回本章'}]</button>
    </dialog>}
  </>;
}

export function App(){
  const [{language,reading},setSettings]=useState(locationSettings);
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [overlay,setOverlay]=useState(null), [sound,setSound]=useState(false),[chosen,setChosen]=useState(false);
  const [position,setPosition]=useState({id:'opening',dark:false,toolsDark:false,film:false});
  const pending=useRef(null),origin=useRef(null),oldOverlay=useRef(null),ambience=useRef(null),meter=useRef(null);
  const passage=useRef(null), menuAnchor=useRef(null);
  const [anchorVersion,refreshPosition]=useState(0);
  const l=labels[language], en=language==='en', chapters=getChapters(language);
  const entries=chapters.map(c=>({id:c.id,text:c.title,number:c.number}));
  useExhibitionScroll(!reading && !reduced && !overlay);

  const show=useCallback(id=>{
    origin.current=document.activeElement;
    if(id==='menu'){
      // Capture the section before the modal covers it. The sticky chapter
      // label alone cannot distinguish the atlas or timeline from its essay.
      const content=document.elementFromPoint(innerWidth/2,Math.min(70,innerHeight*.1));
      menuAnchor.current=content?.closest('main section[id], main header[id], main details[id]')?.id || null;
    }
    setOverlay(id);
  },[]);
  const close=useCallback(()=>setOverlay(null),[]);
  function navigate(id){
    if(overlay){pending.current=id;setOverlay(null);}
    else moveTo(id);
  }
  useLayoutEffect(()=>{
    if(oldOverlay.current&&!overlay){
      if(pending.current){moveTo(pending.current);pending.current=null;}
      else origin.current?.focus({preventScroll:true});
    }
    oldOverlay.current=overlay;
  },[overlay]);
  function setOption(nextLanguage,nextReading){
    if(nextLanguage===language && nextReading===reading)return;
    const url=new URL(location.href);
    if(nextLanguage==='en')url.searchParams.set('lang','en');else url.searchParams.delete('lang');
    if(nextReading)url.searchParams.set('reading','1');else url.searchParams.delete('reading');
    const anchor=menuAnchor.current || position.id;
    url.hash=anchor;
    history.replaceState(null,'',url);
    passage.current=visiblePassage(anchor);
    setSettings({language:nextLanguage,reading:nextReading});
    if(nextReading!==reading){pending.current=passage.current?null:anchor;setOverlay(null);}
  }
  useLayoutEffect(()=>{
    document.documentElement.lang=en?'en':'zh-CN';
    document.documentElement.classList.toggle('li-reading',reading);
    document.title=en?'Li Chengsan · Chengdu University of Technology':'李承三 · 成都理工大学校庆人物展';
    const mark=passage.current;
    if(mark){
      const node=document.getElementById(mark.id)?.querySelectorAll(readingMarks)[mark.index];
      if(node)window.scrollBy({top:node.getBoundingClientRect().top-mark.top,behavior:'instant'});
      passage.current=null;
    }
  },[en,reading]);
  useLayoutEffect(()=>{
    const initial=location.hash.slice(1);
    if(initial)moveTo(initial,false);
    const sync=()=>{
      const settings=locationSettings();setSettings(settings);setOverlay(null);refreshPosition(x=>x+1);
    };
    window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);
    const pref=matchMedia('(prefers-reduced-motion: reduce)');
    const change=()=>setReduced(pref.matches);pref.addEventListener('change',change);
    return()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync);pref.removeEventListener('change',change);};
  },[]);
  useLayoutEffect(()=>{if(anchorVersion)moveTo(location.hash.slice(1)||'opening',false);},[anchorVersion]);

  useEffect(()=>{
    const nodes=Array.from(document.querySelectorAll('main > section[id], main > details[id]'));
    let offsets=[],frame=0,last='';
    const paint=()=>{
      frame=0;if(document.querySelector('dialog[open]'))return;
      const line=window.scrollY+24;
      let i=0;while(i+1<offsets.length&&offsets[i+1]<=line)i++;
      const id=nodes[i]?.id||'opening';
      const layerAt=x=>document.elementFromPoint(innerWidth*x,60);
      const isDark=element=>element?.closest('[data-header-tone]')?.dataset.headerTone==='dark';
      const layer=layerAt(.5);
      // The left wordmark can still be over the black film while the menu
      // already lies on the incoming colored sheet.
      const dark=isDark(layerAt(.025));
      const toolsDark=isDark(layerAt(.95));
      const film=!!layer?.closest('.li-film');
      const paper=layer?.closest('.li-exhibit-index')?'#fff':'';
      const next=id+dark+toolsDark+film+paper;
      if(next!==last){last=next;setPosition({id,dark,toolsDark,film,paper});}
      if(meter.current){const span=document.documentElement.scrollHeight-innerHeight;meter.current.style.setProperty('--chapter-progress',Math.max(0,Math.min(1,scrollY/Math.max(1,span))));}
    };
    const queue=()=>{if(!frame)frame=requestAnimationFrame(paint);};
    const measure=()=>{offsets=nodes.map(n=>n.getBoundingClientRect().top+scrollY);queue();};
    const observer=new ResizeObserver(measure);nodes.forEach(n=>observer.observe(n));measure();
    window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',measure);
    return()=>{observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('scroll',queue);window.removeEventListener('resize',measure);};
  },[chapters,reading,overlay]);

  useEffect(()=>{
    const media=ambience.current;
    function update(){
      const filmPlaying=Array.from(document.querySelectorAll('.li-film-video')).some(v=>!v.paused && !v.ended && !v.muted);
      if(sound && !position.film && !filmPlaying && !document.hidden && !overlay && !reading){media.volume=.43;media.play().catch(()=>{});}
      else media.pause();
    }
    const onFilmChange=e=>{if(e.target instanceof HTMLVideoElement)update();};
    update();document.addEventListener('visibilitychange',update);
    for(const event of ['play','pause','ended','volumechange'])document.addEventListener(event,onFilmChange,true);
    return()=>{
      document.removeEventListener('visibilitychange',update);
      for(const event of ['play','pause','ended','volumechange'])document.removeEventListener(event,onFilmChange,true);
    };
  },[sound,position.film,overlay,reading]);
  function chooseAudio(on,enter=false){
    setChosen(true);setSound(on);
    if(on&&!position.film&&!reading){ambience.current.volume=.43;ambience.current.play().catch(()=>{});}
    if(enter)document.getElementById('opening')?.dispatchEvent(new Event('li-replay-opening'));
  }
  const chapter=chapters.find(c=>c.id===position.id);
  return <>
    <audio ref={ambience} src={base+'film/ambience.m4a'} preload="none" loop/>
    <a className="ex-skip" href="#people-chapter">{en?'Skip to biography':'跳到人物介绍'}</a>
    <header className={'ex-bar'+(position.dark?' on-dark':'')+(position.paper?' on-paper':'')} style={{backgroundColor:position.paper}}>
      {position.id!=='opening'&&<a className="ex-wordmark" href="#opening">{l.name}</a>}
      {chapter&&<span className="ex-chapter-name">{en?'CHAPTER':'章节'} {chapter.number}<br/>{chapter.title}</span>}
      <div className={'ex-tools'+(position.toolsDark?' on-dark':'')}>
        {!reading&&(position.id==='opening'&&!chosen?<><button onClick={()=>chooseAudio(true,true)}>{l.withSound}</button><button onClick={()=>chooseAudio(false,true)}>{l.silent}</button></>:
        <button aria-pressed={sound} onClick={()=>chooseAudio(!sound)}>{l.sound} {sound?'●':'○'} {sound?l.on:l.off}</button>)}
        <button className="ex-menu-button" onClick={()=>show('menu')} aria-haspopup="dialog">[{l.menu}]</button>
      </div>
    </header>
    {!reading&&<div className={'ex-progress'+(position.dark?' on-dark':'')} ref={meter} aria-hidden="true"/>}
    <main>
      <Opening language={language} reading={reading}/>
      {chapters.map(c=>{
        const campus=c.id==='campus-chapter';
        let scene;
        if(c.id==='people-chapter') scene=<RelationshipAtlas language={language}/>;
        else if(c.id==='life-chapter') scene=<LifeTimeline language={language} reading={reading} sound={sound} onSoundChange={setSound} blocked={!!overlay}/>;
        else if(campus) scene=reading?<ReadingFilm chapter={c} language={language} onOpen={show}/>:
          <Story chapter={c} language={language} sound={sound} blocked={!!overlay} onOpen={show}/>;
        else scene=<Bookends ending embedded language={language} reading={reading||reduced} onOpen={show}/>;
        const extraKind=campus?'classroom':c.id==='life-chapter'?'river':null;
        return <LongChapter key={c.id} chapter={c} language={language} reading={reading} onOpen={show}
          afterStory={extraKind&&<>
            {campus&&<PaperLesson language={language} still={reading || reduced} onNext={()=>show('model')}/>}
            <ArchiveFilmButton kind={extraKind} language={language} sound={sound} blocked={!!overlay} onOpen={show}/>
          </>}>
          {scene}
        </LongChapter>;
      })}
      <details id="collection" className="ex-index-appendix">
        <summary>{l.index}</summary>
        <ExhibitIndex onOpen={show} language={language}/>
      </details>
    </main>
    <footer className="ex-footer" data-header-tone="dark"><span>{en?'Chengdu University of Technology':'成都理工大学'}</span>
      <button onClick={()=>show('credits')}>[{l.sources}]</button><a href="#opening">[{l.top}]</a></footer>
    {overlay==='menu'&&<Navigation language={language} reading={reading} entries={entries} current={position.id} onClose={close}
      onNavigate={navigate} onLanguage={lng=>setOption(lng,reading)} onReading={()=>setOption(language,!reading)} onCredits={()=>setOverlay('credits')}/>}
    {overlay==='credits'&&<Credits language={language} onClose={close}/>}
    {overlay&&!['menu','credits'].includes(overlay)&&<Archive initialId={overlay} language={language} onClose={close}/>}
  </>;
}
