import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync}from'node:fs';
import{HIERARCHY,atlasRings,nodeTier,nodeGeometry,radialSlot,overviewNameLayout,overviewNames,overviewCoreNameY,ringFor,nodeDepthScale,orbitCoordinates,nodeFocusScale}from'../src/components/relationHierarchy.mjs';
const data=JSON.parse(readFileSync(new URL('../src/data.json',import.meta.url))),curated=['stille','berlin','chengdu','sichuan-map','jialing','guo-lingzhi','zhou-tingru','arnold-heim'];
const layouts=['full','desktop','wide','compact','wideDetail'];
const nodes=[...data.graph.nodes].sort((a,b)=>(curated.includes(a.id)?curated.indexOf(a.id):100)-(curated.includes(b.id)?curated.indexOf(b.id):100)).sort((a,b)=>data.graph.categories.findIndex(c=>c.id===a.category)-data.graph.categories.findIndex(c=>c.id===b.category));
test('desktop layouts widen the orbits and preserve multiline name spacing in detail views',()=>{
 assert.equal(atlasRings(false),atlasRings('full'));
 assert.equal(atlasRings(true),atlasRings('compact'));
 const i=nodes.findIndex(node=>node.id==='chengdu');
 for(const layout of layouts){
  const rings=atlasRings(layout),label=overviewNameLayout(nodes[i],i,layout,false,nodes);
  const detail=layout==='compact'||layout==='wideDetail';
  assert.equal(ringFor(nodes[i],layout),rings.other);
  assert.equal(ringFor(nodes.find(node=>node.category==='people'),layout),rings.people);
  assert.equal(label.lines.length,2);
  const spacing=detail?1.7:layout==='full'?1.4:1.6;
  assert.equal(label.lineHeight,Math.ceil(label.size*spacing));
 }
 for(const tier of ['people','other']){
  assert.ok(atlasRings('desktop')[tier].rx>atlasRings('full')[tier].rx);
  assert.ok(atlasRings('wide')[tier].rx>atlasRings('desktop')[tier].rx);
  assert.ok(atlasRings('wideDetail')[tier].rx>atlasRings('compact')[tier].rx);
 }
});
test('all 24 records use category-based display tiers, including people without photographs',()=>{
 assert.equal(nodes.length,24);assert.equal(nodes.filter(n=>nodeTier(n)===2).length,13);assert.equal(nodes.filter(n=>nodeTier(n)===3).length,11);
 for(const id of['xu-kaili','lu-dengshi','wu-yansheng'])assert.equal(nodeTier(nodes.find(n=>n.id===id)),2);
 for(const id of['berlin','jialing','sichuan-map','petroleum-geology'])assert.equal(nodeTier(nodes.find(n=>n.id===id)),3);
});
test('three portrait sizes remain ordered when unselected in both modes',()=>{
 for(const mode of['overview','category']){const g=HIERARCHY[mode];assert.ok(g.center.radius>g.person.radius);assert.ok(g.person.radius>g.entity.radius);}
});
test('unselected overview avatar pairs retain their original clear layout',()=>{
 for(const layout of layouts)for(const selected of[null])for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
  const a=radialSlot(i,layout),b=radialSlot(j,layout),space=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const radius=nodeGeometry(nodes[i]).radius*nodeDepthScale(nodes[i],i,layout,nodes)*nodeFocusScale(selected,nodes[i],i,layout,nodes)+nodeGeometry(nodes[j]).radius*nodeDepthScale(nodes[j],j,layout,nodes)*nodeFocusScale(selected,nodes[j],j,layout,nodes);
  assert.ok(space>=radius+1,`${layout}/${selected}/${nodes[i].id}/${nodes[j].id}: ${space-radius}`);
 }
});
test('all ring portraits clear the central name, including selected portraits',()=>{
 for(const layout of layouts)for(const selected of[false,true])for(let i=0;i<nodes.length;i++){
  const[x,y]=radialSlot(i,layout,nodes),radius=nodeGeometry(nodes[i]).radius*nodeDepthScale(nodes[i],i,layout,nodes)*nodeFocusScale(selected?nodes[i].id:null,nodes[i],i,layout,nodes),r={x:560,y:overviewCoreNameY(selected?1.22:1)-36,w:120,h:42};
  const dx=x-Math.max(r.x,Math.min(x,r.x+r.w)),dy=y-Math.max(r.y,Math.min(y,r.y+r.h));
  assert.ok(Math.hypot(dx,dy)>=radius,`${layout}/${selected}/${nodes[i].id}`);
 }
});
test('every person belongs to one inner ellipse and every non-person to one outer ellipse',()=>{
 for(const layout of layouts)for(const records of[nodes,nodes.filter(n=>['stille','guo-lingzhi','berlin','chengdu'].includes(n.id))])for(let i=0;i<records.length;i++){
  const[x,y]=orbitCoordinates(...radialSlot(i,layout,records),true),ring=ringFor(records[i],layout);
  assert.ok(Math.abs(((x-620)/ring.rx)**2+((y-205)/ring.ry)**2-1)<1e-9);
 }
});
test('names clear every portrait after any record is selected in either desktop folio',()=>{
 const groups=[nodes,
  ...data.graph.categories.map(category=>nodes.filter(n=>n.category===category.id).map(n=>({...n,visualTier:2}))),
  nodes.filter(n=>n.name.includes('大学')||n.name.includes('研究'))];
 for(const group of groups)for(const layout of ['compact','wideDetail'])for(const selected of group){
  const labels=overviewNames(group,layout,selected.id);
  const portraits=group.map((node,i)=>{
   const [x,y]=radialSlot(i,layout,group);
   const radius=nodeGeometry(node).radius*nodeDepthScale(node,i,layout,group)*nodeFocusScale(selected.id,node,i,layout,group);
   return {id:node.id,x,y,radius};
  });
  portraits.push({id:'center',x:620,y:205,radius:HIERARCHY.overview.center.radius*1.22});
  const bounds=labels.map(label=>{
   const width=Math.max(...label.lines.map(line=>line.length))*label.size;
   const left=label.x-(label.anchor==='middle'?width/2:label.anchor==='end'?width:0);
   return {left:left-2,right:left+width+2,top:label.y-label.size*1.12,bottom:label.y+(label.lines.length-1)*label.lineHeight+label.size*.35};
  });
  bounds.forEach((box,i)=>{
   const description=layout+'/'+selected.id+'/'+group[i].id;
   for(const p of portraits){
    const dx=Math.max(box.left-p.x,0,p.x-box.right),dy=Math.max(box.top-p.y,0,p.y-box.bottom);
    assert.ok(Math.hypot(dx,dy)>=p.radius+2,description+' covers '+p.id);
   }
   for(const other of bounds.slice(0,i))assert.ok(box.right<=other.left||other.right<=box.left||box.bottom<=other.top||other.bottom<=box.top,description+' overlaps another name');
  });
 }
});

