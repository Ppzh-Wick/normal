import * as THREE from 'three';

const TAU = Math.PI * 2;
const rad = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;

function material(color, options) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...options });
}

function addMesh(group, geometry, surface, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function box(group, size, position, surface) {
  return addMesh(group, new THREE.BoxGeometry(...size), surface, position);
}

// Assemble small architectural faces into one draw call while retaining sharp, folded edges.
function faces() {
  const positions = [];
  const colors = [];
  const color = new THREE.Color();
  return {
    quad(a, b, c, d, tint) {
      color.set(tint);
      for (const point of [a, b, d, b, c, d]) {
        positions.push(...point);
        colors.push(color.r, color.g, color.b);
      }
    },
    build(group, options = {}) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      return addMesh(group, geometry, material(0xffffff, {
        side: THREE.DoubleSide, vertexColors: true, ...options
      }));
    }
  };
}

function tabletop(group, width, depth) {
  box(group, [width - 0.14, 0.12, depth - 0.14], [0, 0.07, 0], material(0x856e57));
  box(group, [width, 0.13, depth], [0, 0.19, 0], material(0xc7ac83));
  box(group, [width - 0.07, 0.045, depth - 0.07], [0, 0.276, 0], material(0xdfcba8));
}

function interior() {
  const group = new THREE.Group();
  tabletop(group, 8.8, 6.5);
  const shells = faces();
  const chairs = [];
  const ellipse = (angle, radius, height) => [
    Math.sin(angle) * 3.85 * radius, height, Math.cos(angle) * 2.79 * radius - 0.02
  ];

  function bank(start, end, rear) {
    const count = rear ? 4 : 7;
    const depth = rear ? 0.075 : 0.074;
    for (let row = 0; row < count; row++) {
      const inside = (rear ? 0.56 : 0.43) + row * depth;
      const outside = inside + depth;
      const top = 0.41 + row * (rear ? 0.074 : 0.115);
      const innerEdge = 0.42;
      const segments = 12;
      for (let s = 0; s < segments; s++) {
        const a = THREE.MathUtils.lerp(start, end, s / segments);
        const b = THREE.MathUtils.lerp(start, end, (s + 1) / segments);
        shells.quad(ellipse(a, inside, top), ellipse(a, outside, top),
          ellipse(b, outside, top), ellipse(b, inside, top), row % 2 ? 0xddbd86 : 0xe5c99c);
        shells.quad(ellipse(a, inside, top - 0.115), ellipse(a, inside, top),
          ellipse(b, inside, top), ellipse(b, inside, top - 0.115), 0xbc9469);
      }
      for (const angle of [start, end]) {
        shells.quad(ellipse(angle, inside, innerEdge), ellipse(angle, outside, innerEdge),
          ellipse(angle, outside, top), ellipse(angle, inside, top), 0xc3a57e);
      }
      const seatCount = Math.max(4, Math.floor((end - start) * (inside + depth / 2) * 19));
      for (let s = 0; s < seatCount; s++) {
        const a = THREE.MathUtils.lerp(start, end, (s + 0.5) / seatCount);
        chairs.push([ellipse(a, inside + depth * 0.51, top + 0.047), a]);
      }
    }
    const outer = (rear ? 0.56 : 0.43) + count * depth;
    const wallHeight = rear ? 0.82 : 1.21;
    for (let s = 0; s < 14; s++) {
      const a = THREE.MathUtils.lerp(start, end, s / 14);
      const b = THREE.MathUtils.lerp(start, end, (s + 1) / 14);
      shells.quad(ellipse(a, outer, 0.3), ellipse(a, outer, wallHeight),
        ellipse(b, outer, wallHeight), ellipse(b, outer, 0.3), 0xad8963);
      shells.quad(ellipse(a, outer, wallHeight), ellipse(a, outer + 0.014, wallHeight),
        ellipse(b, outer + 0.014, wallHeight), ellipse(b, outer, wallHeight), 0xe4c89f);
    }
  }

  const boundaries = [-139, -110, -76, -40, -12, 16, 46, 79, 111, 139];
  for (let i = 1; i < boundaries.length; i++) {
    bank(rad(boundaries[i - 1] + 1.4), rad(boundaries[i] - 1.4), false);
  }
  bank(rad(144), rad(177), true);
  bank(rad(183), rad(216), true);
  shells.build(group);
  const seatGeometry = new THREE.BoxGeometry(0.105, 0.085, 0.07);
  const seats = new THREE.InstancedMesh(seatGeometry, material(0x946648), chairs.length);
  const chair = new THREE.Object3D();
  chairs.forEach(([position, angle], index) => {
    chair.position.set(...position);
    chair.rotation.y = angle;
    chair.updateMatrix();
    seats.setMatrixAt(index, chair.matrix);
  });
  seats.receiveShadow = true;
  group.add(seats);

  // The orchestra platform is separated from the audience by an uninterrupted aisle.
  const stage = addMesh(group, new THREE.CylinderGeometry(1, 1, 0.13, 56),
    material(0xb68d60), [0, 0.39, -0.18]);
  stage.scale.set(1.34, 1, 0.84);
  for (let row = 0; row < 2; row++) {
    box(group, [1.56 - row * 0.22, 0.065, 0.24], [0, 0.477 + row * 0.064, -0.53 - row * 0.15], material(0xd9b27e));
  }

  const wood = material(0xe5ca9d);
  const darkerWood = material(0xc2a37d);
  // A low perimeter exposes the seating from the front; the rear section keeps its wall panels.
  box(group, [7.9, 0.27, 0.075], [0, 0.435, 2.86], darkerWood);
  const heights = [1.19, 1.44, 1.64, 1.87, 2.02, 1.91, 1.72, 1.48, 1.26];
  heights.forEach((h, i) => {
    const x = (i - 4) * 0.785;
    const panel = box(group, [0.76, h, 0.085], [x, 0.3 + h / 2, -2.6 + 0.029 * (i - 4) ** 2], wood);
    panel.rotation.y = (i - 4) * -0.061;
  });
  return group;
}

