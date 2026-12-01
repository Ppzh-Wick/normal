import React, {useEffect, useRef, useState} from 'react';
import ExploreObject from './ExploreObject.jsx';
import {getCollection} from './li-collection.js';
import './story.css';

const filmNames = {'classroom-chapter':'classroom', 'river-chapter':'river', 'campus-chapter':'campus'};
const anchors = {'classroom-chapter':'teacher', 'river-chapter':'drawing', 'campus-chapter':'campus-story'};
const secondsPerShot = 8;
const formatTime = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2,'0');

export default function Story({chapter, language, sound, blocked, onOpen}) {
  const en = language === 'en';
  const items = getCollection(language);
  const host = useRef(null), video = useRef(null), exploreButton = useRef(null);
  const [active,setActive] = useState(false), [loaded,setLoaded] = useState(false);
  const [model,setModel] = useState(false), [transcript,setTranscript] = useState(false);
  const [covered,setCovered] = useState(false);
  const [wantsPlay,setWantsPlay] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [playing,setPlaying] = useState(false), [hidden,setHidden] = useState(document.hidden);
  const [time,setTime] = useState(0), [failed,setFailed] = useState(false);
  const queuedTime = useRef(null);
  const duration = chapter.stops.length * secondsPerShot;
  const selected = Math.min(chapter.stops.length-1,Math.floor(time/secondsPerShot));
  const shot = chapter.stops[selected];
  const art = items.find(item => item.id === shot.item);
  const first = items.find(item => item.id === chapter.stops[0].item);
  const base = import.meta.env.BASE_URL;
  useEffect(() => {
    const node = host.current;
    const visible = new IntersectionObserver(([entry])=>setActive(entry.isIntersecting && entry.intersectionRatio >= .35),{threshold:[0,.35,.65,1]});
    const preload = new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setLoaded(true);preload.disconnect();}},{rootMargin:'40% 0px'});
    const visibility = () => setHidden(document.hidden);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const preference = () => { if(motion.matches) setWantsPlay(false); };
    const onCover = event => setCovered(event.detail.covered);
    const resume = () => {setCovered(false);setWantsPlay(true);if(video.current?.ended)video.current.currentTime=0;};
    node.addEventListener('li-film-cover',onCover);
    node.addEventListener('li-resume-film',resume);
    visible.observe(node); preload.observe(node);
    document.addEventListener('visibilitychange',visibility);
    motion.addEventListener('change',preference);
    return () => {
      visible.disconnect();preload.disconnect();
      node.removeEventListener('li-film-cover',onCover);
      node.removeEventListener('li-resume-film',resume);
      document.removeEventListener('visibilitychange',visibility);
      motion.removeEventListener('change',preference);
    };
  },[]);
  const canPlay = active && !covered && !blocked && !model && !transcript && !hidden;
  useEffect(() => {
    const media=video.current;
    if(!media || !loaded || failed) return;
    if(!canPlay || !wantsPlay){media.pause();return;}
    let valid=true;
    media.play().catch(err=>{if(valid && err.name!=='AbortError')setWantsPlay(false);});
    return ()=>{valid=false;};
  },[canPlay,wantsPlay,loaded,failed]);

  function seek(value) {
    const t=Math.max(0,Math.min(value,duration));
    setTime(t);
    if(failed)return;
    if(video.current?.readyState>=1) video.current.currentTime=t;
    else {queuedTime.current=t;setLoaded(true);}
  }
  function closeModel() {
    setModel(false);
    requestAnimationFrame(()=>exploreButton.current?.focus({preventScroll:true}));
  }
  const playLabel=playing?(en?'Pause':'暂停'):(en?'Play':'播放');
  return <section ref={host} id={anchors[chapter.id]} className="li-film" data-header-tone="dark" aria-label={en?'Chapter film':'章节影像'}>
    <div className="li-film-player" hidden={model}>
      {failed ? <img className="li-film-image" alt={art?.alt} src={base+'li/'+art.file}/> :
        <video className="li-film-video" ref={video} playsInline muted={!sound} preload="metadata" disablePictureInPicture
          poster={base+'li/'+first.file} src={loaded?base+'film/'+filmNames[chapter.id]+'.mp4':undefined}
          aria-label={chapter.title}
          onLoadedMetadata={()=>{if(queuedTime.current!==null){video.current.currentTime=queuedTime.current;queuedTime.current=null;}}}
          onTimeUpdate={e=>setTime(e.currentTarget.currentTime)} onPlay={()=>setPlaying(true)}
          onPause={()=>setPlaying(false)} onEnded={()=>{setPlaying(false);setWantsPlay(false);}}
          onError={()=>{setFailed(true);setPlaying(false);}}/>}
      <div className="li-film-controls">
        <div className="li-film-caption"><button type="button" onClick={()=>onOpen(art.id)} aria-label={(en?'Open object: ':'查看展品：')+art.title}>{art.title}</button><p>{shot.caption}</p></div>
        <div className="li-film-transport" aria-label={en?'Film controls':'播放控制'}>
          {!failed && <button type="button" className="li-film-play" aria-label={playLabel} onClick={()=>{
            if(!playing && time>=duration-.15) seek(0);
            if(playing){video.current.pause();setWantsPlay(false);}
            else {setWantsPlay(true);if(canPlay)video.current.play().catch(()=>setWantsPlay(false));}
          }}>{playing?'Ⅱ':'▶'}</button>}
          <div className="li-film-timeline">
            <div className="li-film-cues">{chapter.stops.map((stop,i)=><button key={stop.item} type="button" aria-current={i===selected?'step':undefined}
              aria-label={(en?'Go to shot ':'跳到镜头 ')+(i+1)+' · '+stop.caption} onClick={()=>seek(i*secondsPerShot)}>{String(i+1).padStart(2,'0')}</button>)}</div>
            {!failed && <input aria-label={en?'Seek film':'影像进度'} type="range" min="0" max={duration} step=".1" value={time} onChange={e=>seek(Number(e.target.value))}/>}
            <small>{formatTime(time)} / {formatTime(duration)}</small>
          </div>
        </div>
        <div className="li-film-actions"><button type="button" onClick={()=>setTranscript(true)}>{en?'[Transcript]':'[影像文字]'}</button>
          <button ref={exploreButton} type="button" onClick={()=>setModel(true)}>{en?'[Explore the model]':'[探索模型]'}</button></div>
      </div>
      {transcript && <FilmTranscript chapter={chapter} language={language} onClose={()=>setTranscript(false)} onSeek={i=>{seek(i*secondsPerShot);setTranscript(false);}}/>}
    </div>
    {model && <ExploreObject chapterId={chapter.id} language={language} onOpen={onOpen} onClose={closeModel}/>}
  </section>;
}

function FilmTranscript({chapter,language,onClose,onSeek}) {
  const ref=useRef(null),en=language==='en';
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close();},[]);
  return <dialog className="li-film-script" ref={ref} aria-label={en?'Film transcript':'影像文字'} onCancel={e=>{e.preventDefault();onClose();}}>
    <button className="li-script-close" onClick={onClose} autoFocus>{en?'[Close]':'[关闭]'}</button>
    <h2>{chapter.title}</h2><p>{en?'Film transcript':'影像文字'}</p>
    <ol>{chapter.stops.map((s,i)=><li key={s.item}><button onClick={()=>onSeek(i)}><time>{formatTime(i*secondsPerShot)}</time><span>{s.caption}</span></button></li>)}</ol>
  </dialog>;
}
