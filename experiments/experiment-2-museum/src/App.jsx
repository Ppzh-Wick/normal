import GalaxyAtmosphere from './components/GalaxyAtmosphere.jsx';
import MineralAtmosphere from './components/MineralAtmosphere.jsx';
import GlassSurface from './vendor/GlassSurface.jsx';
import React,{useCallback,useEffect,useState,useRef,useSyncExternalStore} from 'react';
import {flushSync} from 'react-dom';
import data from './data.public.json';
import SplitText from './vendor/SplitText.jsx';
import AnimatedContent from './vendor/AnimatedContent.jsx';
import StaggeredMenu from './vendor/StaggeredMenu.jsx';
import {showReadingTarget} from './pagedReading.js';
import {runTransition, cancelPendingTransition} from './transitionCoordinator.js';
import TerrainStage from './components/TerrainStage.jsx';
import RelationshipAtlas from './components/RelationshipAtlas.jsx';
import ArchiveRoom,{readArchiveView} from './components/ArchiveRoom.jsx';
import {subscribeToExhibitionLocation,writeExhibitionHash} from './exhibitionLocation.js';
import {followChapterLink} from './chapterLinks.js';
import MediaDialog from './components/MediaDialog.jsx';
import useExhibition from './useExhibition.js';
import EvidenceTrail from './components/EvidenceTrail.jsx';
import ArtifactLens from './components/ArtifactLens.jsx';
import './reading-sheets.css';
import {ContourBackdrop, StrataPrelude, ContourWayfinder} from './components/ContourNarrative.jsx';

const archiveSections=[['timeline',String(data.graph.milestones.length),'生平时间线','循着年份，读一生的转折。'],['works',String(data.works.length),'著述','从调查，到发表。'],['images',String(Object.keys(data.media).length),'影像','让历史材料回到眼前。'],['biography',String(data.extendedBiography.length).padStart(2,'0'),'生平','四个篇章，走近其人。'],['places',String(data.places.length),'足迹','沿着记载，寻找现场。'],['reports',String(data.reports.length).padStart(2,'0'),'纪念','继续读后人的记述。']];
const chapters=[['opening','山河之间'],['life','走近其人'],['field','一纸山川'],['network','学脉相连'],['legacy','所见所传'],['archive','档案深处']];
const ids=chapters.map(c=>c[0]);
const portrait=data.media['li-chengsan'];
const moments=[
 {year:'1899',title:'从涉县出发',text:'李承三，号继五，生于河北涉县郭口村。此后求学、调查与任教，成为他一生相互交织的三条线。',page:'1'},
 {year:'1931—1936',title:'在柏林求学',text:'1931年赴德国柏林大学，师从构造地质学家汉斯·施蒂勒。1936年获博士学位，秋季归国任教。',page:'2'},
 {year:'1940—1941',title:'走读嘉陵江',text:'率队开展嘉陵江流域地理考察，以野外观察、地貌素描与制图记录山川。相关成果于1946年出版。',page:'3、5'},
 {year:'1950',title:'为新专业育人',text:'在重庆大学主持创办石油地质专业，至1954年前后培养四届、100余名学生。',page:'7'},
 {year:'1956—1967',title:'把学问留在课堂',text:'1956年赴成都参与地质院校建设，担任教务长兼教授，继续调查、教学和青年教师培养。1967年5月21日于成都逝世。',page:'8—10'}
];
const annotations=[
 {label:'读地名',title:'在山形之上，写下地点。',text:'画面上缘的地名与虚线，把文字与山体形态联系起来。这不仅是一幅风景，也是一份有地点标记的观察记录。',x:47,y:8,origin:'47% 8%'},
 {label:'读线条',title:'用线，记录眼前的层次。',text:'山脊、坡面与层状线条共同组织画面。这里的解读只指向可见的绘图方式，不据此判断岩层年代或今日地质结论。',x:60,y:52,origin:'60% 52%'},
 {label:'读图幅',title:'一张图，也有自己的索引。',text:'左下角的“24”标记，使这幅素描成为图集里可以被再次找到的一页。图艺展说明将它记为《嘉陵江流域地理考察报告》上卷地形图集第24号图。',x:5,y:89,origin:'5% 89%'}
];
function Kicker({children}){return <p className="eyebrow">{children}</p>}
function ChapterHeading({index,title,children,id}){return <div className="chapter-heading"><Kicker>{index} / LI CHENGSAN</Kicker><h2 id={id}>{title}</h2>{children&&<p>{children}</p>}</div>}

