// Helper bentuk & material low-poly yang dipakai bersama oleh dunia dan karakter.
import * as THREE from 'three';

/** Material permukaan flat-shaded. params seperti MeshStandardMaterial. */
export function surfaceMaterial(params = {}) {
  return new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, ...params });
}

/** Gumpalan bersudut (daun, awan, bunga). */
export const blobGeometry = (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail);

/** Kotak bersudut tajam. */
export const boxGeometry = (w, h, d) => new THREE.BoxGeometry(w, h, d);
