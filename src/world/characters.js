// Karakter placeholder low-poly dari primitif. Semua menghadap +Z lokal.
// Untuk mengganti dengan model buatan sendiri: buat fungsi yang mengembalikan
// { group, update(time, dt), state } dengan state yang sama (walk/wave/talk/alert).
import * as THREE from 'three';
import { mat, shadowAll, textTexture } from './planet.js';
import { SEG, COZY, surfaceMaterial, boxGeometry } from '../style-mode.js';
import { hasLowpolyDesign, makeLowpolyChar } from './lowpolyChars.js';

const sph = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w * SEG, h * SEG);

const furCache = new Map();
/** Material karakter: bulu lembut (sheen) di cozy, sama seperti dunia di low-poly. */
function charMat(color) {
  if (!COZY) return mat(color);
  if (!furCache.has(color)) furCache.set(color, surfaceMaterial({ color, fur: true }));
  return furCache.get(color);
}
let eyeMat;
const glossyEye = () => (eyeMat ??= surfaceMaterial({ color: '#241a16', gloss: true }));

function mesh(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, charMat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

let alertTex;
function alertSprite() {
  alertTex ??= textTexture((ctx, w, h) => {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 6, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 14, h / 2 + 38);
    ctx.lineTo(w / 2, h - 4);
    ctx.lineTo(w / 2 + 14, h / 2 + 38);
    ctx.fill();
    ctx.fillStyle = '#e0607e';
    ctx.font = '72px Lemon, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', w / 2, h / 2 - 2);
  }, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: alertTex, depthTest: false }));
  s.scale.setScalar(0.42);
  s.renderOrder = 10;
  return s;
}

function ears(type, color, inner) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    let e;
    if (type === 'pointy') {
      e = mesh(new THREE.ConeGeometry(0.11, 0.24, 4), color, s * 0.16, 1.2, 0);
      e.rotation.z = -s * 0.25;
      const i = mesh(new THREE.ConeGeometry(0.06, 0.14, 4), inner, 0, -0.02, 0.04);
      e.add(i);
    } else if (type === 'big') {
      e = mesh(sph(0.11, 8, 6), color, s * 0.31, 1.0, 0, 0.5, 1, 1);
      e.add(mesh(sph(0.07, 8, 6), inner, s * 0.02, 0, 0.02, 0.5, 1, 1));
    } else {
      // round
      const r = type === 'small' ? 0.06 : 0.085;
      e = mesh(sph(r, 8, 6), color, s * 0.18, 1.17, -0.02, 1, 1, 0.6);
      e.add(mesh(sph(r * 0.6, 8, 6), inner, 0, 0, 0.03, 1, 1, 0.6));
    }
    g.add(e);
  }
  return g;
}

function tail(type, color, tip) {
  const g = new THREE.Group();
  g.position.set(0, 0.32, -0.28);
  if (type === 'long') {
    const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.15, -0.25), new THREE.Vector3(0.05, 0.45, -0.3), new THREE.Vector3(0.12, 0.6, -0.15),
    ]), 12, 0.04, 5), mat(color));
    g.add(c);
  } else if (type === 'curly') {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const a = i / 20;
      pts.push(new THREE.Vector3(Math.sin(a * 6) * 0.1 * a, a * 0.55, -0.15 - a * 0.15 + Math.cos(a * 6) * 0.08 * a));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.035, 5), mat(color)));
  } else if (type === 'fluffy') {
    const t1 = mesh(sph(0.16, 8, 6), color, 0, 0.12, -0.18, 0.9, 0.9, 1.6);
    t1.rotation.x = 0.7;
    g.add(t1);
    g.add(mesh(sph(0.1, 8, 6), tip, 0, 0.33, -0.36));
  } else if (type === 'ringed') {
    for (let i = 0; i < 5; i++) {
      g.add(mesh(sph(0.11 - i * 0.008, 8, 6), i % 2 ? tip : color, 0, 0.05 + i * 0.09, -0.08 - i * 0.07, 1, 0.8, 1));
    }
  } else if (type === 'thick') {
    const t1 = mesh(new THREE.ConeGeometry(0.12, 0.5, 6), color, 0, -0.18, -0.15);
    t1.rotation.x = -1.9;
    g.add(t1);
  } else if (type === 'stub') {
    g.add(mesh(sph(0.06, 6, 5), color));
  }
  return g;
}

/**
 * Buat karakter. spec: { body, belly, inner, ears, tail, tailTip, muzzle, mask, extras(rig) }
 */
