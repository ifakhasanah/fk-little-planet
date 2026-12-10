// Mode gaya visual. Default: low-poly. Tambahkan ?style=cozy di URL untuk gaya "cozy 3D"
// (shading halus tanpa garis, warna jenuh-lembut, rumput lebat bergoyang, bentuk membulat,
// bayangan lembut kebiruan, ambient occlusion + bloom tipis). Semua perbedaan gaya ada di sini.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const COZY = new URLSearchParams(location.search).get('style') === 'cozy';

/* ---------------- material ---------------- */
/**
 * Material permukaan sesuai gaya aktif. params seperti MeshStandardMaterial, plus:
 *  fur: true   -> bulu lembut (sheen) untuk karakter
 *  gloss: true -> mengilap (mata)
 */
export function surfaceMaterial(params = {}) {
  const { fur, gloss, ...p } = params;
  if (!COZY) return new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, ...p });
  const { flatShading, ...rest } = p;
  if (fur) {
    const c = new THREE.Color(rest.color ?? '#ffffff');
    return new THREE.MeshPhysicalMaterial({
      roughness: 0.75, metalness: 0, sheen: 0.35, sheenRoughness: 0.55,
      sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.15), ...rest,
    });
  }
  if (gloss) return new THREE.MeshPhysicalMaterial({ roughness: 0.15, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, ...rest });
  return new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...rest });
}

/* ---------------- geometri ---------------- */
/** Gumpalan: bersudut di low-poly, bulat bergelombang lembut di cozy. */
export function blobGeometry(r, detail = 0) {
  if (!COZY) return new THREE.IcosahedronGeometry(r, detail);
  let g = new THREE.IcosahedronGeometry(r, 4);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const seed = r * 13.7;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    // tonjolan lembut seperti gumpalan daun / awan
    const bump = 0.09 * Math.sin(n.x * 5 + seed) * Math.sin(n.y * 4 + seed * 0.7) * Math.sin(n.z * 5 - seed) + 0.05 * Math.sin(n.x * 9 + n.z * 7 + seed);
    v.copy(n).multiplyScalar(r * (1 + bump));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  g = g.toNonIndexed();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return g;
}

/** Kotak: tajam di low-poly, sudut membulat di cozy. */
export function boxGeometry(w, h, d) {
  if (!COZY) return new THREE.BoxGeometry(w, h, d);
  return new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.28);
}

/** Pengali segmen bola (lebih halus di cozy). */
export const SEG = COZY ? 2 : 1;

/* ---------------- rumput lebat bergoyang (cozy) ---------------- */
export const grassUniforms = { uTime: { value: 0 } };

/** Geometri satu rumpun: beberapa helai meruncing. Normal menghadap atas supaya cahayanya seperti tanah. */
export function clumpGeometry(rand) {
  const pos = [];
  const col = [];
  const hAttr = [];
  const idx = [];
  const base = new THREE.Color('#3f8f33');
  const tip = new THREE.Color('#a8e46a');
  const c = new THREE.Color();
  const blades = 6;
  for (let b = 0; b < blades; b++) {
    const ang = (b / blades) * Math.PI * 2 + rand() * 0.8;
    const ox = Math.cos(ang) * 0.09 * rand();
    const oz = Math.sin(ang) * 0.09 * rand();
    const h = 0.13 + rand() * 0.13;
    const w = 0.075 + rand() * 0.025;
    const lean = 0.05 + rand() * 0.05;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const px = -dz; // arah lebar helai
    const pz = dx;
    const start = pos.length / 3;
    const rows = [[0, w], [0.6, w * 0.8], [1, 0]];
    for (const [t, ww] of rows) {
      const y = h * t;
      const lx = ox + dx * lean * t * t;
      const lz = oz + dz * lean * t * t;
      c.copy(base).lerp(tip, Math.pow(t, 0.8));
      const sides = ww === 0 ? [0] : [-1, 1];
      for (const s of sides) {
        pos.push(lx + px * ww * 0.5 * s, y, lz + pz * ww * 0.5 * s);
        col.push(c.r, c.g, c.b);
        hAttr.push(t);
      }
    }
    idx.push(start, start + 1, start + 2, start + 1, start + 3, start + 2, start + 2, start + 3, start + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('grassH', new THREE.Float32BufferAttribute(hAttr, 1));
  const nrm = new Float32Array(pos.length);
  for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

export function grassMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float grassH;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3]);
        #else
          vec3 ip = vec3(0.0);
        #endif
        float ph = ip.x * 0.55 + ip.z * 0.45 + ip.y * 0.3;
        float sway = sin(uTime * 1.7 + ph) * 0.6 + sin(uTime * 3.1 + ph * 1.7) * 0.25;
        float k = grassH * grassH;
        transformed.x += sway * 0.05 * k;
        transformed.z += cos(uTime * 1.3 + ph) * 0.03 * k;`);
  };
  m.customProgramCacheKey = () => 'fk-grass';
  return m;
}

/* ---------------- langit ---------------- */
export function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#7ec8ee');
  g.addColorStop(0.5, '#bfe6f4');
  g.addColorStop(0.82, '#f3ecdf');
  g.addColorStop(1, '#ffe2cc');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Kabut lembut ke arah cakrawala (hanya cozy, setelah mendarat). */
export function setFog(scene, on) {
  if (!COZY) return;
  scene.fog = on ? new THREE.Fog('#cfe8f4', 32, 95) : null;
}

/* ---------------- kilau kecil di sekitar proyek ---------------- */
let sparkTex;
function sparkleTexture() {
  if (sparkTex) return sparkTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,248,215,0.9)');
  g.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  // bintang 4 sudut
  ctx.moveTo(32, 0); ctx.quadraticCurveTo(36, 28, 64, 32); ctx.quadraticCurveTo(36, 36, 32, 64);
  ctx.quadraticCurveTo(28, 36, 0, 32); ctx.quadraticCurveTo(28, 28, 32, 0);
  ctx.fill();
  sparkTex = new THREE.CanvasTexture(c);
  sparkTex.colorSpace = THREE.SRGBColorSpace;
  return sparkTex;
}

/** Kilau berkelip di sekitar objek. Mengembalikan fungsi animasi (time) => void. */
export function addSparkles(parent, { count = 5, radius = 0.6, height = 1.5, size = 0.2 } = {}) {
  if (!COZY) return () => {};
  const list = [];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const a = (i / count) * Math.PI * 2;
    s.position.set(Math.cos(a) * radius, height + (i % 3) * 0.25, Math.sin(a) * radius * 0.6 + 0.2);
    s.userData.phase = i * 1.7;
    s.raycast = () => {};
    parent.add(s);
    list.push(s);
  }
  return (t) => {
    for (const s of list) {
      const k = Math.max(0, Math.sin(t * 2.2 + s.userData.phase));
      s.scale.setScalar(size * (0.3 + k));
      s.material.opacity = k;
    }
  };
}
