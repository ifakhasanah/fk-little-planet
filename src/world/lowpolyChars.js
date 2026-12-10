// Karakter low-poly yang mengikuti desain gambar Gemini (public/chars/*.webp sebagai arahan).
// Default untuk semua karakter. ?chars=sprite memakai gambar 2D-nya.
// Antarmuka sama seperti karakter lain: { group, update, state, head }.
import * as THREE from 'three';
import { textTexture } from './planet.js';
import { COZY } from '../style-mode.js';

export const LOWPOLY_CHARS = new URLSearchParams(location.search).get('chars') !== 'sprite';

const cache = new Map();
const M = (color, extra = {}) => {
  const k = color + JSON.stringify(extra);
  if (!cache.has(k)) {
    // warna terang (krem/putih) diberi sedikit cahaya sendiri supaya tidak kehijauan oleh pantulan rumput
    const c = new THREE.Color(color);
    const light = c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.8;
    cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: !COZY, ...(light ? { emissive: color, emissiveIntensity: 0.28 } : {}), ...extra }));
  }
  return cache.get(k);
};
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

function part(parent, geo, color, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], rot = null, extra) {
  const m = new THREE.Mesh(geo, M(color, extra));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  parent.add(m);
  return m;
}

/** Wajah chibi: mata besar berkilau, pipi, hidung, mulut "w". */
function face(head, d) {
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = part(head, ico(0.07, 1), '#2a1c16', [s * 0.15, -0.02, 0.33], [1, 1.2, 0.6], null, { roughness: 0.3 });
    // iris cokelat di bagian bawah mata
    part(e, ico(0.045, 1), d.iris ?? '#6b3a22', [0, -0.025, 0.035], [1, 0.8, 0.5]);
    part(e, ico(0.026, 0), '#ffffff', [-s * 0.02, 0.03, 0.06], [1, 1, 0.5], null, { emissive: '#ffffff', emissiveIntensity: 0.6 });
    part(e, ico(0.012, 0), '#ffffff', [s * 0.02, -0.025, 0.06], [1, 1, 0.5], null, { emissive: '#ffffff', emissiveIntensity: 0.6 });
    eyes.push(e);
    part(head, ico(0.06, 1), '#ff9fae', [s * 0.25, -0.12, 0.27], [1, 0.6, 0.4]);
  }
  part(head, ico(0.035, 0), '#3b2420', [0, -0.12, 0.38], [1.3, 0.9, 0.8]);
  // mulut "w": dua lengkung kecil
  for (const s of [-1, 1]) {
    const m = part(head, new THREE.TorusGeometry(0.03, 0.007, 3, 6, Math.PI), '#3b2420', [s * 0.028, -0.17, 0.365], [1, 1, 1], [0, 0, Math.PI]);
    m.castShadow = false;
  }
  return eyes;
}

function ears(head, d) {
  const inner = d.earInner ?? '#f6c3c0';
  if (d.ears === 'round') {
    for (const s of [-1, 1]) {
      const e = part(head, ico(0.1, 1), d.earColor ?? d.fur, [s * 0.25, 0.27, -0.03], [1, 1, 0.55]);
      part(e, ico(0.065, 1), inner, [0, -0.005, 0.05], [1, 1, 0.5]);
    }
    return;
  }
  if (d.ears === 'side') {
    for (const s of [-1, 1]) {
      const e = part(head, ico(0.13, 1), d.fur, [s * 0.43, 0.02, -0.02], [0.55, 1, 1]);
      part(e, ico(0.09, 1), inner, [s * 0.05, 0, 0.01], [0.5, 1, 1]);
    }
    return;
  }
  for (const s of [-1, 1]) {
    const e = part(head, new THREE.ConeGeometry(0.13, 0.3, 4), d.fur, [s * 0.22, 0.31, -0.02], [1, 1, 0.55], [0, 0, -s * 0.32]);
    part(e, new THREE.ConeGeometry(0.08, 0.2, 4), inner, [0, -0.03, 0.05], [1, 1, 0.5]);
    if (d.earTip) part(e, new THREE.ConeGeometry(0.07, 0.11, 4), d.earTip, [0, 0.1, 0.005], [1, 1, 1.05]);
  }
}