export function makeCritter(spec) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  const body = mesh(sph(0.32), spec.body, 0, 0.44, 0, 1, 1.05, 0.92);
  rig.add(body);
  rig.add(mesh(sph(0.22), spec.belly, 0, 0.4, 0.15, 1, 1.1, 0.6));

  const head = new THREE.Group();
  head.position.y = 0.95;
  rig.add(head);
  const hOff = -0.95; // anak-anak head dibangun dalam koordinat rig, lalu digeser
  const inHead = new THREE.Group();
  inHead.position.y = hOff;
  head.add(inHead);
  inHead.add(mesh(sph(0.3, 12, 9), spec.body, 0, 0.95, 0, 1.08, 0.95, 1));
  if (spec.mask) inHead.add(mesh(sph(0.2, 10, 6), spec.mask, 0, 0.99, 0.13, 1.45, 0.45, 0.8));
  inHead.add(mesh(sph(0.12, 10, 7), spec.muzzle, 0, 0.88, 0.25, spec.muzzleWide ? 1.6 : 1.2, 0.8, 0.9));
  inHead.add(mesh(sph(0.035, 6, 5), '#3b2a22', 0, 0.92, 0.36));
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = mesh(sph(0.042, 8, 6), '#2b211d', s * 0.11, 0.99, 0.265, 1, 1.15, 0.7);
    e.add(mesh(sph(0.014, 5, 4), '#ffffff', s * 0.012, 0.016, 0.03));
    if (COZY) {
      // mata lebih besar & berkilau, dua titik cahaya
      e.material = glossyEye();
      e.scale.set(1.4, 1.6, 0.8);
      e.position.y = 0.985;
      e.children[0].material = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      e.add(mesh(sph(0.007, 5, 4), '#ffffff', -s * 0.014, -0.014, 0.034));
      e.children[1].material = e.children[0].material;
    }
    eyes.push(e);
    inHead.add(e);
    inHead.add(mesh(sph(0.05, 8, 6), '#ff9fae', s * 0.2, 0.89, 0.22, 1, 0.6, 0.5));
  }
  inHead.add(ears(spec.ears, spec.body, spec.inner));

  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.27, 0.62, 0.02);
    const arm = mesh(new THREE.CapsuleGeometry(0.065, 0.16, 3, 6), spec.body, 0, -0.12, 0);
    pivot.add(arm);
    pivot.rotation.z = s * 0.35;
    rig.add(pivot);
    arms.push(pivot);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.13, 0.16, 0.02);
    pivot.add(mesh(new THREE.CapsuleGeometry(0.075, 0.08, 3, 6), spec.body, 0, -0.08, 0.02));
    rig.add(pivot);
    legs.push(pivot);
  }
  rig.add(tail(spec.tail, spec.body, spec.tailTip ?? spec.belly));
  if (spec.extras) spec.extras(rig, { head: inHead, arms });

  const bubble = alertSprite();
  bubble.position.y = 1.62;
  bubble.visible = false;
  group.add(bubble);

  shadowAll(group, true, false);
  group.scale.setScalar(spec.scale ?? 1);

  const state = { walk: 0, wave: false, talk: false, alert: false, lookAt: null };
  let blinkT = 1 + Math.random() * 3;
  const phase = Math.random() * 10;

  function update(time, dt) {
    const tt = time + phase;
    const w = state.walk;
    rig.position.y = Math.abs(Math.sin(tt * (w ? 12 : 2))) * (w ? 0.08 : 0.025);
    rig.rotation.z = w ? Math.sin(tt * 12) * 0.06 : 0;
    legs[0].rotation.x = w ? Math.sin(tt * 12) * 0.7 : 0;
    legs[1].rotation.x = w ? -Math.sin(tt * 12) * 0.7 : 0;
    if (state.wave) {
      arms[1].rotation.z = -2.4 + Math.sin(tt * 9) * 0.45;
    } else {
      arms[1].rotation.z = THREE.MathUtils.lerp(arms[1].rotation.z, 0.35 + (w ? Math.sin(tt * 12) * 0.3 : 0), Math.min(1, dt * 10));
    }
    arms[0].rotation.z = -0.35 - (w ? Math.sin(tt * 12) * 0.3 : 0);
    head.rotation.z = state.talk ? Math.sin(tt * 5) * 0.08 : Math.sin(tt * 0.8) * 0.03;
    head.rotation.x = state.talk ? Math.sin(tt * 9) * 0.04 : 0;
    blinkT -= dt;
    const closed = blinkT < 0.12;
    eyes.forEach((e) => (e.scale.y = closed ? 0.15 : 1.15));
    if (blinkT < 0) blinkT = 2 + Math.random() * 3;
    bubble.visible = state.alert;
    bubble.position.y = 1.62 + Math.sin(tt * 3) * 0.05;
  }

  return { group, update, state, head: inHead };
}