// Horizontal projections of the bottom and crest define each continuous folded metal sheet.
function exterior() {
  const group = new THREE.Group();
  tabletop(group, 9.1, 6.9);
  const stone = material(0xc5b79e);
  const glass = material(0x384d50, { metalness: 0.22, roughness: 0.37 });
  box(group, [6.8, 0.7, 3.75], [0, 0.64, -0.07], stone);
  box(group, [5.63, 0.9, 2.32], [0.21, 1.18, -0.78], glass);
  for (let i = 0; i < 4; i++) {
    box(group, [3.2, 0.055, 0.22], [-1.1, 0.326 + i * 0.052, 2.79 - i * 0.22], stone);
  }
  const seams = [];
  const plates = [
    { base: [[-3.4,0.35],[-3.48,-1.9],[-2.5,-2.32]], crest: [[-3.73,0.04],[-3.63,-2.22],[-2.21,-2.48]], h: [1.42,2.28,1.76], bow: -0.39, tone: 0xb7b9b4 },
    { base: [[-3.12,0.62],[-2.58,-0.4],[-1.72,-1.79]], crest: [[-3.56,1.13],[-3.38,0.18],[-1.75,-2.28]], h: [1.32,3.22,2.39], bow: 0.47, tone: 0xc4cdc9 },
    { base: [[-2.5,1.23],[-1.83,0.29],[-0.42,-1.71]], crest: [[-3.25,1.82],[-2.0,0.32],[-0.17,-2.21]], h: [1.4,3.82,3.03], bow: 0.64, tone: 0xd0d2c7 },
    { base: [[-1.45,1.51],[-0.52,0.2],[0.85,-1.75]], crest: [[-2.38,2.18],[-0.73,0.46],[1.13,-2.1]], h: [1.08,4.31,3.64], bow: 0.56, tone: 0xc5cbc7 },
    { base: [[-0.25,1.55],[0.75,0.35],[2.05,-1.47]], crest: [[-1.45,2.13],[0.85,0.6],[2.38,-1.92]], h: [1.19,3.83,3.03], bow: 0.53, tone: 0xcfd1c7 },
    { base: [[0.72,1.36],[1.78,0.45],[2.91,-0.62]], crest: [[0.39,2.18],[2.08,0.59],[3.39,-0.53]], h: [1.47,3.03,2.03], bow: 0.55, tone: 0xbcc5c2 },
    { base: [[1.78,1.11],[2.93,0.84],[3.43,-0.11]], crest: [[1.74,1.78],[3.59,1.48],[3.83,-0.05]], h: [1.08,1.92,1.59], bow: 0.4, tone: 0xc9cabf },
    { base: [[-2.3,-1.93],[0.1,-2.53],[2.91,-1.43]], crest: [[-2.33,-2.08],[0.1,-2.74],[2.91,-1.68]], h: [1.8,3.78,2.35], bow: 0.33, tone: 0xbfc6c2 },
    { base: [[-2.65,1.25],[-0.82,1.64],[1.58,1.15]], crest: [[-2.98,1.55],[-0.58,2.24],[1.4,1.49]], h: [0.65,1.31,1.66], bow: 0.33, tone: 0xc7ccc8 }
  ];
  const bezier = (a, b, c, u) => (1 - u) ** 2 * a + 2 * (1 - u) * u * b + u ** 2 * c;
  const edge = (points, u, axis) => bezier(points[0][axis], points[1][axis], points[2][axis], u);
  for (const plate of plates) {
    const point = (u, v) => {
      const bx = edge(plate.base, u, 0), bz = edge(plate.base, u, 1);
      const cx = edge(plate.crest, u, 0), cz = edge(plate.crest, u, 1);
      const tangentX = plate.base[2][0] - plate.base[0][0];
      const tangentZ = plate.base[2][1] - plate.base[0][1];
      const length = Math.hypot(tangentX, tangentZ);
      const bend = plate.bow * Math.sin(v * Math.PI) * (0.4 + 0.6 * Math.sin(Math.PI * u));
      const peak = bezier(plate.h[0], 2 * plate.h[1] - (plate.h[0] + plate.h[2]) / 2, plate.h[2], u);
      return [bx + (cx - bx) * v - tangentZ * bend / length, 0.32 + peak * v,
        bz + (cz - bz) * v + tangentX * bend / length];
    };
    const positions = [], indices = [];
    const columns = 22, rows = 16;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        positions.push(...point(i / columns, j / rows));
        if (j < rows && i < columns) {
          const at = j * (columns + 1) + i;
          indices.push(at, at + columns + 1, at + 1, at + 1, at + columns + 1, at + columns + 2);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    addMesh(group, geometry, material(plate.tone, { metalness: 0.82, roughness: 0.29, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
    // Longitudinal and transverse joins make the scale of the curved cladding legible.
    for (let c = 1; c < 7; c++) {
      for (let j = 0; j < 10; j++) seams.push(...point(c / 7, j / 10), ...point(c / 7, (j + 1) / 10));
    }
    for (let r = 1; r <= 5; r++) {
      for (let i = 0; i < 16; i++) seams.push(...point(i / 16, r / 5), ...point((i + 1) / 16, r / 5));
    }
  }
  const seamGeometry = new THREE.BufferGeometry();
  seamGeometry.setAttribute('position', new THREE.Float32BufferAttribute(seams, 3));
  group.add(new THREE.LineSegments(seamGeometry, new THREE.LineBasicMaterial({
    color: 0x566665, transparent: true, opacity: 0.28, depthWrite: false
  })));
  return group;
}

function organ() {
  const group = new THREE.Group();
  tabletop(group, 7.8, 4.7);
  const wood = material(0xad7a4c);
  box(group, [6.75, 0.3, 2.75], [0, 0.45, -0.13], wood);
  box(group, [6.35, 0.25, 1.65], [0, 0.72, -0.61], material(0xc49461));
  const batch = faces();
  const grille = material(0x8b653d);
  box(group, [5.72, 0.33, 0.055], [0, 0.62, 1.25], material(0x8a714f));
  for (let i = 0; i < 34; i++) {
    box(group, [0.075, 0.25, 0.06], [(i - 16.5) * 0.167, 0.62, 1.295], grille);
  }

  // A quieter bank of straight metal pipes provides the backdrop for the bent wooden pipes.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 26; i++) {
      const x = (i - 12.5) * 0.22;
      const z = -1.13 + row * 0.36;
      const radius = 0.097 - row * 0.016;
      const height = 1.49 + Math.cos(x * 0.94 + row) * 0.38 + (1 - row) * 0.95;
      const base = 0.82;
      for (let k = 0; k < 10; k++) {
        const a = k * TAU / 10, b = (k + 1) * TAU / 10;
        const ring = (t, h) => [x + Math.sin(t) * radius, h, z + Math.cos(t) * radius];
        batch.quad(ring(a, base), ring(b, base), ring(b, height + base), ring(a, height + base),
          k % 3 === 0 ? 0xc7b89c : 0xab9d84);
      }
    }
  }
  const lumber = [0xb96d36, 0xd99860, 0xe2b47c, 0xbf8657, 0xcd9361, 0xe2ad73];
  const pipes = [
    [-2.85, 0.2, 2.65, -0.42, -0.33], [-2.39,-0.24, 3.64, 0.36, 0.2],
    [-1.9,-0.29, 4.22, -0.67, 0.42], [-1.34,-0.34, 3.74, -0.25,-0.08],
    [-0.82,-0.31, 4.71, -0.94, 0.08], [-0.32,-0.3, 4.25, 0.68,-0.22],
    [0.29,-0.3, 5.04, 0.61, 0.39], [0.85,-0.28, 3.94, -0.77, 0.19],
    [1.41,-0.26, 4.55, 0.89, 0.08], [1.99,-0.25, 3.77, 0.08, 0.27],
    [2.45,-0.22, 3.33, 0.73, 0.32], [2.91,0.06, 2.58, 0.32,-0.1],
    [-2.21,0.43, 2.82, -0.71, 0.3], [-1.71,0.56, 3.71, 0.47, 0.39],
    [-1.11,0.59, 3.21, -0.66, 0.55], [-0.68,0.64, 4.04, 0.84, 0.55],
    [-0.12,0.65, 2.75, -0.28, 0.52], [0.49,0.67, 3.49, -0.63, 0.54],
    [1.04,0.57, 3.73, 0.6, 0.45], [1.6,0.53, 2.89, -0.02, 0.62],
    [2.05,0.45, 3.17, 0.52, 0.42], [2.55,0.47, 2.27, 0.68, 0.2]
  ];
  pipes.forEach(([x, z, height, lean, sweep], index) => {
    const width = 0.195 + (index % 3) * 0.021;
    const depth = width * 0.78;
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1]];
    function ring(corner, t, inset = 1) {
      const [dx, dz] = corners[corner];
      const bend = Math.sin(t * Math.PI) * Math.sin(index * 2.5) * 0.26;
      return [x + lean * t ** 1.3 + bend + dx * width * inset * 0.5,
        0.58 + height * t + dz * 0.062 * t, z + sweep * t ** 1.7 + dz * depth * inset * 0.5];
    }
    for (let j = 0; j < 8; j++) {
      for (let side = 0; side < 4; side++) {
        const next = (side + 1) % 4;
        batch.quad(ring(side, j / 8), ring(next, j / 8),
          ring(next, (j + 1) / 8), ring(side, (j + 1) / 8), lumber[index % lumber.length]);
      }
    }
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4;
      batch.quad(ring(side, 1), ring(next, 1), ring(next, 1, 0.69), ring(side, 1, 0.69), 0xe8c69a);
    }
    batch.quad(...[0,1,2,3].map(k => ring(k, 0.993, 0.7)), 0x433524);
    const mouth = (corner, t) => {
      const p = ring(corner, t, 0.77);
      p[2] += depth * 0.16;
      return p;
    };
    batch.quad(mouth(3, 0.19), mouth(2, 0.19), mouth(2, 0.24), mouth(3, 0.24), 0x513b2c);
  });
  batch.build(group);
  return group;
}

