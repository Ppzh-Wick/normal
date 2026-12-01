import React, {useEffect, useId, useLayoutEffect, useMemo, useRef, useState} from 'react';
import relationships from './relationships.json';
import {relationshipEnglish} from './relationship-english.js';
import './relationship-atlas.css';

const groups = [
  ['all', '全图', 'All connections'], ['people', '人物往来', 'People'], ['institutions', '求学任教', 'Institutions'],
  ['research', '山川考察', 'Fieldwork'], ['works', '成果与建设', 'Publications & programmes'],
];
const base = import.meta.env.BASE_URL;
const portrait = base + 'li/portrait-1951.jpg';
const mediaPath = file => base + 'relations/' + file;

function wordsOf(node, en) {
  if (en) return relationshipEnglish[node.id];
  return [node.name, node.relation, node.relationSummary];
}

function splitLabel(node, en) {
  const name = wordsOf(node, en)[0];
  if (en) {
    const lines = [''];
    for (const word of name.split(' ')) {
      const i = lines.length - 1;
      if (lines[i] && lines[i].length + word.length > 14) lines.push(word);
      else lines[i] = [lines[i], word].filter(Boolean).join(' ');
    }
    return lines;
  }
  if (node.id === 'tectonics-textbook') return ['构造地质教材'];
  if (name.length <= 7) return [name];
  return [name.slice(0, 4), name.slice(4)];
}

function arrange(nodes, category, en, aspect) {
  // Fixed drawing units keep type and photographic roundels at the same scale.
  // Use the available aspect ratio for the orbits, including the narrower detail view.
  const height = category === 'all' ? 750 : 545;
  const width = Math.max(height * 1.25, Math.min(height * aspect, 2100));
  const rx = width * .40, ry = height * .36;
  const twoRings = category === 'all';
  const innerRx = twoRings ? rx * .61 : rx;
  const innerRy = twoRings ? ry * .60 : ry;
  const graph = nodes.map(node => {
    const inner = twoRings && node.category === 'people';
    const ring = twoRings ? nodes.filter(peer => (peer.category === 'people') === inner) : nodes;
    const index = ring.indexOf(node);
    const start = ring.length === 2 ? Math.PI : -Math.PI / 2;
    const angle = start + ((twoRings && !inner ? .5 : 0) + index) * Math.PI * 2 / ring.length;
    const x = Math.cos(angle) * (inner ? innerRx : rx);
    const y = Math.sin(angle) * (inner ? innerRy : ry);
    return {node, x, y, angle, r: twoRings ? (inner ? 30 : 17) : 29,
      size: twoRings ? 17 : 20, lines: splitLabel(node, en)};
  });
  const coreRadius = category === 'all' ? 52 : 55;
  const boxes = [{x:-78,y:coreRadius+6,w:156,h:39}];
  const circles = [{x:0,y:0,r:coreRadius+5}, ...graph.map(g=>({...g,r:g.r+5}))];
  const overlap = (a,b) => Math.max(0, Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)) *
    Math.max(0, Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
  for (const n of graph) {
    const w = Math.max(...n.lines.map(l=>l.length)) * n.size * (en ? .65 : 1.03) + 7;
    const h = n.lines.length * (n.size+3) + 5;
    const vertical = n.y < 0 ? -1 : 1, horizontal = n.x < 0 ? -1 : 1;
    const candidates = [];
    for (const gap of [7, 17, 29]) {
      const d = n.r + gap;
      for (const sign of [vertical, -vertical]) {
        for (const dx of [0, -w*.35, w*.35]) candidates.push({x:n.x-w/2+dx,y:sign<0?n.y-d-h:n.y+d,w,h});
      }
      for (const sign of [horizontal, -horizontal]) {
        candidates.push({x:sign<0?n.x-d-w:n.x+d,y:n.y-h/2,w,h});
      }
    }
    const penalty = b => boxes.reduce((sum,box)=>sum+overlap(b,box),0) +
      circles.reduce((sum,c)=>sum+Math.max(0,c.r-Math.hypot(Math.max(b.x-c.x,0,c.x-b.x-b.w),Math.max(b.y-c.y,0,c.y-b.y-b.h)))**2,0);
    const cost = Math.min(...candidates.map(penalty));
    const best = candidates.find(b=>penalty(b)===cost);
    boxes.push(best);
    n.labelX = best.x + w/2;
    n.labelY = best.y + n.size;
  }
  return {graph, rx, ry, innerRx, innerRy, coreRadius};
}

