// Planet, jalan, dekorasi, awan, cahaya, gerbang, dan papan penunjuk.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  R, X, dirAt, tangentAt, pointAt, placeOnSurface, randomDir, distToPath, mulberry32,
} from './sphere.js';
import { areas, site } from '../data/portfolio.js';
import { iconImage } from '../ui/icons.js';
import { t } from '../i18n.js';
import { COZY, surfaceMaterial, blobGeometry, boxGeometry, clumpGeometry, grassMaterial } from '../style-mode.js';

export const AREA_A = 0.78; // jarak sudut pusat area dari persimpangan
export const GATE_A = 0.46; // jarak sudut gerbang (di jalan az 180)
export const GATE_AZ = 180;

const matCache = new Map();
export function mat(color, opts = {}) {
  if (opts.map) return surfaceMaterial({ color, ...opts });
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, surfaceMaterial({ color, ...opts }));
  }
  return matCache.get(key);
}

export function shadowAll(obj, cast = true, receive = true) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return obj;
}

/* ---------------- tekstur teks (canvas) ---------------- */
export function textTexture(draw, w = 512, h = 128) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* ---------------- planet ---------------- */
function makePlanet() {
  const geo = new THREE.IcosahedronGeometry(R, 24);
  const pos = geo.attributes.position;
  const colors = [];
  const c = new THREE.Color();
  const greens = ['#8fcf6b', '#84c766', '#9ad672', '#7dbf5e'].map((h) => new THREE.Color(h));
  const v = new THREE.Vector3();
  // Warna per segitiga (geometri non-indexed): variasi hijau lembut.
  if (COZY) {
    // bercak rumput lembut per-vertex (warna mengalir halus)
    const light = new THREE.Color('#9fdc6c');
    const base = new THREE.Color('#78c95a');
    const deep = new THREE.Color('#5aae48');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const n = Math.sin(v.x * 6.0 + v.y * 2.0) * Math.cos(v.z * 5.0 - v.x * 1.5) + 0.5 * Math.sin(v.y * 9.0 + v.z * 4.0);
      c.copy(base);
      if (n > 0.55) c.lerp(light, Math.min(1, (n - 0.55) * 4));
      else if (n < -0.6) c.lerp(deep, Math.min(1, (-0.6 - n) * 4));
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; !COZY && i < pos.count; i += 3) {
    v.fromBufferAttribute(pos, i).normalize();
    const n = Math.sin(v.x * 9) * Math.cos(v.z * 7) + Math.sin(v.y * 11);
    c.copy(greens[(Math.floor((n + 2) * 1.7) + (i % 7 === 0 ? 1 : 0)) % greens.length]);
    for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, surfaceMaterial({ vertexColors: true, roughness: 1 }));
  mesh.receiveShadow = true;
  mesh.userData.noOutline = true;
  mesh.name = 'planet';
  return mesh;
}

/* ---------------- jalan setapak (pita di permukaan) ---------------- */
function ribbon(az, a0, a1, width, h, color) {
  const steps = Math.max(8, Math.ceil((a1 - a0) * R * 2));
  const verts = [];
  const idx = [];
  const p = new THREE.Vector3();
  const tg = new THREE.Vector3();
  const right = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const n = dirAt(az, a);
    tangentAt(az, a, tg);
    right.crossVectors(tg, n).normalize();
    // sedikit bergelombang supaya tidak kaku
    const wob = Math.sin(a * 23 + az) * 0.12;
    for (const s of [-1, 1]) {
      p.copy(n).multiplyScalar(R + h).addScaledVector(right, s * width * 0.5 + wob);
      verts.push(p.x, p.y, p.z);
    }
    if (i < steps) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, { flatShading: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.receiveShadow = true;
  m.userData.noOutline = true;
  return m;
}

function makePaths() {
  const g = new THREE.Group();
  const sand = '#ecd6a4';
  g.add(ribbon(GATE_AZ, 0, GATE_A + 0.12, 1.5, 0.05, sand));
  for (const ar of areas) g.add(ribbon(ar.az, 0, AREA_A - 0.08, 1.3, 0.05, sand));
  // plaza persimpangan
  const disk = new THREE.Mesh(new THREE.CircleGeometry(2.4, 18), mat(sand, { polygonOffset: true, polygonOffsetFactor: -2 }));
  disk.rotation.x = -Math.PI / 2;
  disk.position.set(0, R + 0.02, 0);
  disk.receiveShadow = true;
  disk.userData.noOutline = true;
  g.add(disk);
  // batu pijakan di tepi plaza
  const stone = blobGeometry(0.18);
  for (let i = 0; i < 14; i++) {
    const th = (i / 14) * Math.PI * 2;
    const s = new THREE.Mesh(stone, mat('#c9c2b5'));
    s.position.set(Math.cos(th) * 2.55, R + 0.05, Math.sin(th) * 2.55);
    s.scale.y = 0.5;
    s.castShadow = true;
    g.add(s);
  }
  return g;
}

/* ---------------- dekorasi instanced ---------------- */
function scatter(rand, count, minClear, maxAngle = Math.PI) {
  const out = [];
  const p = new THREE.Vector3();
  const areaDirs = areas.map((ar) => dirAt(ar.az, AREA_A));
  const gateDir = dirAt(GATE_AZ, GATE_A);
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    randomDir(rand, p);
    if (p.angleTo(X) > maxAngle) continue;
    if (p.angleTo(X) < 0.2 + minClear) continue;
    if (p.angleTo(gateDir) < 0.14 + minClear) continue;
    if (areaDirs.some((d) => p.angleTo(d) < 0.27 + minClear)) continue;
    if (distToPath(p, GATE_AZ, GATE_A + 0.12) < 0.05 + minClear) continue;
    if (areas.some((ar) => distToPath(p, ar.az, AREA_A) < 0.05 + minClear)) continue;
    out.push(p.clone());
  }
  return out;
}