const studies = {
  interior: { build: interior, yaw: 0.42, elevation: 0.66 },
  exterior: { build: exterior, yaw: -0.42, elevation: 0.44 },
  organ: { build: organ, yaw: 0.23, elevation: 0.31 }
};

// An original studio lighting map gives the steel a long window reflection without an HDR download.
function studioReflection() {
  const width = 128, height = 64;
  const pixels = new Uint16Array(width * height * 4);
  const softBox = (x, y, cx, cy, w, h) => Math.exp(-(((x - cx) / w) ** 6 + ((y - cy) / h) ** 6));
  for (let j = 0; j < height; j++) {
    const y = (j + 0.5) / height;
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) / width;
      const warm = softBox(x, y, 0.17, 0.62, 0.09, 0.16) * 4.5;
      const cool = softBox(x, y, 0.59, 0.63, 0.032, 0.19) * 3.4;
      const sky = 0.11 + Math.max(0, y - 0.51) * 1.7;
      const channels = [sky + warm + cool * 0.82, sky + warm * 0.94 + cool,
        sky + warm * 0.86 + cool * 1.18, 1];
      for (let c = 0; c < 4; c++) pixels[(j * width + i) * 4 + c] = THREE.DataUtils.toHalfFloat(channels[c]);
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function clearScene(scene) {
  scene.environment?.dispose();
  const geometries = new Set();
  const materials = new Set();
  scene.traverse(node => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.material) {
      for (const value of [].concat(node.material)) materials.add(value);
    }
    if (node.isInstancedMesh) node.dispose();
    if (node.isLight && node.shadow) node.shadow.dispose();
  });
  for (const geometry of geometries) geometry.dispose();
  for (const surface of materials) surface.dispose();
}

