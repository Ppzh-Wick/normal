// Model coordinates are in relative units. The terrace and wire models explain
// how to read Li's materials; neither encodes measured field elevations.
const TAU = Math.PI * 2;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const polygon = (vertices, fill, edge, width = 1) => ({vertices, fill, edge, width});
const line = (vertices, edge, width = 1) => ({vertices, edge, width});

function base(width, depth, bottom, height, tones) {
  const outline = y => [[-width,y,-depth],[width,y,-depth],[width,y,depth],[-width,y,depth]];
  const low = outline(bottom), high = outline(bottom + height);
  const faces = low.map((p, i) => {
    const k = (i+1)%4;
    return polygon([p,low[k],high[k],high[i]], tones[i%2]);
  });
  faces.push(polygon(high, tones[2]));
  return faces;
}

function paperSheets(separation) {
  const faces = [];
  const count = 30;
  const top = .026 * count;
  function edge(i, x, z) {
    const loose = Math.max(0, i - (count-6));
    const wave = .07*Math.sin(x*1.2+z*.3)+.014*Math.sin(2.6*x-z+i*.12);
    const raisedCorner = Math.pow(Math.max(0, (x+3)/6),4) * (z+1.8)/3.6;
    return [x + Math.sin(i*2.2)*.032 + loose*.031*separation,
      .026*i + wave + raisedCorner*(.11+separation*loose*.14) + separation*loose*.26,
      z+Math.cos(i*2.4)*.026];
  }
  for(let i=0;i<count;i++) {
    const vertices = [];
    for(let j=0;j<19;j++) vertices.push(edge(i, -3+j/3, -1.8));
    for(let j=1;j<=6;j++) vertices.push(edge(i, 3,-1.8+.6*j));
    for(let j=1;j<=18;j++) vertices.push(edge(i, 3-j/3,1.8));
    for(let j=1;j<6;j++) vertices.push(edge(i,-3,1.8-.6*j));
    const tone = 214 + 11*Math.sin(i*2.27);
    const tint = i===12 ? '#a55239' : 'rgb('+Math.round(tone+14)+','+Math.round(tone+6)+','+Math.round(tone-14)+')';
    faces.push(polygon(vertices,tint,i===12?'#8c422c':'rgba(84,65,40,.42)',.67));
  }
  return {groups:[faces], focus:1.1, radius:4.4,
    anchors:[edge(count-1,1.5,.3),edge(12,-1.1,1.8),[-2.8,top*.9,-.3]]};
}

function riverBed() {
  const walls=[], surfaces=[];
  const length=3.3, depth=2.15, sampleCount=36;
  const center = x => .49*Math.sin(1.45*x-.3)+.22*Math.sin(.66*x+.2);
  function point(x, side, ratio, height) {
    const mid=center(x);
    return [x,height,mid + ratio*(side*depth-mid)];
  }
  const palette=['#76918d','#c4b195','#d2bb8f','#d9c89a','#dfd1a8'];
  const risers=['#506e69','#967a5d','#ad9169','#b09a78','#b9a484'];
  const levels=[.14,.29,.53,.83,1.1];
  const breaks=[0,.125,.32,.54,.76,1];
  for(const side of [-1,1]) {
    for(let band=0;band<levels.length;band++) {
      const y=levels[band];
      for(let j=0;j<sampleCount;j++) {
        const a=(j/sampleCount*2-1)*length,b=((j+1)/sampleCount*2-1)*length;
        const p=point(a,side,breaks[band],y),q=point(b,side,breaks[band],y);
        const r=point(b,side,breaks[band+1],y),s=point(a,side,breaks[band+1],y);
        surfaces.push(polygon([p,q,r,s],palette[band],palette[band],.55));
        if(band) surfaces.push(polygon([p,q,point(b,side,breaks[band],levels[band-1]),
          point(a,side,breaks[band],levels[band-1])],risers[band],risers[band],.48));
        if(band===levels.length-1) walls.push(polygon([r,s,point(a,side,1,-.05),point(b,side,1,-.05)],risers[band],risers[band],.65));
        if(j===0||j===sampleCount-1) {
          const x=j===0?a:b;
          walls.push(polygon([point(x,side,breaks[band],y),point(x,side,breaks[band+1],y),
            point(x,side,breaks[band+1],-.05),point(x,side,breaks[band],-.05)],risers[band]));
        }
      }
      const crease=[];
      for(let j=0;j<=sampleCount;j++) crease.push(point((2*j/sampleCount-1)*length,side,breaks[band+1],y+.002));
      // Short segments sort with the matching terrace under any viewing angle.
      for(let j=1;j<crease.length;j++) surfaces.push(line([crease[j-1],crease[j]],'rgba(77,67,48,.38)',.75));
    }
  }
  return {groups:[base(length+.045,depth+.045,-.2,.15,['#513f31','#6c5944','#9c876c']),[...walls,...surfaces]],
    focus:.55,radius:4.35,anchors:[point(-2.15,1,0,levels[0]),point(-1.1,1,.44,levels[2]),point(.2,-1,.86,levels[4])]};
}

