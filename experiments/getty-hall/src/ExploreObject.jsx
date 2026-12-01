import React, { useLayoutEffect, useRef, useState } from 'react';
import { mountObservation } from './exhibit-object-geometry.js';
import './explore-object.css';

const objects = {
  'classroom-chapter': {
    title: ['一叠纸', 'A stack of paper'],
    provenance: ['根据学生李正积回忆制作的课堂演示', 'A teaching study based on the recollection of Li Zhengji'],
    photo: 'portrait-1951.jpg', item: 'portrait', imageName:['李承三，1951年摄于重庆','Li Chengsan in Chongqing, 1951'],
    material: ['纸张、纸边与一张着色纸', 'Paper sheets, exposed edges and one tinted sheet'],
    method: ['每张纸分别投影。调节纸层间距，或将视线降到叠纸侧面，观察层与层之间的接触面。', 'Each sheet is projected individually. Change the spacing or lower the viewpoint to follow the contacts between layers.'],
    evidence: ['学生李正积关于叠纸讲解沉积岩层的回忆，由成都理工大学刊载。', 'Li Zhengji’s recollection of a lesson on sedimentary layering, published by Chengdu University of Technology.'],
    points: [
      [['纸面','The sheet'],['从上方看，一张纸有完整的表面。李正积记得，李承三正是举起这样一叠寻常的纸，讲沉积岩层怎样形成。','From above, each sheet presents a single broad surface. Li Zhengji remembered his teacher lifting a stack of ordinary paper to explain how sedimentary layers form.']],
      [['层与层之间','Contacts between layers'],['把视角放低，纸边显出一道道接触面。模型中加了一张有颜色的纸，转动时可以沿着同一层追踪。','Lower your viewpoint to see the contacts between sheets. A tinted sheet in this study lets you follow the same layer as the stack turns.']],
      [['把纸合起来','Bringing the sheets together'],['将上方的纸逐渐合拢，留意同一摞纸的厚度和侧面的细线。学生可以从不同方向看见这个变化。','Bring the upper sheets together and watch the thickness of the stack and the fine lines on its side. The same change looks different when viewed from another angle.']]
    ]
  },
  'river-chapter': {
    title:['廖家山的河流阶地','River terraces at Liaojiashan'],
    provenance:['据李承三1946年手绘图制作的地貌示意','An interpretive relief after Li Chengsan’s 1946 drawing'],
    photo:'jialing-1946.png',item:'jialing',imageName:['阆中廖家山附近嘉陵江多级阶地图','The Jialing River terraces near Liaojiashan, Langzhong'],
    material: ['河道、阶地面与阶地前缘', 'Channel, terrace treads and terrace scarps'],
    method: ['按河道与台地的相对位置构成简化地形。相邻台地的形状与高度用于辨认阶地层次。', 'A simplified relief places the channel and neighbouring benches in relation to each other. Their shapes and relative heights illustrate the succession of terraces.'],
    evidence: ['李承三手绘的阆中廖家山附近嘉陵江多级阶地图，1946年，成都理工大学刊载。', 'Li Chengsan’s 1946 drawing of the Jialing River terraces near Liaojiashan, Langzhong, published by Chengdu University of Technology.'],
    points:[
      [['河道','The river channel'],['从河道起步，沿着水流的转弯寻找两岸的台地。示意中的水面给高低不同的平台提供了同一个参照。','Start with the channel and follow its bends to find the benches on either bank. The water surface gives each higher level a common reference.']],
      [['阶地面','A terrace tread'],['河面上方有较平坦的台地。将模型转低，原本挨在一起的平面就能看出高差。','Fairly level surfaces rise above the river. Lower the model to bring the difference in height between adjacent surfaces into view.']],
      [['阶地前缘','The terrace edge'],['平面在前缘转为较陡的坡面，上一级台地和下一级台地由此分开。打开原图，可以对照廖家山一带的线条与地名。','At its edge, a flat tread gives way to a steeper slope that separates two levels. The original drawing locates these forms among the named hills near Liaojiashan.']]
    ]
  },
  'campus-chapter': {
    title:['把构造立起来','Building a geological structure'],
    provenance:['据1954年重庆大学工作照设计的线架示意','A wire-frame study inspired by a 1954 photograph at Chongqing University'],
    photo:'model-1954.jpg',item:'model',imageName:['1954年李承三在重庆大学制作地质构造模型','Li Chengsan making a model at Chongqing University in 1954'],
    material: ['基座、竖向支点与三组示意连线', 'A base, upright supports and three sets of connecting lines'],
    method: ['用一系列剖面线在空间里构成曲面，让观众从正面、侧面与上方比较同一地层的起伏。', 'A series of profiles describes a curved surface. Changing viewpoints reveals how its undulations relate across sections.'],
    evidence: ['1954年李承三在重庆大学制作地质构造模型的工作照片，成都理工大学刊载。', 'A photograph of Li Chengsan making a geological model at Chongqing University in 1954, published by Chengdu University of Technology.'],
    points:[
      [['立杆','Vertical supports'],['照片中，李承三俯身指向立在基座上的构件。这个演示用一组立杆，让不同位置的高度可以放在一起比较。','In the photograph Li points to a framework rising from a common base. Here the upright rods allow heights at different positions to be compared.']],
      [['一条剖面','A profile'],['沿着前后任一排支点观察，横线的起伏勾出一条剖面。旋转视角，可以把相邻几排线分开看。','Look along a single row of supports. The rise and fall of the connecting line draws a profile; rotate the model to separate neighbouring rows.']],
      [['从线到面','From line to surface'],['把相邻剖面上同一层的线连起来，许多独立的线条便能交代一张曲面的走向。在照片里，也能看到这种用线表达空间的办法。','Connect equivalent levels across adjacent profiles and their lines begin to describe a continuous surface. The photograph also shows how a sparse framework can convey a three-dimensional form.']]
    ]
  }
};

