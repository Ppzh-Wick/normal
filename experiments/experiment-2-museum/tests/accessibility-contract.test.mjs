// Static HTML contracts only. These tests do not prove browser keyboard, scroll,
// dialog, visual-contrast, or reduced-motion behavior; those need browser QA.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import React from 'react';
import { atlasRings, orbitCoordinates } from '../src/components/relationHierarchy.mjs';
import {renderToStaticMarkup} from 'react-dom/server';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(resolve(root,'package.json'));
const result=await build({entryPoints:[resolve(root,'src/App.jsx')],bundle:true,jsx:'automatic',platform:'node',format:'cjs',write:false,loader:{'.css':'empty'},external:['react','react-dom']});
const mod={exports:{}};
new Function('require','module','exports',result.outputFiles[0].text)(require,mod,mod.exports);
const prior=globalThis.matchMedia;
globalThis.matchMedia=()=>({matches:false});
let html;
try {html=renderToStaticMarkup(React.createElement(mod.exports.default));}
finally {if(prior===undefined) delete globalThis.matchMedia;else globalThis.matchMedia=prior;}
const attrs=tag=>Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));

test('returning desktop readers see the directory and continuous content with a saved paging preference', () => {
 const matchMedia = query => ({matches:query.includes('min-width')});
 const saved = ['window','matchMedia'].map(key => [key,Object.getOwnPropertyDescriptor(globalThis,key)]);
 const storage = new Map([['experiment-2-museum.reading-mode','paged']]);
 globalThis.matchMedia = matchMedia;
 globalThis.window = {matchMedia, location:{hash:'#life'}, localStorage:{getItem:key=>storage.get(key)}};
 try {
  const markup = renderToStaticMarkup(React.createElement(mod.exports.default));
  const header = markup.match(/<header class="masthead">[\s\S]*?<\/header>/)[0];
  assert.match(header,/展览目录/);
  assert.doesNotMatch(header,/整页翻阅|连续滚动/);
  assert.doesNotMatch(markup,/data-reading-mode="paged"|data-reading-sheet=/);
 } finally {
  for (const [key,descriptor] of saved) {
   if (descriptor) Object.defineProperty(globalThis,key,descriptor);
   else delete globalThis[key];
  }
 }
});