function teachingFrame() {
  const rods=[], threads=[], shadows=[];
  const wave=(x,z)=>.55+.61*Math.cos(x*1.26+z*.27)+.18*Math.sin(z*1.15+.6);
  const cap=(x,z)=>.44+wave(x,z)+1.03;
  for(let i=0;i<=14;i++) {
    const x=-2.88+i*5.76/14;
    for(let j=0;j<=8;j++) {
      const z=-1.65+j*3.3/8;
      rods.push(line([[x,.23,z],[x,cap(x,z),z]], '#bdb691',1.2));
      shadows.push(line([[x,.23,z],[Math.min(3.2,x+cap(x,z)*.23),.23,Math.min(1.94,z+cap(x,z)*.11)]],'rgba(84,58,35,.25)',1.1));
      if (j%2===0 && i%2===0) {
        rods.push(line([[x-.035,cap(x,z),z],[x+.035,cap(x,z),z]],'#f0deac',1.35));
      }
      for(let layer=0;layer<3;layer++){
        const y=wave(x,z)+.33+layer*.39;
        const color=['#bcb09a','#ba6747','#ecdbb8'][layer];
        if(i<14) {
          const xx=x+5.76/14;
          threads.push(line([[x,y,z],[xx,wave(xx,z)+.33+layer*.39,z]],color,1.35));
        }
        if(j<8 && (i%2===0 || layer===2)) {
          const zz=z+3.3/8;
          threads.push(line([[x,y,z],[x,wave(x,zz)+.33+layer*.39,zz]],color,1));
        }
      }
    }
  }
  return {groups:[base(3.33,2.06,-.12,.18,['#6e523d','#927655','#aa9274']),
    base(3.22,1.95,.06,.16,['#9b805e','#b29670','#c7af82']),shadows,[...rods,...threads]],
    focus:1.1,radius:4.35,anchors:[[2.52,.63,1.65],[0,wave(0,-.83)+1.11,-.83],[-1.64,wave(-1.64,.82)+.72,.82]]};
}

export const objectDefaults = {
  'classroom-chapter': {yaw:.54,pitch:.39},
  'river-chapter': {yaw:-.47,pitch:.76},
  'campus-chapter': {yaw:.56,pitch:.43}
};
const observationViews = {
  'classroom-chapter': [[.43,.6],[-.12,.13],[-.8,.38]],
  'river-chapter': [[-.47,.83],[.22,.64],[-2.55,.72]],
  'campus-chapter': [[.44,.43],[.75,.62],[-.75,.27]]
};