function instanced(geo, material, dirs, rand, scaleFn, colorFn) {
  const im = new THREE.InstancedMesh(geo, material, dirs.length);
  const o = new THREE.Object3D();
  const col = new THREE.Color();
  dirs.forEach((d, i) => {
    const front = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5);
    placeOnSurface(o, d.clone().multiplyScalar(R), front);
    o.scale.setScalar(scaleFn(i));
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    if (colorFn) im.setColorAt(i, col.set(colorFn(i)));
  });
  im.castShadow = true;
  im.receiveShadow = true;
  return im;
}

function makeDecor() {
  const rand = mulberry32(1402);
  const g = new THREE.Group();

  // Pohon bulat: batang + tajuk
  const trees = scatter(rand, 70, 0.02);
  const scales = trees.map(() => 0.8 + rand() * 0.7);
  const trunk = new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6).translate(0, 0.6, 0);
  const crown = mergeGeometries([
    blobGeometry(0.8).translate(0, 1.7, 0),
    blobGeometry(0.55).translate(0.35, 1.45, 0.2),
  ]);
  const crowns = ['#5fae4e', '#6dbb57', '#4f9f45', '#7cc35f', '#f6a6b2'];
  g.add(instanced(trunk, mat('#9b6b43'), trees, rand, (i) => scales[i]));
  g.add(instanced(crown, mat('#ffffff'), trees, rand, (i) => scales[i], () => crowns[Math.floor(rand() * (rand() < 0.12 ? 5 : 4))]));

  // Pinus kecil
  const pines = scatter(rand, 40, 0.01);
  const pine = mergeGeometries([
    new THREE.CylinderGeometry(0.08, 0.1, 0.5, 5).translate(0, 0.25, 0),
    new THREE.ConeGeometry(0.6, 1.0, 6).translate(0, 0.9, 0),
    new THREE.ConeGeometry(0.45, 0.8, 6).translate(0, 1.4, 0),
  ]);
  pine.deleteAttribute('uv');
  g.add(instanced(pine, mat('#ffffff'), pines, rand, () => 0.7 + rand() * 0.6, () => (rand() < 0.5 ? '#3f8f5a' : '#4a9b62')));

  // Semak & batu
  const bushes = scatter(rand, 90, 0);
  g.add(instanced(blobGeometry(0.35).translate(0, 0.2, 0), mat('#ffffff'), bushes, rand, () => 0.7 + rand() * 0.8, () => (rand() < 0.5 ? '#6cbf55' : '#79c962')));
  const rocks = scatter(rand, 40, 0);
  g.add(instanced(blobGeometry(0.3).scale(1, 0.6, 1), mat('#ffffff'), rocks, rand, () => 0.6 + rand() * 1.0, () => (rand() < 0.5 ? '#cfc8bb' : '#b9b2a6')));

  // Bunga kecil warna-warni
  const flowers = scatter(rand, 260, -0.03);
  const flower = mergeGeometries([
    new THREE.CylinderGeometry(0.015, 0.015, 0.25, 3).translate(0, 0.12, 0).toNonIndexed(),
    blobGeometry(0.07).translate(0, 0.27, 0),
  ]);
  const fcols = ['#ffffff', '#ffd84d', '#ff9ab0', '#b9a2ff', '#ff8a5c'];
  g.add(instanced(flower, mat('#ffffff'), flowers, rand, () => 0.8 + rand() * 0.8, () => fcols[Math.floor(rand() * fcols.length)]));
  g.children[g.children.length - 1].userData.noOutline = true;
  if (COZY) {
    // rumput lebat bergoyang
    const small = matchMedia('(max-width: 760px)').matches;
    // rapat di belahan atas (tempat semua area), jarang di sisi bawah planet
    const spots = [...scatter(rand, small ? 8000 : 18000, -0.04, 1.3), ...scatter(rand, small ? 1200 : 3000, -0.04)];
    const gm = instanced(clumpGeometry(rand), grassMaterial(), spots, rand, () => 0.8 + rand() * 0.5, () => {
      const k = rand();
      return k < 0.15 ? '#d8f0a8' : k < 0.3 ? '#c4e3a0' : '#ffffff';
    });
    gm.castShadow = false;
    gm.userData.noOutline = true;
    g.add(gm);
  }
  return g;
}