// Anchor the label to the part of its spoke between Li and the first orbit.
function positionOnSpoke({x,y}, rx, ry, ink, obstacles) {
  const radius = Math.hypot(x/rx, y/ry);
  const endX = x/radius, endY = y/radius;
  const preferred = .66;
  // Use the full font size wherever it fits. Long English captions can need
  // a smaller size when the open detail panel leaves a narrow drawing.
  for (const scale of [1,.95,.9,.85,.8,.75,.7,.65,.6]) {
    const width = ink.width*scale, height = ink.height*scale;
    let best, bestScore = Infinity;
    for (let step = 18; step <= 96; step += 2) {
      const t = step/100;
      const anchorX = t*endX, anchorY = t*endY;
      for (const ax of [.5,.25,.75,.03,.97]) for (const ay of [.5,.25,.75,.03,.97]) {
        const score = Math.abs(t-preferred)*100 + Math.hypot(width*(ax-.5),height*(ay-.5));
        if (score>=bestScore) continue;
        const left = anchorX - width*ax, top = anchorY - height*ay;
        const right = left+width, bottom = top+height;
        const farX = Math.max(Math.abs(left),Math.abs(right))+2;
        const farY = Math.max(Math.abs(top),Math.abs(bottom))+2;
        if ((farX/rx)**2 + (farY/ry)**2 > 1) continue;
        if (obstacles.some(b=>right+2>b.x && left-2<b.x+b.width &&
          bottom+2>b.y && top-2<b.y+b.height)) continue;
        best = {left,top,scale};
        if (score===0) return best;
        bestScore = score;
      }
    }
    if (best) return best;
  }
  const scale = .6;
  return {left:endX*preferred-ink.width*scale/2,top:endY*preferred-ink.height*scale/2,scale};
}