/* ---------------- daftar karakter ---------------- */
const hat = (rig, color, band) => {
  const g = new THREE.Group();
  g.position.set(0, 1.18, 0);
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 12), color));
  g.add(mesh(sph(0.2, 10, 6), color, 0, 0.04, 0, 1, 0.7, 1));
  g.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 12), band, 0, 0.04, 0));
  g.rotation.x = -0.12;
  rig.add(g);
};

export const critterSpecs = {
  mochi: {
    body: '#f3c58f', belly: '#fff3e0', inner: '#ffb2a6', muzzle: '#fff3e0', ears: 'pointy', tail: 'long',
    extras(rig) {
      // topi pos biru + tas selempang
      const cap = new THREE.Group();
      cap.position.set(0, 1.17, 0.02);
      cap.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.12, 10), '#3d6fd9'));
      cap.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 10), '#3d6fd9', 0, -0.05, 0.1, 1, 1, 0.9));
      cap.add(mesh(boxGeometry(0.08, 0.05, 0.02), '#ffd84d', 0, 0.01, 0.2));
      cap.rotation.x = -0.1;
      rig.add(cap);
      const bag = mesh(boxGeometry(0.2, 0.18, 0.1), '#b07a4a', 0.3, 0.38, 0.06);
      bag.add(mesh(boxGeometry(0.21, 0.07, 0.11), '#8a5a33', 0, 0.06, 0));
      rig.add(bag);
      const strap = mesh(boxGeometry(0.05, 0.6, 0.03), '#8a5a33', 0.04, 0.52, 0.3);
      strap.rotation.z = 0.75;
      rig.add(strap);
    },
  },
  kuaci: {
    body: '#e9b679', belly: '#fffaf0', inner: '#ffb7b0', muzzle: '#fffaf0', ears: 'small', tail: 'stub', muzzleWide: true,
    extras(rig) { hat(rig, '#f2d27a', '#e0607e'); },
  },
  gogo: {
    body: '#9a6a46', belly: '#f1d3ae', inner: '#f1d3ae', muzzle: '#f1d3ae', ears: 'big', tail: 'curly', muzzleWide: true,
    extras(rig) {
      const band = mesh(new THREE.TorusGeometry(0.29, 0.03, 4, 16), '#f59e2b', 0, 1.06, 0, 1, 1, 0.9);
      band.rotation.x = Math.PI / 2;
      rig.add(band);
    },
  },
  lele: {
    body: '#8b5e3c', belly: '#e8cfae', inner: '#5e3d26', muzzle: '#e8cfae', ears: 'small', tail: 'thick', muzzleWide: true,
    extras(rig, { arms }) {
      // joran pancing di tangan kiri
      const rod = mesh(new THREE.CylinderGeometry(0.012, 0.018, 1.4, 4), '#6b4a2b', 0, -0.2, 0.55);
      rod.rotation.x = 1.0;
      arms[0].add(rod);
      const g = new THREE.Group();
      g.position.set(0, 1.2, 0);
      g.add(mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.14, 10), '#4f9f45'));
      g.add(mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.1, 10), '#4f9f45', 0, 0.1, 0));
      rig.add(g);
    },
  },
  anggi: {
    body: '#ec8a3c', belly: '#fff6ea', inner: '#3b2a22', muzzle: '#fff6ea', ears: 'pointy', tail: 'fluffy', tailTip: '#fff6ea',
    extras(rig) {
      const scarf = mesh(new THREE.TorusGeometry(0.22, 0.06, 5, 14), '#8e5bd6', 0, 0.74, 0, 1, 1, 0.9);
      scarf.rotation.x = Math.PI / 2;
      rig.add(scarf);
      rig.add(mesh(boxGeometry(0.08, 0.2, 0.04), '#8e5bd6', 0.1, 0.62, 0.2));
    },
  },
  raka: {
    body: '#9aa0a8', belly: '#e8e8e8', inner: '#55585e', muzzle: '#f2f2f2', ears: 'round', tail: 'ringed', tailTip: '#4b4e54', mask: '#4b4e54',
    extras(rig) {
      const apron = mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.42, 10, 1, true, -1.2, 2.4), '#5fae4e', 0, 0.4, 0.04);
      apron.material = apron.material.clone();
      apron.material.side = THREE.DoubleSide;
      rig.add(apron);
      rig.add(mesh(boxGeometry(0.14, 0.09, 0.02), '#4f9f45', 0, 0.36, 0.3));
    },
  },
};