function ModelInformation({object,english,onClose}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  const lang=english?1:0;
  const rows=[
    [english?'Elements in the study':'示意构件',object.material[lang]],
    [english?'Method':'演示方式',object.method[lang]],
    [english?'Historical source':'史料依据',object.evidence[lang]]
  ];
  return <dialog ref={ref} className="li-object__info" aria-label={english?'Model information':'模型资料'}
    onKeyDown={event=>event.stopPropagation()} onCancel={event=>{event.preventDefault();onClose();}}>
    <button type="button" autoFocus onClick={onClose}>[ {english?'Close':'关闭'} ]</button>
    <h3>{object.title[lang]}</h3>
    <dl>{rows.map(([label,text])=><div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
    <a href="https://www.cdut.edu.cn/info/1061/22207.htm" target="_blank" rel="noreferrer">
      {english?'Chengdu University of Technology · Source':'成都理工大学 · 史料出处'}
    </a>
  </dialog>;
}

function Observation({chapterId,language,onOpen,onClose}) {
  const object=objects[chapterId];
  const english=language==='en', t=(zh,en)=>english?en:zh, pick=pair=>pair[english?1:0];
  const viewport=useRef(null), canvas=useRef(null), markerNodes=useRef([]), model=useRef(null);
  const drag=useRef(null);
  const [point,setPoint]=useState(0),[zoom,setZoom]=useState(1),[separation,setSeparation]=useState(.85);
  const [fallback,setFallback]=useState(false),[help,setHelp]=useState(false),[info,setInfo]=useState(false);
  const pointData=object.points[point];
  const file=import.meta.env.BASE_URL+'li/'+object.photo;

  useLayoutEffect(()=>{
    let scene;
    try { scene=mountObservation(canvas.current,markerNodes.current,chapterId); } catch { scene=null; }
    model.current=scene;
    setFallback(!scene);
    viewport.current?.focus({preventScroll:true});
    return ()=>{scene?.dispose();model.current=null;};
  },[chapterId]);

  function choose(index){
    const next=(index+object.points.length)%object.points.length;
    setPoint(next);
    model.current?.focus(next);
  }
  function reset(){
    model.current?.reset();setZoom(1);setSeparation(.85);setPoint(0);
  }
  function zoomBy(delta){
    const result=model.current?.zoomBy(delta);
    setZoom(previous=>result ?? Math.min(1.85,Math.max(.7,previous+delta)));
  }
  function startDrag(event){
    if(fallback || !event.isPrimary || event.button!==0 || event.target.closest('button'))return;
    drag.current={x:event.clientX,y:event.clientY,id:event.pointerId};
    event.currentTarget.focus({preventScroll:true});
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.classList.add('is-dragging');
  }
  function moveDrag(event){
    if(drag.current?.id!==event.pointerId)return;
    const {x,y}=drag.current;
    model.current?.rotate((x-event.clientX)*.009,(event.clientY-y)*.006);
    drag.current={x:event.clientX,y:event.clientY,id:event.pointerId};
  }
  function stopDrag(event){
    if(drag.current?.id!==event.pointerId)return;
    drag.current=null;event.currentTarget.classList.remove('is-dragging');
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function keyboard(event){
    if(event.target!==event.currentTarget)return;
    const steps={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.09],ArrowDown:[0,-.09]};
    if(steps[event.key]&&!fallback)model.current?.rotate(...steps[event.key]);
    else if(event.key==='+'||event.key==='=')zoomBy(.16);
    else if(event.key==='-')zoomBy(-.16);
    else if(event.key==='Home')reset();
    else return;
    event.preventDefault();
  }
  return <section className={'li-object '+(fallback?'li-object--photo':'')}
    aria-label={pick(object.title)} onKeyDown={event=>{
      if(event.key==='Escape'){
        event.stopPropagation();
        if(help)setHelp(false);else onClose();
      }
    }}>
    <div className="li-object__heading"><h3>{pick(object.title)}</h3>
      <p>{pick(object.provenance)}</p>
    </div>
    <div ref={viewport} className="li-object__viewport" tabIndex="0" role="group"
      aria-label={fallback?pick(object.imageName):t('模型观察区，可拖动旋转，也可用方向键旋转','Object viewer. Drag or use the arrow keys to rotate.')}
      onKeyDown={keyboard} onPointerDown={startDrag} onPointerMove={moveDrag}
      onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}>
      <canvas ref={canvas} aria-hidden="true"/>
      {fallback && <img className="li-object__fallback" src={file} alt={pick(object.imageName)} style={{transform:'scale('+zoom+')'}}/>}
      {object.points.map(([label],index)=><button key={index} type="button"
        ref={node=>{markerNodes.current[index]=node;}} className="li-object__marker"
        aria-label={(index+1)+' · '+pick(label)} aria-pressed={point===index}
        onClick={()=>choose(index)}>{index+1}</button>)}
    </div>
    <div className="li-object__tools" role="group" aria-label={t('视角控制','View controls')}>
      <button className="li-object__info-trigger" type="button" aria-haspopup="dialog" onClick={()=>{setHelp(false);setInfo(true);}}>
        [ {t('模型资料','Model information')} ]
      </button>
      <button type="button" onClick={()=>zoomBy(-.16)} disabled={zoom<=.7}
        aria-label={t('缩小模型','Zoom out')}>−</button>
      <button type="button" onClick={()=>zoomBy(.16)} disabled={zoom>=1.85}
        aria-label={t('放大模型','Zoom in')}>+</button>
      <button type="button" onClick={reset}>{t('复位','Reset')}</button>
      <button type="button" aria-expanded={help} onClick={()=>setHelp(!help)}
        aria-label={t('操作说明','Viewer controls help')}>?</button>
    </div>
    {info && <ModelInformation object={object} english={english} onClose={()=>setInfo(false)}/>}
    {help && <p className="li-object__help">{fallback?t('可用＋和－缩放图像，左右按钮切换观察点。','Use + and − to zoom the image and the previous and next buttons to read each observation.'):t('拖动旋转。聚焦模型后，方向键旋转，＋和－缩放，Home 复位。滚轮仍可浏览正文。','Drag to rotate. Focus the model for arrow keys, + and − to zoom, and Home to reset. Scrolling continues through the exhibition.')}</p>}
    <div className="li-object__foot">
      <div className="li-object__note" aria-live="polite" aria-atomic="true">
        <div className="li-object__counter"><span>{String(point+1).padStart(2,'0')} / 03</span><h4>{pick(pointData[0])}</h4></div>
        <p>{pick(pointData[1])}</p>
      </div>
      <div className="li-object__actions">
        {chapterId==='classroom-chapter'&&!fallback&&<label className="li-object__range">
          {t('纸层间距','Sheet spacing')}
          <input type="range" min="0" max="1" step=".01" value={separation}
            onChange={event=>{const val=event.target.valueAsNumber;setSeparation(val);model.current?.setSeparation(val);}}/>
        </label>}
        <button type="button" onClick={onClose}>[ {t('返回讲述','Back to story')} ]</button>
      </div>
      <div className="li-object__more">
        <button className="li-object__source" type="button" onClick={()=>onOpen(object.item)}>
          <img alt="" src={file}/><span>{chapterId==='river-chapter'?t('对照手绘图','See the drawing'):chapterId==='classroom-chapter'?t('查看肖像','See the portrait'):t('对照工作照','See the photograph')}</span>
        </button>
        <div className="li-object__arrows">
          <button type="button" onClick={()=>choose(point-1)} aria-label={t('上一个观察点','Previous point')}>←</button>
          <button type="button" onClick={()=>choose(point+1)} aria-label={t('下一个观察点','Next point')}>→</button>
        </div>
      </div>
    </div>
  </section>;
}

export default function ExploreObject(props) {
  if(!objects[props.chapterId])return null;
  return <Observation key={props.chapterId} {...props}/>;
}
