import React, {useLayoutEffect, useRef, useState} from 'react';
import {getCollection} from './li-collection.js';
import './bookend-media.css';

const base=import.meta.env.BASE_URL+'li/';
const framesPerSecond=24;
const prologue=[
  {id:'portrait',zh:['李承三','1899年5月，李承三出生在河北涉县郭口村。后来，他去山间调查地层，到大学给年轻人上课。这张照片摄于1951年的重庆。'],en:['Li Chengsan','Born in May 1899 in Guokou village, She County, Hebei, Li Chengsan went on to study rocks in the field and teach geology at university. This portrait was taken in Chongqing in 1951.']},
  {id:'field',zh:['在野外','一段河岸、一处台地，都可以成为问题的起点。他走进山里观察，把河流的转折和两岸的地形留在纸上。'],en:['In the field','A riverbank or a terrace could be the start of a question. In the field Li observed the bends of rivers and the shape of the land on either side, and recorded them on paper.']},
  {id:'campus',zh:['来到成都','1956年，李承三从重庆大学来到新成立的成都地质勘探学院，成为首批教师之一。今天，这所学校叫成都理工大学。'],en:['Coming to Chengdu','In 1956 Li left Chongqing University to join the first teachers at the new Chengdu College of Geological Exploration. The institution is now Chengdu University of Technology.']},
];
const epilogue=[
  {id:'students',zh:['学生记得','学生留下的照片让我们看见李承三身旁的人。课堂上的一叠纸、野外实习中一封催问进展的信，也留在他们的记忆里。'],en:['What students remember','Photographs show the people who studied with Li. Their memories preserve a stack of paper in class and a letter asking how their fieldwork was progressing.']},
  {id:'pavilion',zh:['承三亭','今天，成都理工大学校园里仍有一座以李承三命名的亭子。走到这里，可以再看一眼他画过的河岸，也可以回到他和学生们站在一起的那张照片。'],en:['Chengsan Pavilion','A pavilion on the Chengdu University of Technology campus bears Li’s name. From here you can return to a riverbank he drew or a photograph of him standing with his students.']},
];

