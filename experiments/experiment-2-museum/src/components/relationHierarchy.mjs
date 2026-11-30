import { centerPortraitScale } from './relationFocus.mjs';
// Display hierarchy only: sizes do not rank influence or historical importance.
export const HIERARCHY = Object.freeze({
 overview: {center:{radius:52,halo:62,aura:75},person:{radius:30,halo:36},entity:{radius:17,halo:23}},
 category: {center:{radius:64,halo:76},person:{radius:39,halo:47},entity:{radius:22,halo:30}},
});
export const nodeTier = node => node.visualTier ?? (node.category === 'people' ? 2 : 3);
export const nodeGeometry = (node, overview=true) => HIERARCHY[overview?'overview':'category'][nodeTier(node)===2?'person':'entity'];
// Match the actual visible center portrait, cancelling the orbital depth scale.
// Unselected records retain their tier and perspective size exactly.
export function nodeFocusScale(selectedId,node,index,layout=false,nodes,overview=true){
 if(!selectedId||selectedId!==node.id)return 1;
 const center=HIERARCHY[overview?'overview':'category'].center.radius;
 const depth=overview?nodeDepthScale(node,index,layout,nodes):1;
 return center*centerPortraitScale(selectedId)/(nodeGeometry(node,overview).radius*depth);
}
// Each display tier has one shared ellipse: people inside, non-people outside.
export const RINGS=Object.freeze({
 full:{people:{rx:330,ry:180},other:{rx:530,ry:280},lineSpacing:1.4},
 desktop:{people:{rx:360,ry:175},other:{rx:585,ry:250},lineSpacing:1.6},
 wide:{people:{rx:410,ry:175},other:{rx:680,ry:250},lineSpacing:1.6},
 compact:{people:{rx:350,ry:265},other:{rx:505,ry:385},lineSpacing:1.7},
 wideDetail:{people:{rx:425,ry:235},other:{rx:580,ry:315},lineSpacing:1.7}
});
export const ORBIT_TILT=-8;
export function orbitCoordinates(x,y,inverse=false){
 const a=ORBIT_TILT*Math.PI/180*(inverse?-1:1),dx=x-620,dy=y-205;
 return[620+dx*Math.cos(a)-dy*Math.sin(a),205+dx*Math.sin(a)+dy*Math.cos(a)];
}
export function atlasRings(layout=false){
 if(typeof layout==='boolean')return layout?RINGS.compact:RINGS.full;
 return RINGS[layout];
}
export function ringFor(node,layout=false){return atlasRings(layout)[nodeTier(node)===2?'people':'other'];}
export function radialSlot(i,layout=false,nodes){
 const person=nodes?nodeTier(nodes[i])===2:i<13;
 const peers=nodes?nodes.filter(n=>(nodeTier(n)===2)===person):Array(person?13:11);
 const slot=nodes?nodes.slice(0,i).filter(n=>(nodeTier(n)===2)===person).length:person?i:i-13;
 const angle=-Math.PI/2+slot*Math.PI*2/Math.max(1,peers.length)+(person?0:Math.PI/Math.max(1,peers.length));
 const ring=atlasRings(layout)[person?'people':'other'];
 return orbitCoordinates(620+Math.cos(angle)*ring.rx,205+Math.sin(angle)*ring.ry);
}
export function nodeDepthScale(node,index,layout=false,nodes){
 const[x,y]=radialSlot(index,layout,nodes),[,flatY]=orbitCoordinates(x,y,true),depth=(flatY-205)/ringFor(node,layout).ry;
 return nodeTier(node)===2?.97+.09*depth:.84+.06*depth;
}
export function overviewNameLines(node){
 const label=node.id==='tectonics-textbook'?'构造地质教材':node.name;
 if(node.id==='arnold-heim')return['阿诺德·','海姆'];
 if(node.id==='chengdu')return['成都地质','勘探学院'];
 const width=nodeTier(node)===2?7:4;
 return Array.from({length:Math.ceil(label.length/width)},(_,i)=>label.slice(i*width,(i+1)*width));
}
export function overviewNameLayout(node,index,layout,selected,nodes){
 const[x,y]=radialSlot(index,layout,nodes),lines=overviewNameLines(node),ring=ringFor(node,layout);
 const halo=nodeGeometry(node).halo*nodeDepthScale(node,index,layout,nodes)*nodeFocusScale(selected?node.id:null,node,index,layout,nodes),size=nodeTier(node)===2?20:17;
 const lineHeight=Math.ceil(size*atlasRings(layout).lineSpacing), extraHeight=(lines.length-1)*lineHeight;
 if(Math.abs(x-620)>ring.rx*.8){const right=x>620;return{x:x+(right?1:-1)*(halo+12),y:y+size*.35-extraHeight/2,anchor:right?'start':'end',lines,size,lineHeight};}
 if(y<205)return{x,y:y-halo-12-extraHeight,anchor:'middle',lines,size,lineHeight};
 return{x,y:y+halo+18,anchor:'middle',lines,size,lineHeight};
}
export const overviewCoreNameY=scale=>205+HIERARCHY.overview.center.radius*scale+32;