export const furriendSpecFor = { gameui: 'kuaci', product: 'gogo', wordpress: 'lele', webdev: 'anggi', profile: 'raka' };

/* ======================================================================
 * Karakter gambar 2D (hasil Gemini) yang selalu menghadap kamera.
 * Tambah karakter: taruh PNG/WebP berlatar transparan di public/chars/,
 * lalu daftarkan di spriteChars (w,h = ukuran piksel file, height = tinggi di dunia).
 * Karakter yang tidak terdaftar memakai versi 3D placeholder di atas.
 * ==================================================================== */
export const spriteChars = {
  mochi: { src: '/chars/mochi.webp', w: 457, h: 720, height: 1.3 },
  kuaci: { src: '/chars/kuaci.webp', w: 726, h: 720, height: 1.05 },
  lele: { src: '/chars/lele.webp', w: 643, h: 713, height: 1.2 },
  raka: { src: '/chars/raka.webp', w: 526, h: 720, height: 1.35 },
  gogo: { src: '/chars/gogo.webp', w: 541, h: 720, height: 1.25 },
  anggi: { src: '/chars/anggi.webp', w: 504, h: 720, height: 1.3 },
};

let bbCamera = null;
/** Kamera yang dihadap oleh semua karakter 2D. */
export function setBillboardCamera(cam) { bbCamera = cam; }

const texLoader = new THREE.TextureLoader();
let blobTex;
function blobShadowTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(40,40,70,0.55)');
  g.addColorStop(0.6, 'rgba(40,40,70,0.25)');
  g.addColorStop(1, 'rgba(40,40,70,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}

function makeSpriteCritter(cfg) {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  group.add(pivot);
  const h = cfg.height;
  const w = (cfg.w / cfg.h) * h;
  const tex = texLoader.load(cfg.src);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const body = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false }),
  );
  body.userData.noAO = true;
  pivot.add(body);
  // bayangan bulat lembut di tanah
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(w * 0.42, 24),
    new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  shadow.scale.y = 0.6;
  shadow.userData.noAO = true;
  shadow.raycast = () => {};
  group.add(shadow);

  const bubble = alertSprite();
  bubble.position.y = h + 0.3;
  bubble.visible = false;
  group.add(bubble);

  const state = { walk: 0, wave: false, talk: false, alert: false };
  const phase = Math.random() * 10;
  const local = new THREE.Vector3();

  function update(time, dt) {
    const tt = time + phase;
    // menghadap kamera (berputar hanya di sumbu atas permukaan)
    if (bbCamera) {
      local.copy(bbCamera.position);
      group.worldToLocal(local);
      pivot.rotation.y = Math.atan2(local.x, local.z);
    }
    const w8 = state.walk;
    let y = 0;
    let tilt = 0;
    let sy = 1 + Math.sin(tt * 2.2) * 0.012; // bernapas
    if (w8) {
      y = Math.abs(Math.sin(tt * 11)) * 0.12;
      tilt = Math.sin(tt * 11) * 0.09;
      sy *= 1 - Math.abs(Math.cos(tt * 11)) * 0.05;
    } else if (state.wave) {
      y = Math.abs(Math.sin(tt * 6)) * 0.06;
      tilt = Math.sin(tt * 6) * 0.06;
    }
    if (state.talk) sy *= 1 + Math.sin(tt * 14) * 0.025;
    body.position.y = y;
    body.rotation.z = tilt;
    body.scale.set(1 + (1 - sy) * 0.6, sy, 1);
    shadow.scale.set(1 - y * 0.8, 0.6 * (1 - y * 0.8), 1);
    bubble.visible = state.alert;
    bubble.position.y = h + 0.3 + Math.sin(tt * 3) * 0.05;
  }

  return { group, update, state, head: pivot, sprite: cfg.src };
}

/** Buat karakter berdasarkan nama: versi gambar bila ada, selain itu placeholder 3D. */
export function makeCharacter(key) {
  if (hasLowpolyDesign(key)) return makeLowpolyChar(key);
  if (spriteChars[key]) return makeSpriteCritter(spriteChars[key]);
  return makeCritter(critterSpecs[key]);
}