function RelationHint({person, graph, innerRx, innerRy, drawing, view, text, id}) {
  const label = useRef(null), overlay = useRef(null);
  useLayoutEffect(()=>{
    const node = graph.find(item=>item.node.id===person);
    function place() {
      const ink = label.current.getBBox();
      const obstacles = [...drawing.current.querySelectorAll('.li-atlas-name,.li-atlas-core-name,.li-atlas-core-ring')].map(el=>el.getBBox());
      for (const {x,y,r} of graph) {
        const halo = r+5;
        obstacles.push({x:x-halo,y:y-halo,width:2*halo,height:2*halo});
      }
      const {left,top,scale} = positionOnSpoke(node,innerRx,innerRy,ink,obstacles);
      overlay.current.setAttribute('transform',`translate(${left-ink.x*scale} ${top-ink.y*scale}) scale(${scale})`);
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(label.current);
    return ()=>observer.disconnect();
  },[person,graph,innerRx,innerRy,drawing,view,text]);
  return <g id={id} ref={overlay} role="tooltip" className="li-atlas-hint">
    <text ref={label}>{text}</text>
  </g>;
}

function RelationMap({nodes, category, en, selected, preview, onSelect, onPoint, onFocusNode}) {
  const active=preview||selected;
  const svg = useRef(null), drawing = useRef(null);
  const [loadPortraits,setLoadPortraits] = useState(false);
  const [aspect,setAspect] = useState(2.3), [view,setView] = useState('-650 -300 1300 600');
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const {graph,rx,ry,innerRx,innerRy,coreRadius} = useMemo(()=>arrange(nodes,category,en,aspect),[nodes,category,en,aspect]);
  useEffect(()=>{
    // The sticky scene clips the SVG during its entrance. Observe its scroll
    // section so portraits can load before the opening reaches the map.
    const target=svg.current.closest('.lc-story-track') || svg.current;
    const observer=new IntersectionObserver(([entry])=>{
      if (entry.isIntersecting) {
        setLoadPortraits(true);
        observer.disconnect();
      }
    },{rootMargin:window.innerHeight+'px 0px'});
    observer.observe(target);
    return ()=>observer.disconnect();
  },[]);
  useLayoutEffect(()=>{
    const el=svg.current;
    const size=()=>{if(el.clientWidth && el.clientHeight)setAspect(el.clientWidth/el.clientHeight);};
    size();
    const observer=new ResizeObserver(size);observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  useLayoutEffect(()=>{
    const el=drawing.current;
    let live=true;
    const fit=()=>{
      if(!live || !el)return;
      const {x,y,width,height}=el.getBBox();
      setView([x-16,y-14,width+32,height+28].join(' '));
    };
    fit();document.fonts?.ready.then(fit);
    return ()=>{live=false;};
  },[graph]);
  const coreName = en?'Li Chengsan':'李承三';
  return <svg className="li-atlas-map" ref={svg} viewBox={view} onFocusCapture={()=>setLoadPortraits(true)} role="group" aria-label={en?'Interactive relationship map':'交互关系图谱'}>
    <defs>
      <clipPath id={prefix+'-li'}><circle r={coreRadius}/></clipPath>
      {graph.map(({node,r})=><clipPath id={prefix+'-'+node.id} key={node.id}><circle r={r}/></clipPath>)}
    </defs>
    <g ref={drawing}>
      <g aria-hidden="true" className="li-atlas-orbits">
        <ellipse rx={rx} ry={ry}/>
        {category==='all'&&<ellipse rx={innerRx} ry={innerRy}/>}
      </g>
      {graph.map(({node,x,y})=><g key={node.id} data-active={active===node.id||undefined} className="li-atlas-spoke" aria-hidden="true">
        <path d={`M0 0L${x} ${y}`}/>
        <path className="li-atlas-spoke-target" d={`M0 0L${x} ${y}`}
          onPointerEnter={()=>onPoint(node.id)} onPointerLeave={()=>onPoint(null)} onClick={()=>onSelect(node)}/>
      </g>)}
      <circle className="li-atlas-core-ring" r={coreRadius+6}/>
      <image href={loadPortraits ? portrait : undefined} x={-coreRadius} y={-coreRadius} width={coreRadius*2} height={coreRadius*2}
        preserveAspectRatio="xMidYMin slice" clipPath={`url(#${prefix}-li)`}/>
      <text className="li-atlas-core-name" textAnchor="middle" y={coreRadius+35}>{coreName}</text>
      {graph.map(({node,x,y,r,size,labelX,labelY,lines})=>{
        const name=wordsOf(node,en)[0];
        return <g key={node.id} role="button" tabIndex="0" data-atlas-person={node.id}
          aria-label={name} aria-description={wordsOf(node,en)[2]} aria-describedby={preview===node.id?prefix+'-hint':undefined} aria-pressed={selected===node.id}
          className="li-atlas-person" data-active={active===node.id||undefined}
          onPointerEnter={()=>onPoint(node.id)} onPointerLeave={()=>onPoint(null)} onFocus={()=>onFocusNode(node.id)} onBlur={()=>onFocusNode(null)}
          onClick={()=>onSelect(node)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(node);}}}>
          <g transform={`translate(${x},${y})`}>
            <circle className="li-atlas-halo" r={r+4}/>
            <circle className="li-atlas-disc" r={r}/>
            {node.media?<image href={loadPortraits ? mediaPath(node.media.file) : undefined} x={-r} y={-r} width={2*r} height={2*r}
              preserveAspectRatio={node.media.fit||'xMidYMin slice'} clipPath={`url(#${prefix}-${node.id})`}/>:
              <text className="li-atlas-initial" textAnchor="middle" dy=".34em" fontSize={r}>{en?name[0]:node.name.replace('《','')[0]}</text>}
          </g>
          <text className="li-atlas-name" textAnchor="middle" y={labelY} fontSize={size}>
            {lines.map((line,i)=><tspan x={labelX} dy={i?size+3:0} key={i}>{line}</tspan>)}
          </text>
        </g>;
      })}
    </g>
    {preview&&<RelationHint person={preview} graph={graph} innerRx={innerRx} innerRy={innerRy} drawing={drawing} view={view}
      text={wordsOf(nodes.find(n=>n.id===preview),en)[1]} id={prefix+'-hint'}/>}
  </svg>;
}

export default function RelationshipAtlas({language='zh'}) {
  const en=language==='en', panel=useRef(null), back=useRef(null);
  const [category,setCategory]=useState('all'), [selected,setSelected]=useState(null);
  const [hover,setHover]=useState(null), [focus,setFocus]=useState(null);
  const preview=hover||focus;
  const nodes=useMemo(()=>relationships.filter(n=>category==='all'||n.category===category),[category]);
  const chosen=relationships.find(n=>n.id===selected);
  const labels=chosen&&wordsOf(chosen,en), media=chosen?.media;
  const closeDetail=()=>{
    const previous=selected;setSelected(null);setHover(null);
    requestAnimationFrame(()=>panel.current?.querySelector(`[data-atlas-person="${previous}"]`)?.focus({preventScroll:true}));
  };
  useEffect(()=>{
    if(!selected)return;
    back.current?.focus({preventScroll:true});
  },[selected]);
  return <section id="relationship-atlas" ref={panel} className="li-atlas" data-header-tone="dark" lang={en?'en':'zh-CN'} aria-label={en?'Relationship atlas':'关系图谱'}
    onKeyDown={e=>{if(e.key==='Escape'){if(chosen){e.preventDefault();closeDetail();}else{setFocus(null);setHover(null);}}}}>
    <header className="li-atlas-head">
      <h3>{en?'Connections':'关系图谱'}</h3>
      <div className="li-atlas-filters" role="group" aria-label={en?'Filter connections':'按类别查看关系'}>
        {groups.map(([id,zh,english])=><button type="button" key={id} aria-pressed={category===id}
          onClick={()=>{setCategory(id);setSelected(null);setHover(null);setFocus(null);}}>{en?english:zh}</button>)}
      </div>
    </header>
    <div className="li-atlas-display" data-detail={!!chosen||undefined}>
      <RelationMap nodes={nodes} category={category} en={en} selected={selected} preview={preview}
        onSelect={n=>{setSelected(n.id);setHover(null);setFocus(null);}} onPoint={setHover} onFocusNode={setFocus}/>
      {chosen&&<aside className="li-atlas-detail" aria-label={labels[0]}>
        <button type="button" ref={back} onClick={closeDetail}>{en?'[Back to map]':'[返回图谱]'}</button>
        <h4>{labels[0]}</h4>
        <p className="li-atlas-dates" lang="zh-CN">{en ? [...new Set(chosen.date.match(/\d{4}/g))].join(' · ') : chosen.date}</p>
        <p className="li-atlas-summary">{labels[2]}</p>
        {media&&<figure>
          <img src={mediaPath(media.file)} alt={media.caption} loading="lazy"/>
          <figcaption>{media.credit} {media.sourceUrl&&<a href={media.sourceUrl} target="_blank" rel="noreferrer">{en?'[Image source]':'[图像出处]'}</a>}
          {media.licenseUrl&&<a href={media.licenseUrl} target="_blank" rel="noreferrer">{media.license}</a>}</figcaption>
        </figure>}
      </aside>}
    </div>
    <div className="li-atlas-foot"><span>{en?'Hover for a connection · Select for details':'悬停看关系 · 点选看详情'}</span>
      <span>{String(nodes.length).padStart(2,'0')} / {relationships.length}</span></div>
  </section>;
}