const designs = {
  mochi: {
    fur: '#f2a35c', cream: '#fff1dc', paw: '#fff1dc', iris: '#7a4422',
    extras(rig, head) {
      // garis tabby di dahi
      for (const [x, r] of [[-0.09, 0.25], [0, 0], [0.09, -0.25]]) part(head, new THREE.BoxGeometry(0.035, 0.12, 0.02), '#d9813e', [x, 0.2, 0.33], [1, 1, 1], [-0.4, 0, r]);
      // garis tabby di belakang kepala & punggung, supaya dari belakang tidak polos
      for (const y of [-0.08, 0.1]) part(head, new THREE.BoxGeometry(0.26, 0.04, 0.03), '#e08c48', [0, y, -0.355], [1, 1, 1], [0.12 - y * 0.6, 0, 0]);
      // topi pos biru + lencana amplop
      const cap = new THREE.Group();
      cap.position.set(0, 0.3, 0.02);
      cap.rotation.x = -0.15;
      head.add(cap);
      part(cap, new THREE.CylinderGeometry(0.26, 0.29, 0.14, 8), '#4f74b8');
      part(cap, new THREE.CylinderGeometry(0.27, 0.27, 0.025, 8, 1, false, -1.2, 2.4), '#3d5f9e', [0, -0.07, 0.04], [1, 1, 1.2]);
      part(cap, new THREE.BoxGeometry(0.1, 0.065, 0.02), '#f5c84b', [0, 0, 0.285]);
      // tas selempang + tali
      part(rig, new THREE.BoxGeometry(0.2, 0.17, 0.09), '#a8683a', [0.2, 0.25, 0.14], [1, 1, 1], [0, -0.4, 0]);
      part(rig, new THREE.BoxGeometry(0.21, 0.07, 0.1), '#8a5430', [0.2, 0.31, 0.15], [1, 1, 1], [0, -0.4, 0]);
      part(rig, new THREE.BoxGeometry(0.04, 0.55, 0.03), '#8a5430', [0.02, 0.43, 0.215], [1, 1, 1], [0, 0, 0.75]);
    },
    tail(rig) {
      const g = new THREE.Group();
      g.position.set(0.12, 0.2, -0.17);
      rig.add(g);
      for (let i = 0; i < 6; i++) {
        const a = i / 5;
        part(g, ico(0.06 - i * 0.003, 0), i % 2 ? '#d9813e' : '#f2a35c', [Math.sin(a * 1.5) * 0.12, a * 0.35, -Math.cos(a * 1.2) * 0.1 - a * 0.05]);
      }
      return g;
    },
  },
  anggi: {
    fur: '#ec8d4e', cream: '#fff3e3', paw: '#7a4a2e', earTip: '#7a4a2e', iris: '#6b3a22',
    extras(rig, head) {
      // pipi putih yang mengembang ke samping
      for (const s of [-1, 1]) part(head, ico(0.13, 1), '#fff3e3', [s * 0.27, -0.12, 0.12], [1, 0.7, 0.9]);
      // syal ungu rajut + ujung menjuntai + rumbai
      const scarf = part(rig, new THREE.TorusGeometry(0.2, 0.065, 5, 10), '#b79be3', [0, 0.53, 0], [1, 1, 0.9], [Math.PI / 2, 0, 0]);
      scarf.castShadow = true;
      const tail = part(rig, new THREE.BoxGeometry(0.1, 0.24, 0.05), '#a98ad8', [0.08, 0.4, 0.2], [1, 1, 1], [0.1, 0, -0.1]);
      for (let i = 0; i < 4; i++) part(tail, new THREE.CylinderGeometry(0.008, 0.008, 0.06, 3), '#9d7fd1', [-0.035 + i * 0.023, -0.14, 0]);
    },
    tail(rig) {
      const g = new THREE.Group();
      g.position.set(0.14, 0.18, -0.15);
      g.rotation.z = -0.5;
      rig.add(g);
      part(g, ico(0.15, 1), '#ec8d4e', [0, 0.12, -0.05], [0.8, 1.3, 0.8], [0.4, 0, 0]);
      part(g, ico(0.11, 1), '#fff3e3', [0, 0.32, -0.13], [0.85, 1, 0.85]);
      return g;
    },
  },

  kuaci: {
    // hamster bulat putih keabuan, topi jerami bertali hijau, sarung tangan hijau
    fur: '#e6e0da', cream: '#f8f4ef', belly: '#fbf8f4', paw: '#f3b3b6', hand: '#9cc79a', cuff: '#e9e4d2',
    iris: '#2a1c16', ears: 'round', earColor: '#d9cfc9', body: [1.45, 1.25, 1.25], scale: 0.98,
    faceShape: [[0, -0.12, 0.2], [1.3, 0.75, 0.75]],
    extras(rig, head) {
      for (const s of [-1, 1]) part(head, ico(0.15, 1), '#f8f4ef', [s * 0.28, -0.15, 0.1], [1, 0.8, 0.9]); // pipi gembul
      const hat = new THREE.Group();
      hat.position.set(0, 0.3, -0.02);
      hat.rotation.x = -0.1;
      head.add(hat);
      part(hat, new THREE.CylinderGeometry(0.5, 0.52, 0.035, 12), '#d8b26b');
      part(hat, new THREE.CylinderGeometry(0.24, 0.29, 0.2, 10), '#d8b26b', [0, 0.11, 0]);
      part(hat, new THREE.CylinderGeometry(0.293, 0.293, 0.06, 10), '#8fc18a', [0, 0.05, 0]);
    },
  },
  lele: {
    // berang-berang (beaver) cokelat, topi bucket hijau, gigi depan, ekor pipih, joran
    fur: '#a8683e', cream: '#ecc89d', paw: '#6e4128', iris: '#3a2116', ears: 'round', earInner: '#d79a77',
    body: [1.15, 1.15, 1.0],
    extras(rig, head, arms) {
      part(head, new THREE.BoxGeometry(0.045, 0.06, 0.02), '#ffffff', [-0.024, -0.215, 0.35]);
      part(head, new THREE.BoxGeometry(0.045, 0.06, 0.02), '#ffffff', [0.024, -0.215, 0.35]);
      const hat = new THREE.Group();
      hat.position.set(0, 0.25, -0.01);
      hat.rotation.x = -0.12;
      head.add(hat);
      part(hat, new THREE.CylinderGeometry(0.28, 0.36, 0.2, 10), '#9fcf9c', [0, 0.06, 0]);
      part(hat, new THREE.CylinderGeometry(0.36, 0.46, 0.06, 10), '#8cc089', [0, -0.05, 0]);
      // joran di tangan kiri
      const rod = new THREE.Group();
      rod.position.set(0, -0.2, 0.03);
      rod.rotation.z = 1.25;
      arms[0].add(rod);
      part(rod, new THREE.CylinderGeometry(0.012, 0.02, 1.0, 5), '#c99a5e', [0, 0.42, 0]);
      part(rod, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), '#9aa3ab', [0, 0.08, 0.04], [1, 1, 1], [Math.PI / 2, 0, 0]);
      part(rod, new THREE.CylinderGeometry(0.003, 0.003, 0.9, 3), '#f4f0e6', [0.02, 0.45, 0.005]).castShadow = false;
    },
    tail(rig) {
      const g = new THREE.Group();
      g.position.set(0.05, 0.08, -0.22);
      rig.add(g);
      part(g, ico(0.16, 1), '#6e4128', [0.05, 0, -0.14], [1.1, 0.25, 1.5], [0.15, 0.3, 0]);
      return g;
    },
  },
  raka: {
    // rakun abu-abu, topeng gelap, celemek hijau mint, ekor bergaris
    fur: '#a3a3aa', cream: '#f2f0ec', paw: '#4b4b55', iris: '#2a1c16', earInner: '#e6e2de', scale: 1.08,
    extras(rig, head) {
      // topeng: bercak gelap di sekitar mata (di belakang mata)
      for (const s of [-1, 1]) part(head, ico(0.12, 1), '#55555f', [s * 0.16, -0.04, 0.27], [1.25, 0.8, 0.6], [0, 0, -s * 0.25]);
      part(head, ico(0.07, 1), '#f2f0ec', [0, 0.12, 0.31], [2.2, 0.6, 0.5]); // alis putih
      // celemek
      part(rig, new THREE.BoxGeometry(0.4, 0.34, 0.05), '#9fd6b4', [0, 0.27, 0.215], [1, 1, 1], [-0.08, 0, 0]);
      part(rig, new THREE.BoxGeometry(0.26, 0.18, 0.04), '#9fd6b4', [0, 0.5, 0.2], [1, 1, 1], [0.1, 0, 0]);
      part(rig, new THREE.BoxGeometry(0.16, 0.08, 0.02), '#8cc6a3', [0, 0.22, 0.245]); // kantong
      for (const s of [-1, 1]) part(rig, new THREE.BoxGeometry(0.035, 0.2, 0.03), '#8cc6a3', [s * 0.1, 0.62, 0.15], [1, 1, 1], [0.5, 0, 0]);
    },
    tail(rig) {
      const g = new THREE.Group();
      g.position.set(0.16, 0.15, -0.18);
      g.rotation.z = -0.7;
      rig.add(g);
      for (let i = 0; i < 5; i++) part(g, ico(0.1 - i * 0.008, 1), i % 2 ? '#4b4b55' : '#b9b9c0', [0, i * 0.08, -i * 0.025], [1, 0.75, 1]);
      return g;
    },
  },
  gogo: {
    // monyet cokelat, wajah krem, telinga samping besar, ikat kepala oranye, ekor melingkar
    fur: '#a8643c', cream: '#f6d2b0', face: '#f6d2b0', paw: '#f0c09a', iris: '#3a2116', ears: 'side', earInner: '#f0c09a',
    faceShape: [[0, -0.07, 0.15], [1.3, 1.0, 0.85]],
    extras(rig, head) {
      part(head, new THREE.ConeGeometry(0.05, 0.12, 4), '#a8643c', [0, 0.38, 0], [1, 1, 1], [0, 0, 0.3]); // jambul
      const band = part(head, new THREE.TorusGeometry(0.39, 0.065, 4, 14), '#f5874a', [0, 0.11, -0.01], [1.06, 1, 0.98], [Math.PI / 2 - 0.12, 0, 0]);
      band.castShadow = false;
      part(head, ico(0.06, 0), '#e57a3a', [0.26, 0.2, -0.22]);
      part(head, new THREE.BoxGeometry(0.05, 0.14, 0.03), '#e57a3a', [0.3, 0.1, -0.27], [1, 1, 1], [0, 0, 0.4]);
    },
    tail(rig) {
      const g = new THREE.Group();
      g.position.set(0.12, 0.15, -0.2);
      rig.add(g);
      part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.3, 5), '#a8643c', [0.08, 0.1, -0.05], [1, 1, 1], [0.4, 0, -0.9]);
      part(g, new THREE.TorusGeometry(0.09, 0.03, 4, 10, Math.PI * 1.6), '#a8643c', [0.25, 0.3, -0.1], [1, 1, 1], [0, 0.3, 0]);
      return g;
    },
  },
};