export function mountObservation(canvas, markerNodes, chapterId) {
  const context=canvas.getContext('2d',{alpha:true});
  if (!context) return null;
  const initial=objectDefaults[chapterId];
  let yaw=initial.yaw,pitch=initial.pitch,zoom=1,separation=.85,requested=0,destroyed=false;
  let transition=null;
  let geometry=(chapterId==='river-chapter'?riverBed():chapterId==='campus-chapter'?teachingFrame():paperSheets(separation));
  let width=0,height=0,dpr=1;
  let grain=null;
  const texture=new Image();
  texture.onload=()=>{
    if(destroyed)return;
    grain=context.createPattern(texture,'repeat');
    queue();
  };
  texture.src=import.meta.env.BASE_URL+'li-paper/paper-grain.webp';

  function draw(now){
    requested=0;
    if(destroyed||width<1||height<1)return;
    if(transition){
      const t=clamp((now-transition.start)/360,0,1);
      const eased=t*t*(3-2*t);
      yaw=transition.yaw+transition.dy*eased;
      pitch=transition.pitch+transition.dp*eased;
      if(t<1)queue();else transition=null;
    }
    context.setTransform(dpr,0,0,dpr,0,0);
    context.clearRect(0,0,width,height);
    const ax=Math.cos(yaw), az=Math.sin(yaw), cy=Math.cos(pitch), sy=Math.sin(pitch);
    const scale=Math.min(width*.84,height*1.23)/(geometry.radius*2)*zoom;
    const cx=width*.5,center=height*.48;
    function project([x,y,z]) {
      const distance=x*az+z*ax, ry=y-geometry.focus, front=distance*cy+ry*sy;
      const factor=scale/(1-front/24);
      return [cx+(x*ax-z*az)*factor,center+(distance*sy-ry*cy)*factor,front];
    }
    const shade=project([.2,-.24,0]);
    context.save();
    context.translate(shade[0],shade[1]+scale*.07);
    context.scale(Math.max(1,scale*4.9),Math.max(1,scale*(.7+sy*2.3)));
    const shadow=context.createRadialGradient(0,0,.08,0,0,1);
    shadow.addColorStop(0,'rgba(0,0,0,.55)');shadow.addColorStop(.55,'rgba(0,0,0,.27)');shadow.addColorStop(1,'rgba(0,0,0,0)');
    context.fillStyle=shadow;context.fillRect(-1,-1,2,2);context.restore();

    context.lineJoin='round';
    context.lineCap='round';
    for(const group of geometry.groups) {
      const shapes=group.map(face=>{
        const points=face.vertices.map(project);
        return {face,points,depth:points.reduce((d,p)=>d+p[2],0)/points.length};
      });
      shapes.sort((a,b)=>a.depth-b.depth);
      for(const {face,points} of shapes) {
        context.beginPath();context.moveTo(points[0][0],points[0][1]);
        for(let i=1;i<points.length;i++)context.lineTo(points[i][0],points[i][1]);
        if(face.fill){
          context.closePath();
          context.fillStyle=face.fill;
          context.fill();
        }
        if(face.edge){
          context.strokeStyle=face.edge;context.lineWidth=face.width;context.stroke();
        }
      }
    }
    // Project the side light and a subtle paper grain only onto the specimen.
    context.save();
    context.globalCompositeOperation='source-atop';
    const light=context.createLinearGradient(cx-scale*3,center-scale*2,cx+scale*2.5,center+scale*2.2);
    light.addColorStop(0,'rgba(255,250,229,.22)');
    light.addColorStop(.42,'rgba(255,244,211,.045)');
    light.addColorStop(1,'rgba(44,36,27,.32)');
    context.fillStyle=light;
    context.fillRect(0,0,width,height);
    if(grain){context.globalAlpha=.07;context.fillStyle=grain;context.fillRect(0,0,width,height);}
    context.restore();
    geometry.anchors.forEach((position,i)=>{
      const [x,y]=project(position);
      const node=markerNodes[i]; if(!node)return;
      node.style.left=x+'px';node.style.top=y+'px';
      node.style.visibility=(x<14||x>width-14||y<14||y>height-14)?'hidden':'visible';
    });
  }
  function queue(){if(!requested&&!destroyed)requested=requestAnimationFrame(draw);}
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(!width||!height)return;
    dpr=Math.min(window.devicePixelRatio||1,1.65,2000/width,1450/height);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);queue();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);resize();
  return {
    rotate(dx,dy){transition=null;yaw=(yaw+dx)%TAU;pitch=clamp(pitch+dy,.085,1.35);queue();},
    focus(index){
      const [nextYaw,nextPitch]=observationViews[chapterId][index];
      const dy=Math.atan2(Math.sin(nextYaw-yaw),Math.cos(nextYaw-yaw));
      if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('li-reading')){
        transition=null;yaw=nextYaw;pitch=nextPitch;
      }else{
        transition={start:performance.now(),yaw,pitch,dy,dp:nextPitch-pitch};
      }
      queue();
    },
    zoomBy(delta){zoom=clamp(zoom+delta,.7,1.85);queue();return zoom;},
    setSeparation(value){separation=clamp(value,0,1);geometry=paperSheets(separation);queue();},
    reset(){transition=null;yaw=initial.yaw;pitch=initial.pitch;zoom=1;separation=.85;if(chapterId==='classroom-chapter')geometry=paperSheets(separation);queue();},
    dispose(){destroyed=true;texture.onload=null;cancelAnimationFrame(requested);observer.disconnect();}
  };
}