/* ---------------- awan ---------------- */
function makeClouds() {
  const rand = mulberry32(77);
  const g = new THREE.Group();
  const blob = blobGeometry(1, 1);
  const m = mat('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.15 });
  for (let i = 0; i < 12; i++) {
    const c = new THREE.Group();
    const n = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const s = new THREE.Mesh(blob, m);
      s.position.set((k - n / 2) * 1.1, rand() * 0.4, (rand() - 0.5) * 0.8);
      s.scale.setScalar(0.9 + rand() * 0.7);
      s.castShadow = true;
      s.userData.noOutline = true;
      c.add(s);
    }
    // jangan menggantung tepat di atas plaza, gerbang, atau area
    const avoid = [X, dirAt(GATE_AZ, GATE_A), ...areas.map((a) => dirAt(a.az, AREA_A))];
    let d = randomDir(rand);
    for (let k = 0; k < 50 && avoid.some((v) => d.angleTo(v) < 0.45); k++) d = randomDir(rand);
    placeOnSurface(c, d.multiplyScalar(R + 12 + rand() * 4), new THREE.Vector3(rand(), rand(), rand()));
    c.scale.setScalar(0.8 + rand() * 0.6);
    g.add(c);
  }
  return g;
}

/* ---------------- gerbang ---------------- */
function makeGate() {
  const g = new THREE.Group();
  const wood = mat('#b07a4a');
  const dark = mat('#8a5a33');
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 6), wood);
    post.position.set(s * 1.5, 1.6, 0);
    g.add(post);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.35, 6), mat('#e0607e'));
    cap.position.set(s * 1.5, 3.35, 0);
    g.add(cap);
    // pot bunga
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.45, 8), mat('#d97a52'));
    pot.position.set(s * 2.3, 0.22, 0.3);
    g.add(pot);
    const bloom = new THREE.Mesh(blobGeometry(0.38), mat(s < 0 ? '#ffb4c2' : '#ffd84d'));
    bloom.position.set(s * 2.3, 0.7, 0.3);
    g.add(bloom);
  }
  const beam = new THREE.Mesh(boxGeometry(3.7, 0.22, 0.3), dark);
  beam.position.set(0, 2.85, 0);
  g.add(beam);
  const tex = gateSignTexture();
  const sign = new THREE.Mesh(boxGeometry(3.2, 0.62, 0.1), [dark, dark, dark, dark, mat('#ffffff', { map: tex, flatShading: false }), mat('#ffffff', { map: tex, flatShading: false })]);
  sign.position.set(0, 2.35, 0.12);
  sign.name = 'gateSign';
  g.add(sign);
  shadowAll(g);
  return g;
}

function gateSignTexture() {
  return textTexture((ctx, w, h) => {
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, 40);
    ctx.fill();
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#5b3a1e';
    ctx.font = '64px Lemon, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t(site.title), w / 2, h / 2 + 4);
  }, 1024, 200);
}