export function hasLowpolyDesign(key) { return LOWPOLY_CHARS && !!designs[key]; }

let bubbleTex;
function bubble() {
  bubbleTex ??= textTexture((ctx, w, h) => {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(w / 2, h / 2 - 6, 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0607e'; ctx.font = '72px Lemon, Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', w / 2, h / 2 - 2);
  }, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, depthTest: false }));
  s.scale.setScalar(0.42);
  s.renderOrder = 10;
  return s;
}

export function makeLowpolyChar(key) {
  const d = designs[key];
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  // badan kecil, kepala besar (proporsi chibi)
  const [bx, by, bz] = d.body ?? [1, 1.12, 0.92];
  part(rig, ico(0.25, 1), d.fur, [0, 0.33 * (by / 1.12), 0], [bx, by, bz]);
  part(rig, ico(0.18, 1), d.belly ?? d.cream, [0, 0.31 * (by / 1.12), 0.12 * (bz / 0.92)], [bx, by * 1.03, 0.6 * (bz / 0.92)]);
  const head = new THREE.Group();
  head.position.y = 0.88 + (by - 1.12) * 0.28;
  rig.add(head);
  part(head, ico(0.38, 1), d.fur, [0, 0, 0], [1.08, 0.94, 0.95]);
  part(head, ico(0.25, 1), d.face ?? d.cream, ...(d.faceShape ?? [[0, -0.13, 0.17], [1.35, 0.72, 0.8]])); // moncong/pipi
  ears(head, d);
  const eyes = face(head, d);
  // tangan terbuka ke samping & kaki pendek
  const arms = [];
  for (const s of [-1, 1]) {
    const pv = new THREE.Group();
    pv.position.set(s * 0.22 * bx, 0.47 * (by / 1.12), 0.02);
    pv.rotation.z = s * 0.9;
    rig.add(pv);
    part(pv, new THREE.CapsuleGeometry(0.06, 0.12, 2, 5), d.fur, [0, -0.1, 0]);
    part(pv, ico(0.07, 0), d.hand ?? d.paw, [0, -0.2, 0.01]);
    if (d.cuff) part(pv, new THREE.CylinderGeometry(0.07, 0.07, 0.05, 6), d.cuff, [0, -0.15, 0]);
    arms.push(pv);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const pv = new THREE.Group();
    pv.position.set(s * 0.11 * bx, 0.13, 0.02);
    rig.add(pv);
    part(pv, new THREE.CapsuleGeometry(0.075, 0.06, 2, 5), d.fur, [0, -0.04, 0]);
    part(pv, ico(0.08, 0), d.foot ?? d.paw, [0, -0.1, 0.03], [1, 0.6, 1.2]);
    legs.push(pv);
  }
  d.extras?.(rig, head, arms);
  const tail = d.tail?.(rig);

  const bub = bubble();
  bub.position.y = 1.55;
  bub.visible = false;
  group.add(bub);

  const state = { walk: 0, wave: false, talk: false, alert: false };
  let blinkT = 1 + Math.random() * 3;
  const phase = Math.random() * 10;
  function update(time, dt) {
    const tt = time + phase;
    const w = state.walk;
    rig.position.y = Math.abs(Math.sin(tt * (w ? 12 : 2))) * (w ? 0.08 : 0.02);
    rig.rotation.z = w ? Math.sin(tt * 12) * 0.06 : 0;
    legs[0].rotation.x = w ? Math.sin(tt * 12) * 0.7 : 0;
    legs[1].rotation.x = w ? -Math.sin(tt * 12) * 0.7 : 0;
    arms[1].rotation.z = state.wave ? 2.4 + Math.sin(tt * 9) * 0.4 : 0.9 + (w ? Math.sin(tt * 12) * 0.3 : Math.sin(tt * 2) * 0.05);
    arms[0].rotation.z = -0.9 - (w ? Math.sin(tt * 12) * 0.3 : Math.sin(tt * 2) * 0.05);
    head.rotation.z = state.talk ? Math.sin(tt * 5) * 0.08 : Math.sin(tt * 0.8) * 0.04;
    head.rotation.x = state.talk ? Math.sin(tt * 9) * 0.04 : 0;
    if (tail) tail.rotation.y = Math.sin(tt * 2.5) * 0.3;
    blinkT -= dt;
    const closed = blinkT < 0.12;
    eyes.forEach((e) => (e.scale.y = closed ? 0.15 : 1.2));
    if (blinkT < 0) blinkT = 2 + Math.random() * 3;
    bub.visible = state.alert;
    bub.position.y = 1.55 + Math.sin(tt * 3) * 0.05;
  }
  group.scale.setScalar(d.scale ?? 1.05);
  return { group, update, state, head };
}