test('all six chapter regions reference existing labels and contain semantic headings',()=>{
 const chapterIds=['opening','life','field','network','legacy','archive'];
 const elements=[...html.matchAll(/<[a-z][^>]*>/g)].map(m=>attrs(m[0]));
 const menu=html.match(/<nav class="sm-panel-list"[\s\S]*?<\/nav>/)[0];
 assert.equal((menu.match(/<a /g)||[]).length,chapterIds.length);
 assert.match(html,/6(?:<!-- -->)? 个章节/);
 for(const id of chapterIds){
  assert.ok(menu.includes(`href="#${id}"`));
  const region=[...html.matchAll(/<section\b[^>]*>/g)].map(m=>attrs(m[0])).find(a=>a.id===id);
  assert.ok(region,`chapter ${id} exists`);
  assert.ok(elements.some(h=>h.id===region['aria-labelledby']),`${id} accessible label ${region['aria-labelledby']} must exist`);
  const sectionStart=html.indexOf(`id="${id}"`);
  const sectionEnd=html.indexOf('</section>',sectionStart);
  assert.match(html.slice(sectionStart,sectionEnd),/<h[12]\b/,`${id} contains a heading`);
 }
});
test('factual biography precedes the complete 24-node relationship graph',()=>{
 assert.ok(html.indexOf('id="life"')<html.indexOf('id="network"'));
 const life=html.slice(html.indexOf('id="life"'),html.indexOf('id="field"'));
 for(const fact of ['1899','1967','河北涉县','1931','1936','1950','1956']) assert.ok(life.includes(fact),fact);
 assert.equal((html.match(/data-relation-id="/g)||[]).length,24);
 const data=JSON.parse(readFileSync(resolve(root,'src/data.json'),'utf8'));
 for(const n of data.graph.nodes)assert.ok(html.includes(`data-relation-id="${n.id}"`),n.id);
});
test('timeline text-only tabpanel is keyboard reachable',()=>{
 const panel=[...html.matchAll(/<div\b[^>]*>/g)].map(m=>attrs(m[0])).find(a=>a.id==='moment-panel');
 assert.equal(panel?.role,'tabpanel');
 assert.equal(panel?.tabindex,'0','Tab must reach timeline content after the selected tab');
});
test('three research articles expose headings, captions, and relationship crosslinks without tab hiding',()=>{
 const legacy=html.slice(html.indexOf('id="legacy"'),html.indexOf('id="archive"'));
 const articles=[...legacy.matchAll(/<article\b[^>]*class="knowledge-layer[^"]*"[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]);
 assert.equal(articles.length,3);
 const headings=['观察山川','整理成学问','指导徐开礼'];
 articles.forEach((article,i)=>{
  assert.ok(article.includes(`<h3>${headings[i]}</h3>`),headings[i]);
  assert.match(article,/<figcaption>[^<]+/);
  assert.match(article,/<button class="text-link"[^>]*>[^<]+<\/button>/);
  // Decorative glyphs may be hidden from assistive technology; factual
  // content and its containers must not be. This is an HTML, not CSS, check.
  const factual=article.replace(/<span class="layer-glyph" aria-hidden="true">[^<]*<\/span>/g,'');
  assert.doesNotMatch(factual,/\shidden(?:[=\s>])|aria-hidden="true"/);
 });
 assert.doesNotMatch(legacy,/role="tab(?:panel|list)?"/);
 const source=readFileSync(resolve(root,'src/App.jsx'),'utf8');
 const sourceLegacy=source.slice(source.indexOf('<section id="legacy"'),source.indexOf('<section id="archive"'));
 const data=JSON.parse(readFileSync(resolve(root,'src/data.json'),'utf8'));
 for(const target of ['jialing','sichuan-map','xu-kaili']){
  assert.ok(sourceLegacy.includes(`openRelation('${target}')`),`crosslink to ${target}`);
  assert.ok(data.graph.nodes.some(n=>n.id===target),`crosslink target exists: ${target}`);
 }
});

test('default graph exposes 24 keyboard nodes, 24 alternative-list records, and a relationship-label toggle',()=>{
 const graph=html.slice(html.indexOf('id="network"'),html.indexOf('id="legacy"'));
 const radial=graph.slice(graph.indexOf('<svg'),graph.indexOf('</svg>'));
 assert.equal((radial.match(/data-relation-id=/g)||[]).length,24);
 for(const tag of radial.match(/<g\b[^>]*data-relation-id[^>]*>/g)||[]){
  const a=attrs(tag);assert.equal(a.role,'button');assert.equal(a.tabindex,'0');assert.ok(a['aria-label'].includes('查看史料'));
 }
 assert.match(graph,/<button aria-pressed="false">显示全部关系词<\/button>/);

 assert.doesNotMatch(radial,/show-all-labels/);
 const list=graph.match(/<div class="atlas-complete-list"[^>]*>([\s\S]*?)<\/div>/)[1];
 assert.equal((list.match(/<button\b/g)||[]).length,24);
 const data=JSON.parse(readFileSync(resolve(root,'src/data.json'),'utf8'));
 for(const node of data.graph.nodes)assert.ok(list.includes(`<strong>${node.name}</strong>`),node.id);
});
test('reduced-motion rendering contains a plain readable title and decorative terrain only',()=>{
 const previous=globalThis.matchMedia;
 globalThis.matchMedia=query=>({matches:query.includes('prefers-reduced-motion')});
 let reduced;
 try{reduced=renderToStaticMarkup(React.createElement(mod.exports.default));}
 finally{if(previous===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=previous;}
 const opening=reduced.slice(reduced.indexOf('id="opening"'),reduced.indexOf('id="life"'));
 assert.match(opening,/<h1 class="hero-name">李承三<\/h1>/);
 assert.doesNotMatch(opening,/will-change|filter:blur/);
 assert.match(opening,/<canvas[^>]*aria-hidden="true"/);
 assert.ok(opening.includes('非历史地形复原'));
 assert.doesNotMatch(opening,/走近其人|THREE WAYS OF READING|FIELD NOTES|CHENGSAN ARCHIVE/);
 assert.match(opening,/aria-label="从第24号历史手绘图开始阅读"/);
 assert.match(opening,/aria-label="查看李承三肖像与来源"/);
});

// The following exercise actual hook event handlers in a deliberately minimal
// fake DOM. They validate control flow, not layout or real browser interaction.
const hookBuild=await build({entryPoints:[resolve(root,'src/useExhibition.js')],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom']});
function hookHarness(run,{reduced=false}={}){
 const keys=['window','document','location','history','matchMedia','ResizeObserver','innerHeight','performance','getComputedStyle','requestAnimationFrame','cancelAnimationFrame'];
 const saved=keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 const listeners={},effects=[],states=[],scrolls=[];let activeIndex=0,fontReady;
 const ids=['opening','life','field'];
 const nodes=ids.map((id,i)=>({offsetHeight:800,getBoundingClientRect:()=>({top:(i-activeIndex)*800,bottom:(i-activeIndex+1)*800,height:800}),scrollIntoView:options=>{activeIndex=i;scrolls.push({id,...options});}}));
 const values={
  window:{addEventListener:(k,f)=>listeners[k]=f,removeEventListener:()=>{},get scrollY(){return activeIndex*800},scrollTo:({top})=>{activeIndex=top/800;scrolls.push({id:ids[activeIndex]})}},
  document:{getElementById:id=>nodes[ids.indexOf(id)],querySelector:()=>null,documentElement:{dataset:{},scrollHeight:2400},fonts:{ready:{then:f=>fontReady=f}}},
  location:{hash:''},history:{replaceState:(_,__,hash)=>{values.location.hash=hash},pushState:(_,__,hash)=>{values.location.hash=hash}},
  getComputedStyle:node=>({overflowY:node.overflowY||'visible'}),requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},
  matchMedia:query=>({matches:query.includes('min-width')||reduced,addEventListener:()=>{},removeEventListener:()=>{}}),
  ResizeObserver:class{observe(){}disconnect(){}},innerHeight:800,performance:{now:()=>1000}
 };
 for(const [k,v] of Object.entries(values))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 const react={useCallback:f=>f,useRef:v=>({current:v}),useState:initial=>{const state={value:typeof initial==='function'?initial():initial};states.push(state);return[state.value,v=>state.value=typeof v==='function'?v(state.value):v]},useEffect:f=>effects.push(f)};
 const hookModule={exports:{}};
 try{
  new Function('require','module','exports',hookBuild.outputFiles[0].text)(name=>name==='react'?react:{flushSync:f=>f()},hookModule,hookModule.exports);
  const nav=hookModule.exports.default(ids);const cleanups=effects.map(f=>f());
  const event=(key,{repeat=false,control=false}={})=>{const e={key,repeat,prevented:false,preventDefault(){this.prevented=true},target:{closest:()=>control?{}:null}};listeners.keydown(e);return e};
  run({nav,event,states,scrolls,listeners,document:values.document,fontReady:()=>fontReady()});
  cleanups.forEach(f=>f?.());
 }finally{for(const[k,d]of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
}
test('vertical keys never turn a guided chapter, including on repeat, and controls keep their own keys',()=>{
 hookHarness(({event,scrolls,states})=>{
  for(const key of ['ArrowDown','ArrowUp','PageDown','PageUp']){
   assert.equal(event(key).prevented,true);
   assert.equal(event(key,{repeat:true}).prevented,true);
   assert.equal(event(key,{control:true}).prevented,false);
  }
  assert.equal(scrolls.length,0);
  assert.equal(event('Escape',{control:true}).prevented,false);
  assert.equal(states[3].value,true,'nested controls can handle Escape without switching reading mode');
 });
});
test('a nested reader can use arrows inside the panel and cannot scroll the exhibition at its edges',()=>{
 hookHarness(({listeners,scrolls})=>{
  const panel={parentElement:{},scrollHeight:500,clientHeight:200,scrollTop:0,overflowY:'auto'};
  const target={parentElement:panel,closest:()=>null};
  const press=key=>{
   const e={key,target,defaultPrevented:false,preventDefault(){this.defaultPrevented=true}};
   listeners.keydown(e);return e.defaultPrevented;
  };
  assert.equal(press('ArrowDown'),false);
  assert.equal(press('ArrowUp'),true);
  panel.scrollTop=300;
  assert.equal(press('ArrowDown'),true);
  assert.equal(press('ArrowUp'),false);
  assert.deepEqual(scrolls,[]);
 });
});
test('reduced-motion navigation skips native transitions and delayed fonts never restore position',()=>{
 hookHarness(({nav,document,scrolls,fontReady})=>{
  let transitions=0;document.startViewTransition=()=>{transitions++;throw Error('unexpected transition')};
  nav.go(1);assert.equal(transitions,0);assert.deepEqual(scrolls,[{id:'life',behavior:'instant',block:'start'}]);
  fontReady();assert.equal(scrolls.length,1,'font completion does not move the reader');
 },{reduced:true});
});
const archiveBuild=await build({entryPoints:[resolve(root,'src/components/ArchiveRoom.jsx')],bundle:true,jsx:'automatic',platform:'node',format:'cjs',write:false,loader:{'.css':'empty'},external:['react','react-dom']});
const archiveModule={exports:{}};
new Function('require','module','exports',archiveBuild.outputFiles[0].text)(require,archiveModule,archiveModule.exports);
const archiveData=JSON.parse(readFileSync(resolve(root,'src/data.json'),'utf8'));
test('archive defaults to six factual entry buttons rather than an already-open reading panel',()=>{
 const archive=html.slice(html.indexOf('id="archive"'),html.indexOf('</main>'));
 assert.ok(archive.includes('archive-is-index'));
 assert.doesNotMatch(archive,/class="archive-room-panel"/);
 const buttons=[...archive.matchAll(/<button class="archive-door [^"]*"[^>]*>[\s\S]*?<\/button>/g)].map(m=>m[0]);
 assert.equal(buttons.length,6);
 const expected=[['生平时间线',archiveData.graph.milestones.length],['著述',archiveData.works.length],['影像',Object.keys(archiveData.media).length],['生平',archiveData.extendedBiography.length],['足迹',archiveData.places.length],['纪念',archiveData.reports.length]];
 buttons.forEach((button,i)=>{
  assert.ok(button.includes(`<strong>${expected[i][0]}</strong>`));
  assert.match(button,/<small>[^<]+<\/small>/);
  const count=button.match(/class="archive-door-number">(\d+)<\/span>/)?.[1];
  assert.equal(Number(count),expected[i][1],`${expected[i][0]} reflects actual destination record count`);
 });
});
function renderArchiveView(view) {
 const previous=globalThis.window;
 globalThis.window={location:{hash:'#archive?view='+encodeURIComponent(view)}};
 try{return renderToStaticMarkup(React.createElement(archiveModule.exports.default,{data:archiveData}));}
 finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;}
}
test('archive URL initially selects each of all six archive tabs and renders its matching data',()=>{
 const cases=[['biography',archiveData.extendedBiography[0].title],['timeline',archiveData.graph.milestones[0].title],['places',archiveData.places[0].title],['works',archiveData.works[0].title],['images',Object.values(archiveData.media)[0].alt],['reports',archiveData.reports[0].title]];
 for(const [view,text] of cases){
  const rendered=renderArchiveView(view);
  const tabs=[...rendered.matchAll(/<button\b[^>]*role="tab"[^>]*>/g)].map(m=>attrs(m[0]));
  assert.equal(tabs.length,6,`${view} retains all tabs`);
  const selected=tabs.filter(t=>t['aria-selected']==='true');
  assert.equal(selected.length,1,view);assert.ok(selected[0].id.endsWith('-tab-'+view));
  assert.ok(rendered.includes(`id="${selected[0]['aria-controls']}"`));
  assert.ok(rendered.includes(text),`${view} includes its content`);
 }
});
test('invalid archive view cannot suppress every archive tab and leave a blank panel',()=>{
 const rendered=renderArchiveView('invalid-view');
 const selected=[...rendered.matchAll(/<button\b[^>]*role="tab"[^>]*>/g)].map(m=>attrs(m[0])).filter(t=>t['aria-selected']==='true');
 assert.equal(selected.length,1,'unrecognized view falls back to a valid archive tab');
 assert.ok(rendered.includes(archiveData.extendedBiography[0].title),'default biography remains readable');
});

// Component callbacks below run with state/ref hooks and focus targets mocked.
// This validates which target is selected, not browser focus-trap behavior.
const atlasBuild=await build({entryPoints:[resolve(root,'src/components/RelationshipAtlas.jsx')],bundle:true,jsx:'automatic',platform:'node',format:'cjs',write:false,loader:{'.css':'empty'},external:['react','react-dom']});
function atlasFocusHarness(run){
 const state=[],refs=[];let stateCursor=0,refCursor=0;
 const fakeReact={...React,useState:initial=>{const i=stateCursor++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return[state[i],v=>state[i]=typeof v==='function'?v(state[i]):v]},useRef:initial=>refs[refCursor++]??(refs[refCursor-1]={current:initial}),useEffect:()=>{},useLayoutEffect:()=>{},useMemo:f=>f(),useId:()=>':test:'};
 const module={exports:{}};
 new Function('require','module','exports',atlasBuild.outputFiles[0].text)(name=>name==='react'?fakeReact:require(name),module,module.exports);
 const saved=['requestAnimationFrame','document','matchMedia'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
 const changes={requestAnimationFrame:f=>f(),document:{activeElement:null},matchMedia:()=>({matches:false})};
 for(const[k,v]of Object.entries(changes))Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 const render=()=>{stateCursor=0;refCursor=0;return module.exports.RelationshipAtlas({data:archiveData})};
 function* walkElements(el){if(!el||typeof el!=='object')return;if(Array.isArray(el)){for(const child of el)yield*walkElements(child);return;}if(el.props){yield el;yield*walkElements(el.props.children)}}
 try{run({render,state,find:(tree,predicate)=>[...walkElements(tree)].find(predicate)});}
 finally{for(const[k,d]of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
}
test('closing relationship evidence restores its connected opener and pre-selection graph view',()=>{
 atlasFocusHarness(({render,state,find})=>{
  let tree=render();const focused=[];
  const opener={isConnected:true,getClientRects:()=>[{}],focus:options=>focused.push(options)};
  const graph=find(tree,e=>e.type==='svg'&&String(e.props.className).includes('atlas-complete-network'));
  const surface={};
  graph.props.onKeyDown({target:surface,currentTarget:surface,key:'ArrowRight',preventDefault(){},stopPropagation(){}});tree=render();
  const before={...state[5]};assert.equal(before.x,-30);
  const node=find(tree,e=>e.props['data-relation-id']==='jialing');
  node.props.onClick({currentTarget:opener,type:'click',detail:1});
  tree=render();state[5]={x:140,y:30,scale:1.12};
  const event={key:'Escape',preventDefault(){},stopPropagation(){}};tree.props.onKeyDown(event);
  assert.equal(state[3],null,'selection closes');
  assert.deepEqual(state[5],before,'original graph zoom/pan restored');
  assert.deepEqual(focused,[{preventScroll:true}]);
 });
});
test('closing evidence falls back to graph focus when its original opener has disappeared',()=>{
 atlasFocusHarness(({render,find})=>{
  let tree=render();let openerFocus=0,graphFocus=0;
  const graph=find(tree,e=>e.type==='svg'&&String(e.props.className).includes('atlas-complete-network'));
  graph.props.ref.current={getClientRects:()=>[{}],focus:()=>graphFocus++};
  const opener={isConnected:false,getClientRects:()=>[],focus:()=>openerFocus++};
  find(tree,e=>e.props['data-relation-id']==='jialing').props.onClick({currentTarget:opener,type:'click',detail:1});
  tree=render();tree.props.onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){}});
  assert.equal(openerFocus,0);assert.equal(graphFocus,1);
 });
});

test('reopening a relationship before the next frame keeps focus on the new selection',()=>{
 atlasFocusHarness(({render,state,find})=>{
  const frames=[];
  globalThis.requestAnimationFrame=callback=>frames.push(callback);
  const select=(id,opener)=>find(render(),el=>el.props['data-relation-id']===id).props.onClick({currentTarget:opener,type:'click',detail:1});
  const first={isConnected:true,getClientRects:()=>[{}],focus:()=>assert.fail('previous opener reclaimed focus')};
  select('jialing',first);
  render().props.onKeyDown({key:'Escape',preventDefault(){},stopPropagation(){}});
  select('sichuan-map',{});
  frames.forEach(callback=>callback());
  assert.equal(state[3].id,'sichuan-map');
 });
});

test('graph drag batches pointer events and flushes the final view at release',()=>{
 atlasFocusHarness(({render,state,find})=>{
  let queued,reads=0,scheduled=0;
  const oldRAF=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame=f=>{scheduled++;queued=f;return scheduled};
  globalThis.cancelAnimationFrame=()=>{queued=null};
  try{
   const tree=render(),svg=find(tree,e=>e.type==='svg'&&String(e.props.className).includes('atlas-complete-network'));
   const target={closest:()=>null},currentTarget={getScreenCTM:()=>{reads++;return {a:0.8}},setPointerCapture(){}};
   svg.props.onPointerDown({button:0,pointerId:1,clientX:100,clientY:100,target,currentTarget});
   for(let i=1;i<=20;i++)svg.props.onPointerMove({pointerId:1,clientX:100+i,clientY:100+i});
   assert.equal(scheduled,1);assert.equal(reads,1);assert.deepEqual(state[5],{x:0,y:0,scale:1});
   queued();assert.deepEqual(state[5],{x:25,y:25,scale:1});
   svg.props.onPointerMove({pointerId:1,clientX:130,clientY:125});
   svg.props.onPointerUp();assert.deepEqual(state[5],{x:37.5,y:31.25,scale:1});
   assert.equal(queued,null);
  }finally{globalThis.requestAnimationFrame=oldRAF;if(oldCancel)globalThis.cancelAnimationFrame=oldCancel;else delete globalThis.cancelAnimationFrame;}
 });
});

test('a desktop link opens only on a short release on the same link',()=>{
 atlasFocusHarness(({render,state,find})=>{
  state[9]=true;
  const graph=()=>find(render(),el=>el.type==='svg'&&el.props.onPointerDown).props;
  const edge={dataset:{edgeId:'stille'}};
  const target={closest:selector=>selector==='[data-edge-id]'?edge:null};
  const surface={getScreenCTM:()=>({a:1}),setPointerCapture(){}};
  const down=()=>graph().onPointerDown({button:0,pointerId:1,clientX:40,clientY:30,target,currentTarget:surface});
  const end=(type,x)=>({type,pointerId:1,clientX:x,clientY:30,currentTarget:surface});
  down();graph().onPointerCancel(end('pointercancel',40));assert.equal(state[3],null);
  down();graph().onLostPointerCapture(end('lostpointercapture',40));assert.equal(state[3],null);
  document.elementFromPoint=()=>null;
  down();graph().onPointerUp(end('pointerup',42));assert.equal(state[3],null);
  document.elementFromPoint=()=>target;
  down();graph().onPointerMove(end('pointermove',62));graph().onPointerUp(end('pointerup',40));
  assert.equal(state[3],null);assert.equal(state[5].x,22);
  down();graph().onPointerMove(end('pointermove',42));graph().onPointerUp(end('pointerup',42));
  assert.equal(state[3].id,'stille');
 });
});
test('restoring a node after pointer dismissal clears its edge highlight while keyboard dismissal previews it',()=>{
 for(const detail of [1,0])atlasFocusHarness(({render,state,find})=>{
  state[9]=true;
  const node=()=>find(render(),el=>el.props['data-relation-id']==='stille');
  let restored=false;
  const opener={isConnected:true,getClientRects:()=>[{}],focus(){restored=true;node().props.onFocus();}};
  node().props.onClick({type:'click',detail:1,currentTarget:opener});
  find(render(),el=>el.props['aria-label']==='关闭关系详情').props.onClick({type:'click',detail});
  assert.ok(restored);assert.equal(state[3],null);
  const edge=find(render(),el=>el.props['data-edge-id']==='stille');
  assert.equal(edge.props.className.includes('is-active'),detail===0);
 });
});

const trailBuild=await build({entryPoints:[resolve(root,'src/components/EvidenceTrail.jsx')],bundle:true,jsx:'automatic',platform:'node',format:'cjs',write:false,loader:{'.css':'empty'},external:['react','react-dom']});
const trailModule={exports:{}};
new Function('require','module','exports',trailBuild.outputFiles[0].text)(require,trailModule,trailModule.exports);
test('evidence trail is optional and rejects out-of-range or non-integer steps',()=>{
 assert.doesNotMatch(html,/class="evidence-trail(?:\s|\")/,'initial App has no active trail');
 for(const step of [undefined,null,-1,3,4,1.5,'1',NaN]){
  assert.equal(renderToStaticMarkup(React.createElement(trailModule.exports.default,{step,media:archiveData.media.jialing})), '',String(step));
 }
});
test('all three trail steps expose status, close, thumbnail, and valid expand controls using the historical asset',()=>{
 const names=['原图','考察关系','成果书目'];
 for(let step=0;step<3;step++){
  const rendered=renderToStaticMarkup(React.createElement(trailModule.exports.default,{step,media:archiveData.media.jialing}));
  assert.ok(rendered.includes('第24号图的阅读线索'));
  assert.match(rendered,/role="status" aria-live="polite" aria-atomic="true"/);
  assert.ok(rendered.includes(`0${step+1} / 03`));assert.ok(rendered.includes(names[step]));
  assert.match(rendered,/aria-label="返回第24号图的原图章节"/);
  assert.ok(rendered.includes(`src="${archiveData.media.jialing.path}"`),'thumbnail is the existing historical image');
  assert.match(rendered,/<img[^>]*alt=""/,'thumbnail is decorative inside its named button');
  assert.match(rendered,/class="evidence-trail-close"[^>]*aria-label="[^"]+"/);
  const expand=[...rendered.matchAll(/<button\b[^>]*>/g)].map(m=>attrs(m[0])).find(a=>a.class==='evidence-trail-expand');
  assert.equal(expand['aria-expanded'],'false');assert.ok(rendered.includes(`id="${expand['aria-controls']}"`));
 }
 const app=readFileSync(resolve(root,'src/App.jsx'),'utf8');
 assert.match(app,/openRelation\('jialing'\)/);
 assert.match(app,/openArchive\('works','嘉陵江'\)/);
 assert.match(app,/<EvidenceTrail\b[^>]*media=\{data\.media\.jialing\}/);
 assert.ok(archiveData.graph.nodes.some(n=>n.id==='jialing'));
 assert.ok(archiveData.works.some(w=>[w.title,w.note].join(' ').includes('嘉陵江')));
});
test('trail callbacks advance twice, finish the third, close explicitly, and return thumbnail to step zero',()=>{
 let expanded=false;
 const fakeReact={...React,useId:()=>':trail-test:',useState:initial=>[expanded,v=>expanded=typeof v==='function'?v(expanded):v]};
 const mocked={exports:{}};
 new Function('require','module','exports',trailBuild.outputFiles[0].text)(name=>name==='react'?fakeReact:require(name),mocked,mocked.exports);
 function* buttons(el){if(!el||typeof el!=='object')return;if(Array.isArray(el)){for(const item of el)yield*buttons(item);return;}if(el.type==='button')yield el;if(el.props)yield*buttons(el.props.children);}
 for(let step=0;step<3;step++){
  const calls=[];let closed=0;
  const render=()=>mocked.exports.default({step,media:archiveData.media.jialing,onStep:i=>calls.push(i),onClose:()=>closed++});
  let controls=[...buttons(render())];
  const control=className=>controls.find(b=>b.props.className===className);
  control('evidence-trail-expand').props.onClick();controls=[...buttons(render())];
  assert.equal(control('evidence-trail-expand').props['aria-expanded'],true);
  control('evidence-trail-next').props.onClick();
  assert.equal(expanded,false);
  if(step<2)assert.deepEqual(calls,[step+1]);else assert.equal(closed,1);
  control('evidence-trail-image').props.onClick();assert.equal(calls.at(-1),0);
  const prior=closed;control('evidence-trail-close').props.onClick();assert.equal(closed,prior+1);
 }
});

test('selection emphasizes only the selected and center portraits, with restoration across all nodes',()=>{
 atlasFocusHarness(({render,state,find})=>{
  let tree=render();state[9]=true;tree=render();
  const oldView={x:22,y:-15,scale:1.15};state[5]={...oldView};tree=render();
  for(const record of archiveData.graph.nodes){
   const node=find(tree,e=>e.props['data-relation-id']===record.id);
   assert.ok(node,record.id);
   node.props.onClick({currentTarget:{isConnected:false},type:'click',detail:1});tree=render();
   assert.equal(state[5].scale,1,'auto focus must not enlarge the camera');
   for(const other of archiveData.graph.nodes){
    const n=find(tree,e=>e.props['data-relation-id']===other.id);
    const avatar=find(n,e=>e.props.className==='atlas-node-portrait');
    const scale=Number(avatar.props.transform.match(/scale\(([^)]+)\)/)[1]);
    if(other.id===record.id){
      const depthGroup=find(n,e=>e.props.className==='atlas-node-depth');
      const depth=Number(depthGroup.props.transform.match(/scale\(([^)]+)\)/)[1]);
      const disc=find(n,e=>e.props.className==='atlas-node-disc');
      assert.ok(Math.abs((disc.props.r-1)*depth*scale-52*1.22)<1e-8,other.id);
    }else assert.equal(scale,1,other.id);
    assert.equal(n.props.className.includes('is-defocused'),other.id!==record.id);
   }
   const core=find(tree,e=>e.props.className?.split(' ').includes('atlas-core-portrait'));
   assert.ok(core.props.transform.includes('scale(1.22)'));
  }
  find(tree,e=>e.props['aria-label']==='关闭关系详情').props.onClick();tree=render();
  assert.equal(state[3],null);assert.ok(!find(tree,e=>e.props.className==='atlas-focus-navigation'));
  assert.deepEqual(state[5],oldView);
  for(const record of archiveData.graph.nodes){
   const n=find(tree,e=>e.props['data-relation-id']===record.id);
   assert.ok(!n.props.className.includes('is-defocused'));
   assert.ok(find(n,e=>e.props.className==='atlas-node-portrait').props.transform.includes('scale(1)'));
  }
  assert.ok(find(tree,e=>e.props.className?.split(' ').includes('atlas-core-portrait')).props.transform.includes('scale(1)'));
 });
});
test('hover and keyboard focus do not change the selected pair',()=>{
 atlasFocusHarness(({render,state,find})=>{
  let tree=render();state[9]=true;tree=render();
  find(tree,e=>e.props['data-relation-id']==='stille').props.onClick({currentTarget:{isConnected:false},type:'click',detail:1});
  tree=render();find(tree,e=>e.props['data-relation-id']==='berlin').props.onMouseEnter();tree=render();
  const chosen=find(tree,e=>e.props['data-relation-id']==='stille'),other=find(tree,e=>e.props['data-relation-id']==='berlin');
  assert.equal(chosen.props['aria-pressed'],true);assert.ok(chosen.props.className.includes('is-active'));
  assert.equal(other.props['aria-pressed'],false);assert.ok(other.props.className.includes('is-active'));
  assert.ok(!other.props.className.includes('is-defocused'));
  const pinned=find(tree,e=>e.props['data-edge-id']==='stille'),preview=find(tree,e=>e.props['data-edge-id']==='berlin');
  assert.ok(pinned.props.className.includes('is-selected'));assert.ok(!pinned.props.className.includes('is-muted'));
  assert.ok(preview.props.className.includes('is-active'));assert.ok(!preview.props.className.includes('is-selected'));
  assert.ok(find(other,e=>e.props.className==='atlas-node-portrait').props.transform.includes('scale(1)'));
 });
});

test('all public atlas records describe the relationship shown on focus or hover',()=>{
 const published=JSON.parse(readFileSync(resolve(root,'src/data.public.json'),'utf8')).graph.nodes;
 assert.equal(published.length,24);
 for(const record of published){
  const source=archiveData.graph.nodes.find(n=>n.id===record.id);
  assert.equal(record.relationHint,source.relationHint);
  assert.ok(record.relationHint.includes('李承三'),record.id);
  assert.ok(record.relationHint.length < record.relationSummary.length,record.id);
  assert.equal(record.relationSummary,source.relationSummary);
  assert.equal(record.relation,source.relation);
  assert.match(record.relation,/^[\p{Script=Han}]{2,5}$/u,record.id);
  assert.ok(record.relationSummary.includes('李承三'),record.id);
 }
 assert.match(published.find(n=>n.id==='stille').relationHint,/施蒂勒教李承三/);
 assert.match(published.find(n=>n.id==='xu-kaili').relationHint,/李承三推荐徐开礼/);
});

test('a hovered link previews its own record without switching the open folio',()=>{
 atlasFocusHarness(({render,state,find})=>{
  state[9]=true;
  const node=id=>find(render(),el=>el.props['data-relation-id']===id);
  const edge=id=>find(render(),el=>el.props['data-edge-id']===id);
  const active=id=>edge(id).props.className.includes('is-active');
  const caption=id=>find(edge(id),el=>el.type==='text').props.children;
  node('stille').props.onClick({currentTarget:{},type:'click',detail:1});
  assert.ok(active('stille'));
  edge('arnold-heim').props.onMouseEnter();
  assert.ok(active('arnold-heim'));
  assert.equal(caption('arnold-heim'),'考察领队');
  assert.equal(state[3].id,'stille');
  edge('arnold-heim').props.onMouseLeave();
  assert.ok(active('stille'));
  node('xu-kaili').props.onFocus();
  assert.ok(active('xu-kaili'));
  assert.equal(caption('xu-kaili'),'获荐主编');
  assert.match(node('xu-kaili').props['aria-description'],/李承三推荐徐开礼/);
  node('xu-kaili').props.onBlur();
  assert.ok(active('stille'));
  assert.equal(state[3].id,'stille');
 });
});

test('each relationship word sits on its own spoke inside the people ring in every atlas layout',()=>{
 atlasFocusHarness(({render,state,find})=>{
  for(const layout of ['full','desktop','wide','compact','wideDetail']){
   state[9]=layout!=='full';
   state[11]=layout==='wide'||layout==='wideDetail';
   state[3]=['compact','wideDetail'].includes(layout)?archiveData.graph.nodes[0]:null;
   const tree=render(), {rx,ry}=atlasRings(layout).people;
   for(const node of archiveData.graph.nodes){
    const edge=find(tree,el=>el.props['data-edge-id']===node.id);
    const caption=find(edge,el=>el.type==='text');
    const {x,y,children}=caption.props;
    assert.equal(children,node.relation);
    const [endX,endY]=find(edge,el=>el.type==='path').props.d.split('L')[1].split(' ').map(Number);
    const spokeX=620+(y-205)*(endX-620)/(endY-205);
    assert.ok(Math.abs(x-spokeX)<=children.length*8,node.id+' spans its spoke');
    for(const dx of [-1,1])for(const dy of [-1,1]){
     const [u,v]=orbitCoordinates(x+dx*(8*children.length+4),y+dy*14,true);
     assert.ok(((u-620)/rx)**2+((v-205)/ry)**2<1,layout+' '+node.id);
    }
   }
  }
 });
});

test('mobile evidence wraps Tab focus while desktop folio remains nonmodal',()=>{
 atlasFocusHarness(({render,state,find})=>{
  let tree=render();find(tree,e=>e.props['data-relation-id']==='stille').props.onClick({currentTarget:{isConnected:false},type:'click',detail:1});tree=render();
  const calls=[],make=id=>({getClientRects:()=>[{}],closest:()=>null,focus:()=>calls.push(id)});
  const first=make('first'),last=make('last');
  const panel={matches:()=>true,querySelectorAll:()=>[first,last],contains:el=>el===first||el===last};
  const evidence=find(tree,e=>String(e.props.className||'').startsWith('atlas-evidence '));
  let prevented=0;document.activeElement=first;evidence.props.onKeyDown({key:'Tab',shiftKey:true,currentTarget:panel,preventDefault:()=>prevented++});
  document.activeElement=last;evidence.props.onKeyDown({key:'Tab',shiftKey:false,currentTarget:panel,preventDefault:()=>prevented++});
  assert.deepEqual(calls,['last','first']);assert.equal(prevented,2);
  state[9]=true;tree=render();find(tree,e=>String(e.props.className||'').startsWith('atlas-evidence ')).props.onKeyDown({key:'Tab',shiftKey:false,currentTarget:panel,preventDefault:()=>prevented++});
  assert.equal(prevented,2,'desktop graph and folio keep native free tab travel');
 });
});

test('all SVG transform attributes are free of template delimiters',()=>{
 for(const match of html.matchAll(/\btransform="([^"]*)"/g))assert.doesNotMatch(match[1],/[{}]/);
});


test('above-graph historical images reserve intrinsic proportions before decode',()=>{
 const portrait=html.slice(0,html.indexOf('id="field"')).match(/<img[^>]*src="images\/portraits\/li-chengsan.jpg"[^>]*>/g)||[];
 assert.ok(portrait.length>=2);
 for(const image of portrait){assert.match(image,/width="106"/);assert.match(image,/height="176"/);}
 const field=html.slice(html.indexOf('id="field"'),html.indexOf('id="network"'));
 assert.match(field,/<img[^>]*width="640"[^>]*height="378"/);
});

test('desktop search opens a clear name match and leaves broad searches and IME confirmation alone', () => {
 atlasFocusHarness(({render,state,find})=>{
  state[9]=true;
  const input=()=>find(render(),e=>e.type==='input');
  const search=value=>input().props.onChange({target:{value}});
  const enter=(nativeEvent={})=>input().props.onKeyDown({key:'Enter',type:'keydown',currentTarget:{},preventDefault(){},nativeEvent});
  search(' 李 ');
  enter();
  assert.equal(state[3],null);
  search('徐开礼');
  enter({isComposing:true});
  enter({keyCode:229});
  assert.equal(state[3],null);
  enter();
  assert.equal(state[3].id,'xu-kaili');
  search('施蒂勒');
  enter();
  assert.equal(state[3].id,'stille');
 });
});

test('clearing an empty search keeps the chosen category', () => {
 atlasFocusHarness(({render,state,find})=>{
  state[9]=true;
  const category=archiveData.graph.categories[0];
  find(render(),e=>e.type==='button'&&e.props.children===category.label).props.onClick();
  find(render(),e=>e.type==='input').props.onChange({target:{value:'no-record-123'}});
  find(render(),e=>e.type==='button'&&e.props.children==='清除关键词').props.onClick();
  assert.equal(state[0],category.id);
  assert.equal(state[1],'');
 });
});

test('clearing an atlas search reframes the selected record in its new layout and preserves a manual pan', () => {
 for (const pan of [false, true]) atlasFocusHarness(({render, state, find}) => {
   let tree = render();
   state[9] = true; // Desktop media query in this hook harness.
   tree = render();
   const input = find(tree, element => element.type === 'input');
   let inputFocused = false;
   input.props.ref.current = {focus: () => { inputFocused = true; }};
   input.props.onChange({target: {value: '徐开礼'}});
   tree = render();
   const record = () => find(tree, element => element.props['data-relation-id'] === 'xu-kaili');
   const camera = () => find(tree, element => element.props.className === 'atlas-camera').props.transform;
   record().props.onClick({currentTarget: {}, detail: 1});
   tree = render();
   const filteredCamera = camera();
   if (pan) {
     const graph = find(tree, element => element.type === 'svg' && element.props.onKeyDown);
     graph.props.onKeyDown({key: 'ArrowLeft', target: graph, currentTarget: graph, preventDefault() {}, stopPropagation() {}});
     tree = render();
   }
   const cameraBeforeClear = camera();
   find(tree, element => element.props['aria-label'] === '清除搜索').props.onClick();
   tree = render();
   assert.equal(record().props['aria-pressed'], true);
   assert.ok(inputFocused);
   if (pan) {
     assert.notEqual(cameraBeforeClear, filteredCamera);
     assert.equal(camera(), cameraBeforeClear);
   } else {
     const hit = find(record(), element => element.props.className === 'atlas-node-hit');
     const x = (620 - hit.props.cx) / 2, y = 20 + (205 - hit.props.cy) / 2;
     assert.notEqual(camera(), filteredCamera, 'restoring all records moves this portrait');
     assert.ok(camera().startsWith('translate(' + x + ' ' + y + ')'));
   }
 });
});

