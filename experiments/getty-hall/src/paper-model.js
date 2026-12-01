// Project individual curved sheets onto a perspective camera. Redrawing only on
// input lets a paused demonstration cost nothing, including in software Safari.
const bound = (value, from, to) => Math.max(from, Math.min(to, value));
const ease = value => value * value * (3 - 2 * value);
const ramp = (progress, from, to) => ease(bound((progress - from) / (to - from), 0, 1));

const baseCount = 26;
const looseCount = 6;
const halfWidth = 3.7;
const halfDepth = 2.22;
const thickness = 0.018;
const sides = 32;

// The actual edges are gently cockled; the surfaces stay nearly flat at rest.
// Precompute the outline so that scrolling only projects existing vertices.
function makeSheet(index) {
  const seed = index * 1.618;
  function point(x, z) {
    const u = x / halfWidth;
    const v = z / halfDepth;
    const phase = seed * 0.19;
    const edgeWave = Math.sin(3.6 * u + 0.18 * v + phase) * .022
      + Math.sin(7.2 * u - v * .7 + phase) * .009;
    const crest = .094 * Math.sin(2.28 * u - .7 * v)
      + .046 * Math.cos(4.6 * u + .35 * v);
    const corner = Math.pow(Math.max(0, (u + 1) * .5), 3.4)
      * Math.pow((v + 1) * .5, 2);
    const tip = Math.pow((1 - u) * .5, 2.7) * Math.pow((1 - v) * .5, 2.3);
    return {x, z, rise: crest + edgeWave, curl: corner * .62 + tip * .27,
      ripple: .12 * Math.sin(u * 2 + v * .7 + seed) + corner * .08};
  }
  const front = [], back = [], left = [], right = [];
  for (let i = 0; i <= sides; i++) {
    const x = (2 * i / sides - 1) * halfWidth;
    front.push(point(x, halfDepth)); back.push(point(x, -halfDepth));
  }
  for (let i = 0; i <= 9; i++) {
    const z = (2 * i / 9 - 1) * halfDepth;
    left.push(point(-halfWidth, z)); right.push(point(halfWidth, z));
  }
  return {
    front, back, left, right, seed,
    outerLip: [...left, ...front.slice(1), ...front.map(v => point(v.x, halfDepth-.24)).reverse(),
      ...left.map(v => point(-halfWidth+.24, v.z)).reverse()],
    contour: [...back, ...right.slice(1), ...front.slice(0,-1).reverse(), ...left.slice(1,-1).reverse()],
    grain: Math.sin(seed * 24.7) * 7,
  };
}
const paper = Array.from({length: baseCount + looseCount}, (_, i) => makeSheet(i));

function fillPath(ctx, path, paint) {
  ctx.fillStyle = paint;
  ctx.fill(path);
}
function tone(value, tint = 0) {
  return 'rgb('+Math.round(value + tint)+','+Math.round(value - 5)+','+Math.round(value - 17 - tint)+')';
}