// Use a conservative text rectangle including the SVG stroke and font descenders.
function nameBox(label){
 const w=Math.max(...label.lines.map(line=>line.length))*label.size+6;
 const x=label.anchor==='middle'?label.x-w/2:label.anchor==='end'?label.x-w+3:label.x-3;
 return {x,y:label.y-label.size*1.16,w,h:label.size*1.55+(label.lines.length-1)*label.lineHeight};
}

export function overviewNames(nodes,layout,selectedId){
 const labels=nodes.map((node,i)=>overviewNameLayout(node,i,layout,node.id===selectedId,nodes));
 if(atlasRings(layout)===RINGS.full)return labels;
 const centerScale=centerPortraitScale(selectedId);
 const portraits=nodes.map((node,i)=>{
  const [x,y]=radialSlot(i,layout,nodes);
  const r=nodeGeometry(node).radius*nodeDepthScale(node,i,layout,nodes)*nodeFocusScale(selectedId,node,i,layout,nodes);
  return {x,y,r:r+4};
 });
 const circles=[...portraits,{x:620,y:205,r:HIERARCHY.overview.center.radius*centerScale+4}];
 const occupied=[{x:555,y:overviewCoreNameY(centerScale)-46,w:130,h:62}];
 const fits=box=>
  occupied.every(b=>box.x+box.w<=b.x || b.x+b.w<=box.x || box.y+box.h<=b.y || b.y+b.h<=box.y) &&
  circles.every(({x,y,r})=>Math.hypot(Math.max(box.x-x,0,x-box.x-box.w),Math.max(box.y-y,0,y-box.y-box.h))>=r);

 const pending=[];
 labels.forEach((label,i)=>{
  const box=nameBox(label);
  if(fits(box))occupied.push(box);
  else pending.push(i);
 });
 for(const i of pending){
  const original=labels[i],portrait=portraits[i],origin=nameBox(original);
  const middleY=portrait.y+original.size*.35-(original.lines.length-1)*original.lineHeight/2;
  let nearest=null,distance=Infinity;
  const tryPosition=(x,y,anchor)=>{
   const candidate={...original,x,y,anchor},box=nameBox(candidate);
   const d=(box.x-origin.x)**2+(box.y-origin.y)**2;
   if(d<distance&&fits(box)){nearest=candidate;distance=d;}
  };
  // Try positions around this node, keeping the closest clear reading position.
  for(const gap of [10,24,40]){
   const r=portrait.r+gap;
   for(const offset of [0,-original.size,original.size]){
    tryPosition(portrait.x+offset,portrait.y-r-(original.lines.length-1)*original.lineHeight,'middle');
    tryPosition(portrait.x+offset,portrait.y+r+original.size,'middle');
    tryPosition(portrait.x+r,middleY+offset,'start');
    tryPosition(portrait.x-r,middleY+offset,'end');
   }
  }
  labels[i]=nearest||original;
  occupied.push(nameBox(labels[i]));
 }
 return labels;
}