export default function Bookends({ending=false,embedded=false,language,reading,onOpen,onNavigate}) {
  const scenes=ending?epilogue:prologue;
  const [index,setIndex]=useState(0);
  const track=useRef(null),surface=useRef(null),media=useRef(null);
  const en=language==='en';
  const collection=getCollection(language);
  useLayoutEffect(()=>{
    if(reading)return;
    const node=track.current,stage=surface.current,video=media.current;
    const photo=video.parentElement;
    const runway=embedded?node.closest('.lc-story-track'):node;
    let frame=0,near=false,requested=false,failed=false,fraction=0,visibleFrame=-1;
    let heights=[];
    // Each photograph fits uncropped in the MP4. Match its height to the original print.
    const ratios=scenes.map(({id})=>{
      const item=getCollection().find(entry=>entry.id===id);
      return item.width/item.height;
    });
    function measure(){
      const width=photo.clientWidth,maxHeight=photo.querySelector('img').offsetHeight;
      heights=ratios.map(ratio=>Math.min(maxHeight,width/ratio));
      queue();
    }
    function seek() {
      if(!near || failed || video.readyState<1 || !Number.isFinite(video.duration))return;
      const count=Math.round(video.duration*framesPerSecond);
      const target=Math.max(0,Math.min(count-1,Math.floor(fraction*count)));
      // Keep native seeking serial; each completion picks up the newest scroll position.
      if(Math.abs(target-visibleFrame)>framesPerSecond*.45)photo.removeAttribute('data-film-ready');
      if(video.seeking)return;
      if(Math.abs(video.currentTime-target/framesPerSecond)>.4/framesPerSecond){
        video.currentTime=target/framesPerSecond;
      }else if(video.readyState>=2){
        visibleFrame=target;
        photo.setAttribute('data-film-ready','');
      }
    }
    function mediaFailed(){
      failed=true;
      photo.removeAttribute('data-film-ready');
    }
    function paint(){
      frame=0;if(!near)return;
      const rect=runway.getBoundingClientRect();
      const distance=embedded?-rect.top-stage.offsetHeight*.8:-rect.top;
      const length=embedded?stage.offsetHeight*1.7:rect.height-stage.offsetHeight;
      fraction=Math.max(0,Math.min(1,distance/Math.max(1,length)));
      const location=fraction*scenes.length;
      const shot=Math.min(scenes.length-1,Math.floor(location));
      const pass=Math.min(1,location-shot);
      const blend=shot===scenes.length-1?0:Math.min(1,Math.max(0,(pass-.7)/.3));
      const height=heights[shot]*(1-blend)+heights[Math.min(scenes.length-1,shot+1)]*blend;
      video.style.setProperty('--photo-height',height+'px');
      stage.style.setProperty('--pass',String(pass));
      stage.style.setProperty('--blend',String(blend));
      setIndex(current=>current===shot?current:shot);
      if(!requested && !failed){
        requested=true;
        video.preload='auto';
        video.src=import.meta.env.BASE_URL+'film/'+(ending?'epilogue':'prologue')+'-scrub.mp4';
      }
      seek();
    }
    const queue=()=>{if(near&&!frame)frame=requestAnimationFrame(paint);};
    const observer=new IntersectionObserver(([r])=>{near=r.isIntersecting;if(near)queue();});
    observer.observe(node);
    video.addEventListener('loadedmetadata',seek);
    video.addEventListener('loadeddata',seek);
    video.addEventListener('seeked',seek);
    video.addEventListener('error',mediaFailed);
    const size=new ResizeObserver(measure);size.observe(node);size.observe(stage);size.observe(photo);measure();
    window.addEventListener('scroll',queue,{passive:true});
    return()=>{
      observer.disconnect();size.disconnect();window.removeEventListener('scroll',queue);cancelAnimationFrame(frame);
      video.removeEventListener('loadedmetadata',seek);video.removeEventListener('loadeddata',seek);
      video.removeEventListener('seeked',seek);video.removeEventListener('error',mediaFailed);
      if(requested){video.removeAttribute('src');video.load();}
    };
  },[reading,scenes,ending,embedded]);
  const frame=(scene,isFinal,nextScene)=>{
    const [heading,body]=scene[language];
    const exhibit=collection.find(x=>x.id===scene.id);
    const incoming=nextScene && collection.find(x=>x.id===nextScene.id);
    return <div key={reading?scene.id:'sequence'} className="ex-bookend-page">
      <button className="ex-bookend-photo" onClick={()=>onOpen(scene.id)} aria-label={(en?'View ':'查看')+exhibit.title}>
        <img width={exhibit.width} height={exhibit.height} loading="lazy" src={base+exhibit.file} alt={exhibit.alt}/>
        {incoming && <img className="ex-bookend-incoming" width={incoming.width} height={incoming.height} loading="lazy" src={base+incoming.file} alt="" aria-hidden="true"/>}
        {!reading&&<video key="scrub" ref={media} className="ex-bookend-film" muted playsInline preload="none" disablePictureInPicture aria-hidden="true"/>}
      </button>
      <div className="ex-bookend-copy">{!embedded && <span className="ex-bookend-tag">{ending?(en?'Epilogue':'尾声'):(en?'Prologue':'序章')}</span>}
        <h2>{heading}</h2><p>{body}</p>
        {isFinal && !embedded && <button className="ex-index-link" onClick={()=>onNavigate('index')}>{en?'[View the collection]':'[查看全部展品]'}</button>}
      </div>
    </div>;
  };
  return <section id={embedded?'memory-sequence':ending?'conclusion':'portrait'} ref={track} className={'ex-bookend '+(ending?'ex-ending ':'')+(reading?'ex-bookend-flat ':'')+(embedded?'ex-memory-sequence':'')}
    style={{'--spreads':scenes.length}} data-header-tone={ending?'dark':'light'} aria-label={embedded?(en?'Photographs of remembrance':'老照片与承三亭'):ending?(en?'Epilogue':'尾声'):(en?'Introduction':'序章')}>
    {reading?scenes.map((scene,i)=>frame(scene,ending && i===scenes.length-1)):
    <div className="ex-bookend-sticky" ref={surface}>
      {frame(scenes[index],ending && index===scenes.length-1,scenes[index+1])}
      <div className="ex-spread-control" aria-label={en?'Sequence':'场景'}>
        {scenes.map((s,i)=><button key={s.id} aria-current={index===i?'step':undefined}
          aria-label={(en?'View ':'查看')+s[language][0]} onClick={()=>{
            const root=embedded?track.current.closest('.lc-story-track'):track.current;
            const r=root.getBoundingClientRect(),h=surface.current.offsetHeight;
            const start=embedded?h*.8:0, travel=embedded?h*1.7:r.height-h;
            window.scrollTo({top:r.top+window.scrollY+start+travel*((i+.15)/scenes.length),behavior:'instant'});
          }}>{String(i+1).padStart(2,'0')}</button>)}
      </div>
    </div>}
  </section>;
}