export function makePaperModel(canvas) {
  const ctx = canvas.getContext('2d', {alpha: false});
  if (!ctx) return null;
  const texture = new Image();
  let pattern, disposed = false;
  let width = 0, height = 0, ratio = 1, last = null;
  let floor;

  texture.onload = () => {
    if (disposed) return;
    pattern = ctx.createPattern(texture, 'repeat');
    if (last !== null) draw(last);
  };
  texture.src = import.meta.env.BASE_URL + 'li-paper/paper-grain.webp';

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 1.65, 1720 / Math.max(1, width),
      Math.sqrt(1900000 / Math.max(1, width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    floor = document.createElement('canvas');
    floor.width = canvas.width;
    floor.height = canvas.height;
    const env = floor.getContext('2d', {alpha:false});
    env.scale(ratio, ratio);
    const light = env.createRadialGradient(width * .27, height * .21, 0,
      width * .40, height * .47, Math.max(width * .75, height * .87));
    light.addColorStop(0, '#35413e');
    light.addColorStop(.38, '#253330');
    light.addColorStop(.78, '#162321');
    light.addColorStop(1, '#0c1717');
    env.fillStyle = light;
    env.fillRect(0,0,width,height);
  }

  function draw(progress) {
    last = progress;
    if (!width || !height) return;
    const turn = ramp(progress, .16, .96);
    const azimuth = -.50 + .38 * turn;
    const elevation = .34 - .26 * turn;
    const ax = Math.cos(azimuth), az = Math.sin(azimuth);
    const cy = Math.cos(elevation), sy = Math.sin(elevation);
    const aimY = 1.25 - 1.01 * turn;
    const zoom = Math.min(width * (.65 + .21 * turn) / 8.7, height * (.55 + .21 * turn) / 4.9);
    const cx = width * .5, centerY = height * .48;
    const distance = 24;
    function project(x, y, z) {
      const depth = az * x + ax * z;
      const relativeY = y - aimY;
      const factor = zoom / (1 - (depth * cy + relativeY * sy) / distance);
      return [cx + (ax * x - az * z) * factor, centerY + (depth * sy - relativeY * cy) * factor];
    }
    ctx.drawImage(floor,0,0,width,height);

    // The shadow belongs to the stack, following the screen projection as the
    // viewer lowers their line of sight.
    const [shadowX, shadowY] = project(.06, -.12, .08);
    ctx.save();
    ctx.translate(shadowX, shadowY + zoom * .09);
    ctx.rotate(az * .14);
    ctx.scale(zoom * 5.6, zoom * (.62 + sy * 2.5));
    const pool = ctx.createRadialGradient(0,0,.22,0,0,1);
    pool.addColorStop(0,'rgba(3,11,10,.75)');
    pool.addColorStop(.62,'rgba(3,11,10,.42)');
    pool.addColorStop(1,'rgba(3,11,10,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();

    paper.forEach((sheet, index) => {
      const movable = index >= baseCount;
      const loose = Math.max(0, index - baseCount);
      const air = movable ? 1 - ramp(progress, .035 + .067 * loose, .34 + .069 * loose) : 0;
      const floatHeight = air * (.15 + .46 * loose);
      const gap = thickness * index + floatHeight;
      const skewX = .045 * Math.sin(sheet.seed) + air * (.12 + .12 * loose);
      const skewZ = .04 * Math.cos(sheet.seed) - air * .20;
      const spin = .005 * Math.sin(sheet.seed * 2) + air * .017 * (loose - 2);
      const cos = Math.cos(spin), sin = Math.sin(spin);
      const riseScale = Math.min(1, (index + 2) / 12);
      const curl = .07 + air * (.45 + loose * .13);
      function position(vertex, dy = 0) {
        const {x, z} = vertex;
        return project(x*cos-z*sin+skewX, gap + dy + vertex.rise * riseScale
          + vertex.curl * curl + vertex.ripple * air, x*sin+z*cos+skewZ);
      }
      function outline(vertices, dy = 0, close = true) {
        const path = new Path2D();
        vertices.forEach((vertex, j) => {
          const [x,y] = position(vertex, dy);
          if (j === 0) path.moveTo(x,y);
          else path.lineTo(x,y);
        });
        if(close) path.closePath();
        return path;
      }
      // Only the exposed rim and cut edges of each underlying sheet
      // need filling. This avoids painting the same paper surface 26 times.
      const visibleTop = movable || index === baseCount - 1;
      const red = index === 9 || index === 10;
      if (!visibleTop) {
        fillPath(ctx,outline(sheet.outerLip),tone(164 + sheet.grain,4));
      } else {
        const face = outline(sheet.contour);
        const [xb,yb] = position(sheet.back[4]);
        const [xf,yf] = position(sheet.front[sides - 2]);
        const light = ctx.createLinearGradient(xb,yb,xf,yf);
        const uppermost = index === paper.length - 1;
        const shade = uppermost ? 233 : 188 + 8 * Math.sin(index * 1.4);
        light.addColorStop(0,tone(shade - (uppermost ? 23 : 46),4));
        light.addColorStop(.21,tone(shade - 5,5));
        light.addColorStop(.56,tone(shade + 9,2));
        light.addColorStop(.8,tone(shade + (uppermost ? 0 : 18),3));
        light.addColorStop(1,tone(shade + (uppermost ? -16 : 28),5));
        fillPath(ctx,face,light);
        if (pattern && (uppermost || air > .08)) {
          ctx.save();
          ctx.clip(face);
          ctx.globalCompositeOperation = 'soft-light';
          ctx.globalAlpha = .57;
          ctx.translate(sheet.seed * 6, sheet.seed * 3);
          ctx.fillStyle = pattern;
          ctx.fillRect(-sheet.seed*6,-sheet.seed*3,width,height);
          ctx.restore();
        }
      }
      for (const [edge, side] of [[sheet.left,true],[sheet.front,false]]) {
        const line = outline(edge,0,false);
        for (let j = edge.length - 1; j >= 0; j--) {
          const [x,y] = position(edge[j], -thickness * .90);
          line.lineTo(x,y);
        }
        line.closePath();
        fillPath(ctx,line,red ? (side ? '#9c4e3c' : '#b7644a') :
          tone((side ? 158 : 186) + sheet.grain + .4 * index, 4));
        const lip = outline(edge,0,false);
        ctx.lineWidth = Math.max(.45, zoom * .006);
        ctx.strokeStyle = red ? '#c97a5b' : tone((side ? 190 : 218) + sheet.grain,2);
        ctx.stroke(lip);
      }
    });
  }
  return {draw, resize, dispose() { disposed = true; texture.onload = null; }};
}