/* ---------------- papan penunjuk ---------------- */
function boardTexture(ar, i) {
  return textTexture((ctx, w, h) => {
    const dir = ar.az < -1 ? -1 : ar.az > 1 ? 1 : 0;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff6e2';
    ctx.strokeStyle = ar.color;
    ctx.lineWidth = 12;
    ctx.beginPath();
    const pad = 10;
    const tip = 70;
    if (dir === -1) {
      ctx.moveTo(pad, h / 2);
      ctx.lineTo(pad + tip, pad);
      ctx.lineTo(w - pad, pad);
      ctx.lineTo(w - pad, h - pad);
      ctx.lineTo(pad + tip, h - pad);
    } else if (dir === 1) {
      ctx.moveTo(w - pad, h / 2);
      ctx.lineTo(w - pad - tip, pad);
      ctx.lineTo(pad, pad);
      ctx.lineTo(pad, h - pad);
      ctx.lineTo(w - pad - tip, h - pad);
    } else {
      ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 26);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // ikon area (emoji datar) di sisi yang jauh dari tiang
    const cx = dir === -1 ? 130 : 70;
    const ico = iconImage(ar.id);
    if (ico) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, h / 2, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(ico, cx - 32, h / 2 - 32, 64, 64);
    } else {
      ctx.fillStyle = ar.color;
      ctx.beginPath();
      ctx.arc(cx, h / 2, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4a3220';
    ctx.textAlign = 'left';
    ctx.font = '40px Lemon, Georgia, serif';
    ctx.fillText(t(ar.place), cx + 52, h / 2 - 18);
    ctx.font = '32px Mali, sans-serif';
    ctx.fillStyle = '#7a5a40';
    ctx.fillText(t(ar.segment) + (dir === 0 ? '  ↑' : ''), cx + 52, h / 2 + 26);
  }, 768, 160);
}

function makeSignpost() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 3.1, 6), mat('#9b6b43'));
  post.position.y = 1.55;
  g.add(post);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 6), mat('#e0607e'));
  top.position.y = 3.2;
  g.add(top);
  const boards = [];
  areas.forEach((ar, i) => {
    const dir = ar.az < -1 ? -1 : ar.az > 1 ? 1 : 0;
    const m = new THREE.MeshStandardMaterial({ map: boardTexture(ar, i), transparent: true, roughness: 0.8, alphaTest: 0.05, side: THREE.DoubleSide });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.31), m);
    const pivot = new THREE.Group();
    pivot.position.set(0, 2.75 - i * 0.37, 0.24); // di depan tiang (radius 0.12) supaya tiang tidak menembus papan
    board.position.x = dir * 0.62;
    pivot.rotation.y = -ar.az * 0.004; // sedikit menghadap arahnya
    pivot.add(board);
    board.castShadow = true;
    board.userData = { type: 'sign', areaId: ar.id, index: i, baseX: board.position.x };
    boards.push(board);
    g.add(pivot);
  });
  shadowAll(g);
  return { group: g, boards };
}

/* ---------------- cahaya ---------------- */
function makeLights(scene) {
  const hemi = COZY ? new THREE.HemisphereLight('#d9e6ff', '#9cc27f', 1.15) : new THREE.HemisphereLight('#fff6e8', '#7fb37a', 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(COZY ? '#ffe3bd' : '#fff1d6', COZY ? 2.6 : 2.3);
  sun.position.set(18, 40, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 100;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  if (COZY) sun.shadow.radius = 4; // bayangan lebih lembut
  scene.add(sun);
  scene.add(sun.target);
  return { hemi, sun };
}

export function buildPlanet(scene) {
  const world = new THREE.Group();
  scene.add(world);
  world.add(makePlanet());
  world.add(makePaths());
  world.add(makeDecor());

  const gate = makeGate();
  placeOnSurface(gate, pointAt(GATE_AZ, GATE_A), tangentAt(GATE_AZ, GATE_A));
  world.add(gate);

  const sign = makeSignpost();
  // Papan di persimpangan, menghadap kamera yang datang dari arah gerbang (+Z).
  placeOnSurface(sign.group, pointAt(0, 0), new THREE.Vector3(0, 0, 1));
  world.add(sign.group);

  const clouds = makeClouds();
  scene.add(clouds);
  const lights = makeLights(scene);

  return {
    world, gate, signBoards: sign.boards, clouds, lights,
    /** Gambar ulang tekstur teks setelah bahasa/font berubah. */
    refreshText() {
      sign.boards.forEach((b, i) => {
        b.material.map.dispose();
        b.material.map = boardTexture(areas[i], i);
        b.material.needsUpdate = true;
      });
      const gs = gate.getObjectByName('gateSign');
      const old = gs.material[4].map;
      const fresh = gateSignTexture();
      gs.material[4].map = gs.material[5].map = fresh;
      gs.material[4].needsUpdate = gs.material[5].needsUpdate = true;
      old.dispose();
    },
  };
}