/**
 * Construct an original architectural study in a sized host. The poster remains visible
 * until the first successful frame. The returned cleanup function also exposes reset().
 */
export function mountModel(host, { kind = 'interior', poster, label = 'Architectural study' } = {}) {
  const study = studies[kind] || studies.interior;
  const previousPosition = host.style.position;
  const adjustedPosition = getComputedStyle(host).position === 'static';
  if (adjustedPosition) host.style.position = 'relative';

  const viewport = document.createElement('div');
  viewport.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#e8e4da;';
  const fallback = document.createElement(poster ? 'img' : 'div');
  if (poster) {
    fallback.src = poster;
    fallback.alt = label;
    fallback.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;';
  } else {
    fallback.textContent = label;
    fallback.style.cssText = 'display:grid;height:100%;place-items:center;color:#3f403b;';
  }
  viewport.append(fallback);
  host.append(viewport);

  let scene, camera, renderer, canvas, observer, resizeObserver;
  let frame = 0;
  let active = true;
  let visible = true;
  let blocked = false;
  let pointer;
  let yaw = study.yaw;
  let elevation = study.elevation;
  let width = 0, height = 0;
  const center = new THREE.Vector3();
  const corners = [];
  const direction = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  function showPoster() {
    fallback.style.removeProperty('visibility');
    fallback.removeAttribute('aria-hidden');
    if (canvas) canvas.style.visibility = 'hidden';
  }

  function draw() {
    frame = 0;
    if (!active || !visible || blocked || !renderer) return;
    if (!width || !height) return;
    direction.set(Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation),
      Math.cos(yaw) * Math.cos(elevation));
    right.crossVectors(worldUp, direction).normalize();
    up.crossVectors(direction, right);
    const tanY = Math.tan(rad(camera.fov / 2));
    const tanX = tanY * camera.aspect;
    let distance = 1;
    for (const corner of corners) {
      const depth = corner.dot(direction);
      distance = Math.max(distance, depth + Math.abs(corner.dot(right)) / tanX,
        depth + Math.abs(corner.dot(up)) / tanY);
    }
    camera.position.copy(center).addScaledVector(direction, distance * 1.075);
    camera.lookAt(center);
    try {
      renderer.render(scene, camera);
      canvas.style.visibility = 'visible';
      fallback.style.visibility = 'hidden';
      fallback.setAttribute('aria-hidden', 'true');
    } catch {
      blocked = true;
      showPoster();
    }
  }

  function invalidate() {
    if (!frame && active && visible && !blocked && renderer) frame = requestAnimationFrame(draw);
  }

  function resize() {
    if (!renderer) return;
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (w === width && h === height) return;
    width = w;
    height = h;
    if (w && h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      invalidate();
    }
  }

  function reset() {
    yaw = study.yaw;
    elevation = study.elevation;
    invalidate();
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0 || blocked) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
    if (event.pointerType === 'mouse') canvas.focus({ preventScroll: true });
  }

  function drag(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    yaw -= dx * 0.007;
    elevation = clamp(elevation + dy * 0.006, 0.14, 1.38);
    invalidate();
  }

  function endDrag(event) {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    canvas.style.cursor = 'grab';
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }

  function keydown(event) {
    const change = event.shiftKey ? 0.32 : 0.12;
    switch (event.key) {
      case 'ArrowLeft': yaw -= change; break;
      case 'ArrowRight': yaw += change; break;
      case 'ArrowUp': elevation = clamp(elevation + change, 0.14, 1.38); break;
      case 'ArrowDown': elevation = clamp(elevation - change, 0.14, 1.38); break;
      case 'Home': reset(); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    invalidate();
  }

  function lost(event) {
    event.preventDefault();
    blocked = true;
    showPoster();
  }

  function restored() {
    blocked = false;
    invalidate();
  }

  function initialise() {
    if (renderer || blocked || !active) return;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true, alpha: false, powerPreference: 'low-power'
      });
      canvas = renderer.domElement;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      scene = new THREE.Scene();
      if (kind === 'exterior') {
        scene.environment = studioReflection();
        scene.environmentIntensity = 0.72;
      }
      scene.background = new THREE.Color(0xe8e4da);
      scene.fog = new THREE.FogExp2(0xe8e4da, 0.032);
      camera = new THREE.PerspectiveCamera(34, 1, 0.1, 130);
      const model = study.build();
      scene.add(model);
      const bounds = new THREE.Box3().setFromObject(model);
      bounds.getCenter(center);
      for (const x of [bounds.min.x, bounds.max.x]) {
        for (const y of [bounds.min.y, bounds.max.y]) {
          for (const z of [bounds.min.z, bounds.max.z]) {
            corners.push(new THREE.Vector3(x, y, z).sub(center));
          }
        }
      }
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), material(0xd6cfc2));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);
      scene.add(new THREE.HemisphereLight(0xfff6e9, 0xa59b87, 1.32));
      const key = new THREE.DirectionalLight(0xffedce, 2.45);
      key.position.set(-5.5, 10.5, 6);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      Object.assign(key.shadow.camera, { left: -7.6, right: 7.6, top: 7.6, bottom: -7.6, near: 0.5, far: 28 });
      key.shadow.bias = -0.0003;
      key.shadow.normalBias = 0.017;
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xe4f3ff, 1.05);
      fill.position.set(5, 5, -6);
      scene.add(fill);
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', label);
      canvas.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown Home');
      canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y;visibility:hidden;outline-offset:-4px;';
      viewport.append(canvas);
      canvas.addEventListener('pointerdown', startDrag);
      canvas.addEventListener('pointermove', drag);
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('lostpointercapture', endDrag);
      canvas.addEventListener('keydown', keydown);
      canvas.addEventListener('webglcontextlost', lost);
      canvas.addEventListener('webglcontextrestored', restored);
      resize();
    } catch {
      blocked = true;
      showPoster();
    }
  }

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(viewport);
  } else {
    window.addEventListener('resize', resize);
  }
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        initialise();
        invalidate();
      }
    }, { rootMargin: '120px' });
    observer.observe(host);
  } else {
    initialise();
  }

  function dispose() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    if (canvas) {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    }
    if (scene) clearScene(scene);
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss();
    }
    viewport.remove();
    if (adjustedPosition) host.style.position = previousPosition;
  }
  dispose.reset = reset;
  return dispose;
}