test('ordinary overview labels do not cover another record portrait',()=>{
 for(const layout of layouts)for(let i=0;i<nodes.length;i++){
  const l=overviewNameLayout(nodes[i],i,layout,false),w=Math.max(...l.lines.map(s=>s.length))*l.size,r={x:l.x-(l.anchor==='middle'?w/2:l.anchor==='end'?w:0),y:l.y-l.size,w,h:l.size+(l.lines.length-1)*l.lineHeight};
  for(let j=0;j<nodes.length;j++)if(i!==j){const[x,y]=radialSlot(j,layout),radius=nodeGeometry(nodes[j]).radius*nodeDepthScale(nodes[j],j,layout,nodes);const dx=x-Math.max(r.x,Math.min(x,r.x+r.w)),dy=y-Math.max(r.y,Math.min(y,r.y+r.h));assert.ok(Math.hypot(dx,dy)>=radius,`${layout}/${nodes[i].id} label on ${nodes[j].id}`);}
 }
});

test('overview names stay separate in every layout',()=>{
 for(const layout of layouts){
  const boxes=nodes.map((n,i)=>{const l=overviewNameLayout(n,i,layout,false),w=Math.max(...l.lines.map(s=>s.length))*l.size;return{id:n.id,x:l.x-(l.anchor==='middle'?w/2:l.anchor==='end'?w:0),y:l.y-l.size,w,h:l.size+(l.lines.length-1)*l.lineHeight};});
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];assert.ok(!(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h),`${layout}/${a.id}/${b.id}`);}
 }
});

test('orbital depth retains a visible three-tier size margin even during entity focus',()=>{
 for(const layout of layouts){
 const people=nodes.map((n,i)=>nodeTier(n)===2?nodeGeometry(n).radius*nodeDepthScale(n,i,layout,nodes):null).filter(Boolean);
 const entities=nodes.map((n,i)=>nodeTier(n)===3?nodeGeometry(n).radius*nodeDepthScale(n,i,layout,nodes):null).filter(Boolean);
 assert.ok(Math.min(...people)>Math.max(...entities)*1.55*1.1);
 assert.ok(HIERARCHY.overview.center.radius>Math.max(...people)*1.55);
 assert.ok(Math.max(...people)/Math.min(...people)>1.17);
 }
});
test('orbital lighting is static decorative SVG, without continuous animation machinery',()=>{
 const source=readFileSync(new URL('../src/components/OrbitTheatre.jsx',import.meta.url),'utf8');
 assert.doesNotMatch(source,/requestAnimationFrame|setInterval|useEffect|addEventListener|<canvas/);
 assert.match(source,/aria-hidden=\"true\"/);assert.match(source,/pointerEvents=\"none\"/);
});

test('decorative lighting cannot visually connect peripheral nodes',()=>{
 const source=readFileSync(new URL('../src/components/OrbitTheatre.jsx',import.meta.url),'utf8');
 assert.doesNotMatch(source,/<path\b/);
 const css=readFileSync(new URL('../src/galaxy.css',import.meta.url),'utf8');
 assert.match(css,/\.atlas-orbit-measure\{fill:none;stroke:none\}/);
});


test('each selected person or entity exactly matches the focused center; switching and cancel restore all others',()=>{
 for(const overview of [true,false])for(const layout of layouts)for(const selected of [null,...nodes.map(n=>n.id)]){
  for(let i=0;i<nodes.length;i++){
   const n=nodes[i],scale=nodeFocusScale(selected,n,i,layout,nodes,overview),base=nodeGeometry(n,overview).radius*(overview?nodeDepthScale(n,i,layout,nodes):1);
   if(selected===n.id)assert.ok(Math.abs(base*scale-HIERARCHY[overview?'overview':'category'].center.radius*1.22)<1e-9);
   else assert.equal(scale,1);
  }
 }
});