export default function App(){
 const[trailStep,setTrailStep]=useState(null),[lensEnabled,setLensEnabled]=useState(false);const artifactRef=useRef(null),artifactTransition=useRef(null);
 const nav=useExhibition(ids);
 const alignNetwork=useCallback(()=>{if(nav.guided)nav.go(3,{historyMode:false,instant:true})},[nav.guided,nav.go]);
 const tiltFrame=useRef(0),tiltPoint=useRef(null);
 useEffect(()=>()=>{if(tiltFrame.current)cancelAnimationFrame(tiltFrame.current)},[]);const[media,setMediaState]=useState(null),[menu,setMenu]=useState(false),[moment,setMoment]=useState(2),[annotation,setAnnotation]=useState(null),[relation,setRelation]=useState(null);
 const archiveView=useSyncExternalStore(subscribeToExhibitionLocation,readArchiveView,readArchiveView);
 const setMedia=value=>{nav.cancelPending();cancelPendingTransition();setMediaState(value)};
 const go=i=>{
  setMenu(false);
  artifactTransition.current?.cancel?.();
  if(ids[i]==='archive' && readArchiveView())writeExhibitionHash('#archive');
  return nav.go(i,{historyMode:'push',focus:true});
 };
 const tiltArtifact=e=>{if(nav.reduced||!nav.desktop||annotation!==null||lensEnabled||e.pointerType==='touch')return;tiltPoint.current={el:e.currentTarget,x:e.clientX,y:e.clientY};if(!tiltFrame.current)tiltFrame.current=requestAnimationFrame(()=>{tiltFrame.current=0;const {el,x,y}=tiltPoint.current,r=el.getBoundingClientRect();el.style.setProperty('--artifact-rx',((.5-(y-r.top)/r.height)*5)+'deg');el.style.setProperty('--artifact-ry',(((x-r.left)/r.width-.5)*7)+'deg')})};
 const resetArtifact=e=>{if(tiltFrame.current){cancelAnimationFrame(tiltFrame.current);tiltFrame.current=0;}e.currentTarget.style.setProperty('--artifact-rx','0deg');e.currentTarget.style.setProperty('--artifact-ry','0deg')};
 const inspectArtifact=value=>{nav.cancelPending();const commit=()=>{setAnnotation(value);setLensEnabled(false)};const align=()=>{if(nav.desktop&&nav.active===2)document.getElementById('field')?.scrollIntoView({behavior:'instant',block:'start'})};const transaction=runTransition({kind:'artifact',animate:!nav.reduced&&nav.desktop&&nav.active===2,update:()=>{flushSync(commit);align()}});artifactTransition.current=transaction;transaction.committed.then(ok=>{if(!ok||!transaction.isCurrent())return;requestAnimationFrame(()=>{if(!transaction.isCurrent()||document.querySelector('dialog:modal'))return;const el=document.querySelector(value===null?'.artifact-begin':'.artifact-reading h3');if(el){el.tabIndex=-1;el.focus({preventScroll:true})}})})};
 const toggleLens=()=>{setLensEnabled(value=>!value);requestAnimationFrame(()=>{if(!lensEnabled)artifactRef.current?.focus({preventScroll:true});if(nav.desktop)document.getElementById('field')?.scrollIntoView({behavior:'instant',block:'start'})})};
 const exitLens=()=>{setLensEnabled(false);requestAnimationFrame(()=>document.querySelector('.artifact-lens-toggle')?.focus({preventScroll:true}))};
 const openArchive=(view,query='')=>{
  const params=new URLSearchParams();
  if(view)params.set('view',view);
  if(query)params.set('q',query);
  const hash=view?'#archive?'+params.toString():'#archive';
  flushSync(()=>writeExhibitionHash(hash));
  nav.go(5,{historyMode:false,instant:true,focus:!query}).then(committed=>{
   if(!committed||!query||location.hash!==hash)return;
   const result=document.querySelector('.archive-room-work-list h3');
   if(result){result.tabIndex=-1;result.focus({preventScroll:true});if(nav.paged)showReadingTarget(ids,result);else result.scrollIntoView({block:'center',behavior:'instant'})}
  });
 };
 const openRelation=id=>{
  go(3).then(committed=>{
   if(committed&&location.hash.split('?')[0]==='#network')setRelation({id,nonce:Date.now()});
  });
 };
 const navigateTrail=step=>{if(!Number.isInteger(step)||step<0||step>2)return;setTrailStep(step);if(step===0){setAnnotation(2);setLensEnabled(false);go(2)}else if(step===1)openRelation('jialing');else openArchive('works','嘉陵江')};
 const closeTrail=()=>{setTrailStep(null);requestAnimationFrame(()=>{const heading=document.getElementById(ids[nav.active])?.querySelector('h1,h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}})};

 return <div data-reading-mode={nav.paged ? 'paged' : undefined} className={`strata-app ${nav.guided?'guided':'free'} chapter-${nav.active}`}>
 <a className="skip-link" href="#life" onClick={e=>followChapterLink(e,()=>go(1))}>跳至人物介绍</a>
 <header className="masthead">
  <a href="#opening" className="masthead-mark" onClick={e=>followChapterLink(e,()=>go(0))}><span className="mark-line"/>山河之间<small>李承三 · 实验2</small></a>
  <span className="masthead-caption">THE LANDSCAPE, THE LIFE</span>
  {nav.desktop && <div className="reading-mode-picker" role="group" aria-label="阅读方式">
   <button type="button" data-reading-mode-control="" aria-pressed={!nav.paged} onClick={()=>nav.setPaged(false)}>连续滚动</button>
   <button type="button" aria-pressed={nav.paged} onClick={()=>nav.setPaged(true)}>整页翻阅</button>
  </div>}
  <button className="menu-toggle" onClick={()=>{nav.cancelPending();cancelPendingTransition();setMenu(!menu)}} aria-expanded={menu} aria-controls="chapter-menu">{menu?'关闭':'展览目录'}<span>{menu?'−':'+'}</span></button>
 </header>
 <StaggeredMenu open={menu} onClose={()=>setMenu(false)} onNavigate={go} chapters={chapters} active={nav.active} reduced={nav.reduced||!nav.desktop}/>

 <main>
 <section id="opening" data-reading-sheet="" className={`chapter opening ${nav.active===0?'is-current':''}`} aria-labelledby="opening-title">
  <MineralAtmosphere active={nav.active===0&&!menu&&!media} desktop={nav.desktop} reduced={nav.reduced}/><TerrainStage active={nav.active===0&&!menu&&!media} reduced={nav.reduced}/>
  <StrataPrelude image={data.media.jialing} onRead={()=>navigateTrail(0)}/>
  <div className="opening-topline"><span>1899 — 1967</span><span>CHENGSAN ARCHIVE / 实验2</span></div>
  <div className="hero-title"><Kicker><span className="hero-edition">地质学家 / 地理学家 / 地质教育家</span>以观察读山河，以教学传学问。</Kicker><div id="opening-title">{nav.reduced||!nav.desktop?<h1 className="hero-name">李承三</h1>:<SplitText tag="h1" text="李承三" splitType="chars" delay={90} duration={.85} effect="rise" mask={true} trigger="view" loop={false} hoverEffect="none" textAlign="left" className="hero-name"/>}</div><span className="hero-roman">LI CHENGSAN <i>山河之间</i></span><small className="terrain-disclosure">抽象地形演绎 · 非历史地形复原</small></div>
  <div className="hero-foot"><div className="hero-intro"><p>从野外的一笔素描，<br/>到课堂里的一个模型。<br/><strong>所见山河，皆成学问。</strong></p><button className="round-link" onClick={()=>go(1)}><span>走近其人</span><i>↓</i></button></div><GlassSurface className="hero-archive-glass" width="auto" height="auto" borderRadius={4} refraction={false} backgroundOpacity={.23} saturation={1.05}><figure className="hero-archive"><button onClick={()=>setMedia(portrait)} aria-label="查看李承三肖像与来源"><img decoding="async" src={portrait.path} width="106" height="176" alt="李承三历史肖像"/></button><figcaption><b>李承三</b><span>号继五 · 河北涉县人</span><small>历史肖像原始出处待补充</small></figcaption></figure></GlassSurface></div>

 </section>
 <section id="life" className={`chapter life ${nav.active===1?'is-current':''}`} aria-labelledby="life-title">
  <ContourBackdrop variant="life"/><div className="folio-label"><span>01 / 人物</span><span>1899—1967 / A LIFE IN THE FIELD</span></div>
  <div className="life-era" aria-hidden="true"><span>1899</span><span>1967</span></div><div className="life-top" data-reading-sheet=""><div className="life-identity"><h2 id="life-title">在山川现场，<br/>也在大学课堂。</h2><figure className="life-portrait"><button onClick={()=>setMedia(portrait)} aria-label="细看李承三肖像与来源"><img decoding="async" src={portrait.path} width="106" height="176" alt="李承三历史肖像"/></button><figcaption>李承三 · 号继五<br/><small>历史肖像原始出处待补充</small></figcaption></figure></div><AnimatedContent className="life-thesis" disabled={nav.reduced||!nav.desktop} distance={34} duration={.7} delay={.12} once={true} blur={0}><span className="life-id-label">认识李承三 / A PORTRAIT</span>李承三（1899—1967），号继五，河北涉县人。他以大地构造研究为主，兼及河流地貌与第四纪冰川地质；长期走入野外，也把观察、素描与模型带进课堂。<details className="life-terms"><summary>两个地学词，先读懂</summary>{data.glossary.slice(0,2).map(g=><p key={g.term}><b>{g.term}</b>：{g.summary}<a href={g.sourceUrl} target="_blank" rel="noreferrer">释义依据：{g.sourceTitle} ↗</a></p>)}</details></AnimatedContent></div>
  <div className="life-reading-sheet" data-reading-sheet="">
  <div className="life-columns"><article><span>求学</span><h3>从涉县到柏林</h3><p>1928年毕业于河南大学地质系。1931年赴柏林大学，师从汉斯·施蒂勒，1936年获博士学位后归国任教。</p></article><article><span>调查</span><h3>从现场到图纸</h3><p>1930年参加贡嘎山调查，1938年赴西康考察，1940—1941年率队调查嘉陵江流域。此后参与四川大地构造图编制与龙门山冰川研究。</p></article><article><span>育人</span><h3>建专业，育后学</h3><p>1950年主持创办重庆大学石油地质专业；1956年赴成都参与地质院校建设。重视观察、模型教学与青年教师培养。</p></article></div>
  <div className="life-motto"><span>处世之言</span><p>助人为乐，<br/><em>先人后己。</em></p></div><details className="life-timeline-disclosure"><summary>追溯五个人生节点 <span>＋</span></summary><div className="life-timeline" data-scroll-lock><div role="tablist" aria-label="人生节点">{moments.map((m,i)=><button role="tab" id={'moment-'+i} aria-controls="moment-panel" aria-selected={moment===i} tabIndex={moment===i?0:-1} key={m.year} onClick={()=>setMoment(i)} onKeyDown={e=>{const next=e.key==='ArrowRight'?(i+1)%5:e.key==='ArrowLeft'?(i+4)%5:null;if(next!==null){e.preventDefault();setMoment(next);document.getElementById('moment-'+next)?.focus()}}}><i/><span>{m.year}</span><small>{['家乡起点','柏林求学','嘉陵江调查','创办专业','成都任教'][i]}</small></button>)}</div><div role="tabpanel" tabIndex={0} id="moment-panel" aria-labelledby={'moment-'+moment} className="moment-panel"><b>{moments[moment].title}</b><p>{moments[moment].text}</p></div></div>
  </details>
  </div>
 </section>
 <section id="field" data-reading-sheet="" className={`chapter field ${annotation!==null?'is-reading':''} ${nav.active===2?'is-current':''}`} aria-labelledby="field-title">
  <ContourBackdrop variant="field"/><div className="field-thread" aria-hidden="true"><span>地形的线</span><i/><b>成为纸上的记录</b></div><div className="field-display" aria-hidden="true"><span>看</span><span>山</span></div><div className="field-header"><Kicker>02 / 一纸山川</Kicker><h2 id="field-title">山川，落在笔尖。</h2><span>剑门关 · 邓家坡<br/>1940 年底</span></div>
  <div className={`light-table ${annotation!==null?'reading-artifact':'viewing-artifact'}`}><figure ref={artifactRef} tabIndex={lensEnabled?0:undefined} aria-label={lensEnabled?'原图局部放大，方向键移动，Escape退出':undefined} style={{viewTransitionName:nav.active===2?'study-sheet':'none'}} className={`artifact ${annotation!==null?'is-inspecting':''} ${lensEnabled?'has-lens':''}`} onPointerMove={tiltArtifact} onPointerLeave={resetArtifact}><button className="artifact-original" onClick={()=>setMedia(data.media.jialing)} aria-label="放大历史手绘图与查看来源"><img loading="lazy" decoding="async" src={data.media.jialing.path} width="640" height="378" alt="嘉陵江地形图集第24号图，剑门关，李承三绘"/></button>{annotation!==null&&!lensEnabled&&<span aria-hidden="true" className={`artifact-observation observation-${[1,2,0][annotation]}`}/>}<ArtifactLens image={data.media.jialing} enabled={lensEnabled} figureRef={artifactRef} position={annotations[annotation]||annotations[0]} onExit={exitLens}/><figcaption>《嘉陵江流域地理考察报告》上卷地形图集 · 第24号图</figcaption></figure><aside className="artifact-reading" style={{viewTransitionName:nav.active===2&&annotation!==null?'study-note':'none'}}><Kicker>{annotation===null?'从一张图开始':'OBSERVATION / '+String(annotation+1).padStart(2,'0')}</Kicker><h3>{annotation===null?'把眼前山川，\n记成可读的图。':annotations[annotation].title}</h3><p>{annotation===null?'地名、山形、线条与图幅编号，在同一张纸上相遇。选择右侧的三个阅读线索，观察这幅素描中可见的记录方式。':annotations[annotation].text}</p><button className="artifact-begin text-link" onClick={()=>inspectArtifact(0)}>跟着三处细节读图 →</button><div className="artifact-tabs" role="group" aria-label="手绘图阅读线索">{annotations.map((a,i)=><button key={a.label} aria-pressed={annotation===i} onClick={()=>inspectArtifact(i)}><span>0{i+1}</span>{a.label}</button>)}</div><div className="artifact-reading-actions">{annotation!==null&&<button className="text-link artifact-lens-toggle" aria-pressed={lensEnabled} onClick={toggleLens}>{lensEnabled?'关闭局部放大':'局部放大 · 2×'}</button>}{annotation!==null&&annotation<2&&<button className="text-link artifact-next" onClick={()=>inspectArtifact(annotation+1)}>下一处细节 →</button>}<button className="text-link" onClick={()=>setMedia(data.media.jialing)}>查看完整原图与出处 ↗</button>{annotation!==null&&<button className="text-link" onClick={()=>inspectArtifact(null)}>收起讲解</button>}</div>{annotation===2&&<button className="text-link" onClick={()=>navigateTrail(1)}>跟随第24号图，走近考察 →</button>}<a className="source-note" href={data.media.jialing.sourceUrl} target="_blank" rel="noreferrer">原出处：中国地质调查局图艺展 ↗</a></aside></div>
 </section>
 <section id="network" data-reading-sheet="" className={`chapter network ${nav.active===3?'is-current':''}`} aria-labelledby="network-title"><GalaxyAtmosphere active={nav.active===3&&!menu&&!media} desktop={nav.desktop} reduced={nav.reduced}/><div className="network-heading"><div><Kicker>03 / 合作与传承</Kicker><h2 id="network-title">山川之外，<em>学脉相连。</em></h2></div></div><RelationshipAtlas data={data} selectedId={relation?.id} selectionNonce={relation?.nonce} onOpenImage={setMedia} onNavigateWithin={alignNetwork}/><ContourBackdrop variant="network"/></section>
 <section id="legacy" className={`chapter legacy ${nav.active===4?'is-current':''}`} aria-labelledby="legacy-title">
  <ChapterHeading id="legacy-title" index="04" title="从现场，到课堂。">观察、整理与教学，是他工作中彼此照应的三个侧面。</ChapterHeading>
 <nav className="legacy-steps" aria-label="研究与教学阅读路径">{[['observation','现场观察'],['publication','整理成果'],['teaching','指导后学']].map(([id,label],i)=><button key={id} onClick={()=>document.getElementById('layer-'+id)?.scrollIntoView({behavior:nav.reduced?'instant':'smooth',block:'start'})}><small>0{i+1}</small>{label}<span>↓</span></button>)}</nav><div className="knowledge-strata">
 <article id="layer-observation" data-reading-sheet="" className="knowledge-layer layer-observation"><span className="layer-glyph" aria-hidden="true">观</span><div className="layer-heading"><small>01 / 现场</small><h3>观察山川</h3><time>1940—1941</time></div><div className="layer-copy"><p>沿嘉陵江踏勘，把眼前的地貌记成素描与图纸。这次调查发现了29处废弃河曲，即河流改道留下的旧弯道。</p><button className="text-link" onClick={()=>openRelation('jialing')}>谁与他一起考察？ ↗</button></div><figure><button onClick={()=>setMedia(data.media.jialing)} aria-label="查看嘉陵江手绘图"><img loading="lazy" decoding="async" src={data.media.jialing.path} width="640" height="378" alt="嘉陵江地形图集第24号图"/></button><figcaption>前章手绘图 · 调查记录</figcaption></figure></article>
 <article id="layer-publication" data-reading-sheet="" className="knowledge-layer layer-publication"><span className="layer-glyph" aria-hidden="true">著</span><div className="layer-heading"><small>02 / 成果</small><h3>整理成学问</h3><time>1946 / 1959</time></div><div className="layer-copy"><p>1946年，嘉陵江考察成果出版。1959年，他与常隆庆共同主持四川省大地构造图编制。从调查到发表，是不同的工作阶段。</p><button className="text-link" onClick={()=>openRelation('sichuan-map')}>读共同编图的记述 ↗</button></div><figure><button onClick={()=>setMedia(data.media['sichuan-map'])} aria-label="查看四川省大地构造轮廓说明书首页"><img loading="lazy" decoding="async" src={data.media['sichuan-map'].path} width="700" height="1000" alt="四川省大地构造轮廓说明书首页，不是地图本体"/></button><figcaption>《四川省大地构造轮廓》<br/>说明书首页 · 非地图本体</figcaption></figure></article>
 <article id="layer-teaching" data-reading-sheet="" className="knowledge-layer layer-teaching"><span className="layer-glyph" aria-hidden="true">传</span><div className="layer-heading"><small>03 / 课堂</small><h3>指导徐开礼</h3><time>1959—1961</time></div><div className="layer-copy"><p>以素描、制图和模型辅助教学，指导青年教师及教材编写。1959年，他推荐徐开礼主持统编教材，并从提纲到内容给予指导。</p><button className="text-link" onClick={()=>openRelation('xu-kaili')}>走近徐开礼与教材指导 ↗</button></div><figure><button onClick={()=>setMedia(data.media.chengdu)} aria-label="查看成都地质勘探学院旧校门"><img src={data.media.chengdu.path} width="916" height="844" alt="成都地质勘探学院旧校门"/></button><figcaption>成都地质勘探学院旧校门<br/>校园旧貌，非教学现场</figcaption></figure></article>
 </div><div className="institution-legacy"><span>制度中的传承 / 1950</span><p>在重庆大学主持创办石油地质专业，至1954年前后培养四届、100余名学生。<small>以上事例展示其不同工作侧面，不表示某幅手绘图直接转化为某一本教材。</small></p><button onClick={()=>openRelation('petroleum-geology')}>查看依据 ↗</button></div>
 </section>
 <section id="archive" data-reading-sheet={archiveView ? undefined : ''} className={`chapter archive-chapter ${archiveView?'archive-is-open':'archive-is-index'} ${nav.active===5?'is-current':''}`} aria-labelledby="archive-title"><div className="archive-heading"><Kicker>05 / 档案深处</Kicker><h2 id="archive-title" tabIndex={-1}>{archiveView?'打开一份档案。':<>翻开，<br/>一生。</>}</h2><p>循着年份、地点或书目，<br/>回到人物的具体记述。</p></div>{archiveView?<><button className="archive-back text-link" onClick={()=>openArchive(null)}>← 返回档案索引</button><ArchiveRoom paged={nav.paged} data={data} onOpenImage={setMedia} onOpenRelation={openRelation}/></>:<div className="archive-index-wall">{archiveSections.map(([view,count,title,caption],i)=><button className={'archive-door archive-door-'+i} key={view} onClick={()=>openArchive(view)}><span className="archive-door-number">{count}</span><strong>{title}</strong><small>{caption}</small><i aria-hidden="true">↗</i></button>)}</div>}</section>
 </main>
 <ContourWayfinder chapters={chapters} active={nav.active} onGo={go}/>
 <EvidenceTrail step={trailStep} onStep={navigateTrail} onClose={closeTrail} media={data.media.jialing}/>
 <MediaDialog media={media} onClose={()=>setMedia(null)}/>
 </div>
}
