// Matematika permukaan planet.
// Persimpangan (X) ada di kutub atas (0,1,0). Setiap jalan adalah busur lingkaran besar
// dari X ke arah azimut `az` (derajat; 0 = -Z, positif = ke kanan / +X).
// `a` = jarak sudut dari X dalam radian.
import * as THREE from 'three';

export const R = 22;
export const X = new THREE.Vector3(0, 1, 0);
export const EYE = 1.55;

const DEG = Math.PI / 180;

/** Vektor tangen di kutub untuk azimut az. */
export function baseTangent(az, out = new THREE.Vector3()) {
  return out.set(Math.sin(az * DEG), 0, -Math.cos(az * DEG));
}

/** Arah satuan (titik di bola satuan) pada jalan az sejauh a. */
export function dirAt(az, a, out = new THREE.Vector3()) {
  const t = baseTangent(az);
  return out.copy(X).multiplyScalar(Math.cos(a)).addScaledVector(t, Math.sin(a));
}

/** Tangen satuan menjauhi X pada jalan az sejauh a. */
export function tangentAt(az, a, out = new THREE.Vector3()) {
  const t = baseTangent(az);
  return out.copy(X).multiplyScalar(-Math.sin(a)).addScaledVector(t, Math.cos(a));
}

/** Titik di permukaan (+ ketinggian h). */
export function pointAt(az, a, h = 0, out = new THREE.Vector3()) {
  return dirAt(az, a, out).multiplyScalar(R + h);
}

/** Geser titik permukaan secara lokal: maju (sepanjang tangen) dan ke samping (kanan). */
export function offsetPoint(az, a, forward, side, h = 0, out = new THREE.Vector3()) {
  // Ke samping = rotasi kecil di sekitar sumbu tangen.
  const n = dirAt(az, a + forward / R);
  const tg = tangentAt(az, a + forward / R);
  const right = new THREE.Vector3().crossVectors(tg, n).normalize();
  return out.copy(n).multiplyScalar(Math.cos(side / R)).addScaledVector(right, Math.sin(side / R)).multiplyScalar(R + h);
}

/**
 * Tempatkan objek di permukaan: sumbu +Y lokal = normal, +Z lokal = `front`.
 * front tidak harus tegak lurus normal; akan diproyeksikan.
 */
export function placeOnSurface(obj, pos, front) {
  const up = pos.clone().normalize();
  const z = front.clone().addScaledVector(up, -front.dot(up)).normalize();
  const x = new THREE.Vector3().crossVectors(up, z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, up, z);
  obj.quaternion.setFromRotationMatrix(m);
  obj.position.copy(pos);
  return obj;
}

/** Titik acak seragam di bola satuan. */
export function randomDir(rand, out = new THREE.Vector3()) {
  const u = rand() * 2 - 1;
  const th = rand() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  return out.set(s * Math.cos(th), u, s * Math.sin(th));
}

/** Jarak sudut (rad) dari titik satuan p ke busur jalan az (0..aEnd). */
export function distToPath(p, az, aEnd) {
  const t = baseTangent(az);
  const nrm = new THREE.Vector3().crossVectors(X, t); // normal bidang lingkaran besar
  const off = Math.asin(THREE.MathUtils.clamp(p.dot(nrm), -1, 1));
  // proyeksi ke bidang -> sudut sepanjang busur
  const along = Math.atan2(p.dot(t), p.dot(X));
  if (along >= 0 && along <= aEnd) return Math.abs(off);
  const endA = along < 0 ? 0 : aEnd;
  return p.angleTo(dirAt(az, endA));
}

/** PRNG kecil yang bisa di-seed supaya dunia sama setiap kali dibuka. */
export function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
