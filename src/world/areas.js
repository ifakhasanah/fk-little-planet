// Lima area. Tiap area dibangun di bidang lokal: +Y = atas, +Z = menghadap persimpangan
// (sisi yang dilihat pengunjung saat tiba). Benda diturunkan sedikit mengikuti lengkung planet.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { R, pointAt, tangentAt, placeOnSurface, mulberry32 } from './sphere.js';
import { mat, shadowAll, textTexture, AREA_A } from './planet.js';
import { makeCharacter, furriendSpecFor, spriteChars } from './characters.js';
import { areas, profile } from '../data/portfolio.js';
import { t } from '../i18n.js';
import { COZY, surfaceMaterial, blobGeometry, boxGeometry, addSparkles } from '../style-mode.js';

const drop = (x, z) => (x * x + z * z) / (2 * R);

function at(obj, x, y, z) {
  obj.position.set(x, y, z);
  return obj;
}

function put(parent, obj, x, z, y = 0) {
  obj.position.set(x, y - drop(x, z), z);
  parent.add(obj);
  return obj;
}

/** Bidang tanah melengkung (lingkaran/oval) mengikuti planet. */
function patch(rx, rz, color, y = 0.03, seg = 28) {
  const g = new THREE.CircleGeometry(1, seg);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * rx;
    const z = p.getZ(i) * rz;
    p.setXYZ(i, x, y - drop(x, z), z);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, { polygonOffset: true, polygonOffsetFactor: -3 }));
  m.receiveShadow = true;
  return m;
}

function glowMat(color) {
  const m = surfaceMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.6 });
  m.userData.glow = true;
  return m;
}

function fence(group, w, d, gapFront = 2.2) {
  const wood = mat('#c9955f');
  const postG = new THREE.CylinderGeometry(0.06, 0.07, 0.8, 5);
  const segs = [];
  const add = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 1.2));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const z = z0 + ((z1 - z0) * i) / n;
      const p = new THREE.Mesh(postG, wood);
      put(group, p, x, z, 0.4);
    }
    for (const h of [0.35, 0.65]) {
      const rail = new THREE.Mesh(boxGeometry(len, 0.06, 0.05), wood);
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      put(group, rail, mx, mz, h);
      rail.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
      segs.push(rail);
    }
  };
  const hw = w / 2;
  const hd = d / 2;
  add(-hw, -hd, hw, -hd);
  add(-hw, -hd, -hw, hd);
  add(hw, -hd, hw, hd);
  add(-hw, hd, -gapFront / 2, hd);
  add(gapFront / 2, hd, hw, hd);
}

/* ---------------- 1. ladang bunga matahari ---------------- */
function sunflowerHead(r) {
  const parts = [new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 0.25, 10).rotateX(Math.PI / 2)];
  const petals = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = new THREE.ConeGeometry(r * 0.22, r * 0.75, 4).rotateZ(-Math.PI / 2).translate(r * 0.8, 0, -0.01);
    p.rotateZ(a);
    petals.push(p);
  }
  return { disk: parts[0], petals: mergeGeometries(petals) };
}

function buildSunflower(group, ar, interact, anim) {
  group.add(patch(4.2, 3.4, '#a87a4f'));
  fence(group, 9, 7.4);
  const rand = mulberry32(5);
  // ladang kecil (instanced)
  const small = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 9; col++) {
      const x = -3.6 + col * 0.9 + (rand() - 0.5) * 0.2;
      const z = -2.8 + row * 0.75 + (rand() - 0.5) * 0.2;
      small.push([x, z, 0.8 + rand() * 0.5]);
    }
  }
  const { disk, petals } = sunflowerHead(0.22);
  const stem = new THREE.CylinderGeometry(0.03, 0.04, 1, 5).translate(0, 0.5, 0);
  const leaf = new THREE.SphereGeometry(0.12, 5, 3).scale(1.6, 0.2, 0.8);
  const iStem = new THREE.InstancedMesh(stem, mat('#5aa84a'), small.length);
  const iLeaf = new THREE.InstancedMesh(leaf, mat('#64b553'), small.length * 2);
  const iDisk = new THREE.InstancedMesh(disk, mat('#6b4423'), small.length);
  const iPet = new THREE.InstancedMesh(petals, mat('#ffcf2e'), small.length);
  const o = new THREE.Object3D();
  small.forEach(([x, z, h], i) => {
    const y = -drop(x, z);
    o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.updateMatrix();
    iStem.setMatrixAt(i, o.matrix);
    for (const s of [0, 1]) {
      o.position.set(x + (s ? 0.12 : -0.12), y + h * (0.35 + s * 0.2), z); o.scale.set(1, 1, 1); o.rotation.set(0, s * Math.PI, s ? 0.4 : -0.4); o.updateMatrix();
      iLeaf.setMatrixAt(i * 2 + s, o.matrix);
    }
    o.position.set(x, y + h, z + 0.03); o.rotation.set(-0.2, 0, 0); o.scale.setScalar(1); o.updateMatrix();
    iDisk.setMatrixAt(i, o.matrix);
    iPet.setMatrixAt(i, o.matrix);
  });
  [iStem, iLeaf, iDisk, iPet].forEach((m) => { m.castShadow = true; m.receiveShadow = true; group.add(m); });

  // bunga proyek raksasa
  const big = sunflowerHead(0.5);
  ar.projects.forEach((p, i) => {
    const n = ar.projects.length;
    const x = (i - (n - 1) / 2) * 1.7;
    const f = new THREE.Group();
    f.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2, 6).translate(0, 1, 0), mat('#4f9f45')));
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 3).scale(1.6, 0.2, 0.8), mat('#5aa84a'));
      l.position.set(s * 0.25, 0.8 + (s > 0 ? 0.3 : 0), 0);
      l.rotation.z = s * 0.4;
      f.add(l);
    }
    const head = new THREE.Group();
    head.position.set(0, 2.05, 0.05);
    head.rotation.x = -0.15;
    head.add(new THREE.Mesh(big.disk, mat('#6b4423')));
    const pm = glowMat('#ffc21a');
    head.add(new THREE.Mesh(big.petals, pm));
    f.add(head);
    put(group, f, x, 1.2);
    shadowAll(f);
    f.userData = { type: 'project', areaId: ar.id, projectId: p.id, hover: 0 };
    interact.push(f);
    anim.push((tm) => {
      head.rotation.z = Math.sin(tm * 1.3 + i) * 0.08;
      pm.emissiveIntensity = 0.2 + (Math.sin(tm * 2.5 + i) * 0.5 + 0.5) * 0.35;
    });
  });
  return { friend: [-2.6, 4.5], friendRot: 0.35 };
}

/* ---------------- 2. kebun mangga ---------------- */
function mangoTree(scale, rand) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 6).translate(0, 0.8, 0), mat('#8a5a33'));
  g.add(trunk);
  const crown = mat('#4f9f45');
  const blobs = [[0, 2.1, 0, 1.1], [0.7, 1.8, 0.2, 0.75], [-0.7, 1.85, -0.1, 0.8], [0.1, 2.6, -0.2, 0.7]];
  for (const [x, y, z, r] of blobs) {
    const b = new THREE.Mesh(blobGeometry(r), crown);
    b.position.set(x, y, z);
    g.add(b);
  }
  const mango = new THREE.SphereGeometry(0.11, 7, 5).scale(0.8, 1.2, 0.8);
  for (let i = 0; i < 7; i++) {
    const a = rand() * Math.PI * 2;
    const m = new THREE.Mesh(mango, mat(rand() < 0.5 ? '#ffb02e' : '#f7d046'));
    m.position.set(Math.cos(a) * 0.95, 1.35 + rand() * 0.5, Math.sin(a) * 0.95);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildMango(group, ar, interact, anim) {
  group.add(patch(4.6, 3.8, '#93c96f'));
  const rand = mulberry32(9);
  for (const [x, z, s] of [[-3.2, -2.2, 0.9], [0, -2.8, 1.05], [3.2, -2.0, 0.95], [-3.6, 1.0, 0.75], [3.7, 1.2, 0.8]]) {
    put(group, shadowAll(mangoTree(s, rand)), x, z);
  }
  ar.projects.forEach((p, i) => {
    const n = ar.projects.length;
    const x = (i - (n - 1) / 2) * 3.0;
    const tree = mangoTree(1.15, rand);
    const m = glowMat('#ffa31a');
    const big = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7).scale(0.85, 1.15, 0.85), m);
    big.position.set(0.15, 1.45, 0.95);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), mat('#6b4a2b'));
    stalk.position.set(0.15, 1.85, 0.95);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 3).scale(1.5, 0.2, 0.7), mat('#5aa84a'));
    leaf.position.set(0.28, 1.8, 0.95);
    tree.add(big, stalk, leaf);
    put(group, shadowAll(tree), x, 0.4);
    tree.userData = { type: 'project', areaId: ar.id, projectId: p.id, hover: 0 };
    interact.push(tree);
    anim.push((tm) => {
      big.rotation.z = Math.sin(tm * 2 + i) * 0.15;
      m.emissiveIntensity = 0.2 + (Math.sin(tm * 2.5 + i) * 0.5 + 0.5) * 0.4;
    });
  });
  // keranjang & tangga
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.3, 8), mat('#c9955f'));
  put(group, basket, -1.6, 2.6, 0.15);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), mat('#ffb02e'));
    put(group, m, -1.6 + (i - 1.5) * 0.12, 2.6 + (i % 2) * 0.08, 0.33);
  }
  const ladder = new THREE.Group();
  for (const s of [-1, 1]) ladder.add(at(new THREE.Mesh(boxGeometry(0.06, 2.2, 0.06), mat('#c9955f')), s * 0.22, 1.1, 0));
  for (let i = 0; i < 6; i++) ladder.add(at(new THREE.Mesh(boxGeometry(0.44, 0.05, 0.05), mat('#c9955f')), 0, 0.25 + i * 0.36, 0));
  ladder.rotation.x = -0.25;
  put(group, shadowAll(ladder), -3.0, 1.5);
  return { friend: [-2.4, 3.0], friendRot: 0.3 };
}

/* ---------------- 3. kolam ikan ---------------- */
function fishGeo() {
  const body = new THREE.SphereGeometry(0.22, 8, 6).scale(1.6, 0.9, 0.6);
  const tail = new THREE.ConeGeometry(0.16, 0.25, 4).rotateZ(Math.PI / 2).translate(-0.42, 0, 0);
  return mergeGeometries([body.toNonIndexed(), tail.toNonIndexed()]);
}

function buildPond(group, ar, interact, anim) {
  group.add(patch(3.6, 2.8, '#d9c89a', 0.025));
  const water = patch(3.0, 2.3, '#5cc3e6', 0.05);
  water.material = new THREE.MeshStandardMaterial({ color: '#5cc3e6', roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -4 });
  group.add(water);
  const rand = mulberry32(3);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const s = new THREE.Mesh(blobGeometry(0.22 + rand() * 0.15), mat(rand() < 0.5 ? '#cfc8bb' : '#b9b2a6'));
    s.scale.y = 0.55;
    put(group, s, Math.cos(a) * 3.15, Math.sin(a) * 2.45, 0.05);
    s.castShadow = true;
  }
  // teratai
  for (const [x, z] of [[-1.5, -0.8], [-0.8, -1.4], [1.2, -1.2], [-1.9, 0.6]]) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 9, 1, false, 0.3, Math.PI * 1.8), mat('#5fae4e'));
    put(group, pad, x, z, 0.07);
    if (rand() < 0.6) put(group, new THREE.Mesh(blobGeometry(0.08), mat('#ffb4c2')), x, z, 0.14);
  }
  // alang-alang
  for (let i = 0; i < 10; i++) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.8 + rand() * 0.4, 3).translate(0, 0.45, 0), mat('#6b9b3a'));
    const a = Math.PI * 1.1 + rand() * 0.8;
    put(group, r, Math.cos(a) * 3.3, Math.sin(a) * 2.6);
    r.add(at(new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 2, 4), mat('#8a5a33')), 0, 0.9, 0));
  }
  // dermaga
  const dock = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(boxGeometry(1.1, 0.06, 0.24), mat(i % 2 ? '#c9955f' : '#b98550'));
    plank.position.set(0, 0.3, i * 0.27);
    dock.add(plank);
  }
  for (const [x, z] of [[-0.5, 0], [0.5, 0], [-0.5, 1.35], [0.5, 1.35]]) {
    dock.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 5), mat('#8a5a33')), x, 0.15, z));
  }
  dock.rotation.y = Math.PI * 0.5;
  put(group, shadowAll(dock), 1.4, 1.2);
  // ember
  put(group, shadowAll(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 8), mat('#5b8fd9'))), 2.0, 1.75, 0.45);

  // ikan proyek: melompat membentuk busur
  ar.projects.forEach((p, i) => {
    const holder = new THREE.Group();
    const fm = glowMat('#ff8a3d');
    const fish = new THREE.Mesh(fishGeo(), fm);
    fish.castShadow = true;
    holder.add(fish);
    // area klik yang lebih besar dan tak terlihat
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.6;
    holder.add(hit);
    // riak
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    holder.add(ring);
    put(group, holder, -0.6 + i * 1.2, -0.2);
    holder.userData = { type: 'project', areaId: ar.id, projectId: p.id, hover: 0 };
    interact.push(holder);
    anim.push((tm) => {
      const cyc = (tm * 0.45 + i * 0.5) % 1; // 0..1
      const jump = cyc < 0.45 ? cyc / 0.45 : -1;
      if (jump >= 0) {
        const x = (jump - 0.5) * 1.6;
        fish.position.set(x, 0.1 + Math.sin(jump * Math.PI) * 1.3, 0);
        fish.rotation.z = Math.cos(jump * Math.PI) * 1.0;
      } else {
        // berenang di bawah permukaan, terlihat samar
        const s = (cyc - 0.45) / 0.55;
        fish.position.set(Math.cos(s * Math.PI) * 0.8, 0.0, Math.sin(s * Math.PI * 2) * 0.4);
        fish.rotation.z = 0;
      }
      const r = (tm * 0.9) % 1;
      ring.scale.setScalar(1 + r * 4);
      ring.material.opacity = 0.6 * (1 - r);
      fm.emissiveIntensity = 0.3 + (Math.sin(tm * 3) * 0.5 + 0.5) * 0.3;
    });
  });
  return { friend: [1.65, 1.95], friendY: 0.33, friendRot: -0.5 };
}

/* ---------------- 4. kebun anggur ---------------- */
function grapeBunch(r, color) {
  const parts = [];
  const g = new THREE.SphereGeometry(r, 6, 4);
  let k = 0;
  for (let row = 0; row < 5; row++) {
    const n = 5 - row;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + row;
      const rad = (n - 1) * r * 0.45;
      parts.push(g.clone().translate(Math.cos(a) * rad, -row * r * 1.5, Math.sin(a) * rad));
      k++;
    }
  }
  const merged = mergeGeometries(parts);
  return new THREE.Mesh(merged, typeof color === 'string' ? mat(color) : color);
}

function buildVineyard(group, ar, interact, anim) {
  group.add(patch(4.4, 3.6, '#a0cf7a'));
  const wood = mat('#b07a4a');
  const leaf = mat('#5aa84a');
  // pergola
  const per = new THREE.Group();
  for (const x of [-1.6, 1.6]) for (const z of [-1.2, 1.2]) {
    per.add(at(new THREE.Mesh(boxGeometry(0.16, 2.6, 0.16), wood), x, 1.3, z));
  }
  for (const z of [-1.2, 1.2]) per.add(at(new THREE.Mesh(boxGeometry(3.7, 0.14, 0.16), wood), 0, 2.6, z));
  for (let i = 0; i < 6; i++) per.add(at(new THREE.Mesh(boxGeometry(0.1, 0.1, 2.8), wood), -1.5 + i * 0.6, 2.72, 0));
  const rand = mulberry32(21);
  for (let i = 0; i < 16; i++) {
    const b = new THREE.Mesh(blobGeometry(0.35 + rand() * 0.2), leaf);
    b.position.set(-1.6 + rand() * 3.2, 2.85 + rand() * 0.15, -1.2 + rand() * 2.4);
    per.add(b);
  }
  for (let i = 0; i < 6; i++) {
    const gb = grapeBunch(0.06, rand() < 0.5 ? '#7b4bc4' : '#9a6ad8');
    gb.position.set(-1.4 + rand() * 2.8, 2.55, -1.0 + rand() * 1.6);
    per.add(gb);
  }
  put(group, shadowAll(per), 0, -0.3);

  // barisan anggur di samping
  for (const x of [-3.4, 3.4]) {
    for (let k = 0; k < 4; k++) {
      const z = -2.4 + k * 1.4;
      const v = new THREE.Group();
      v.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.3, 5), wood), 0, 0.65, 0));
      const bush = new THREE.Mesh(blobGeometry(0.45), leaf);
      bush.position.y = 1.15;
      bush.scale.set(0.8, 0.9, 1.4);
      v.add(bush);
      for (const s of [-1, 1]) {
        const gb = grapeBunch(0.045, '#8a5bd0');
        gb.position.set(s * 0.32, 0.95, (rand() - 0.5) * 0.4);
        v.add(gb);
      }
      put(group, shadowAll(v), x, z);
    }
  }

  ar.projects.forEach((p, i) => {
    const gm = glowMat('#9d5cf0');
    const bunch = grapeBunch(0.11, gm);
    const holder = new THREE.Group();
    holder.add(bunch);
    holder.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 3).scale(1.6, 0.2, 1), leaf), 0.1, 0.12, 0));
    const n = ar.projects.length;
    put(group, holder, (i - (n - 1) / 2) * 1.2, 0.6, 2.35);
    shadowAll(holder);
    holder.userData = { type: 'project', areaId: ar.id, projectId: p.id, hover: 0 };
    interact.push(holder);
    anim.push((tm) => {
      bunch.rotation.z = Math.sin(tm * 1.6 + i) * 0.12;
      gm.emissiveIntensity = 0.25 + (Math.sin(tm * 2.5 + i) * 0.5 + 0.5) * 0.4;
    });
  });
  // keranjang Anggi
  put(group, shadowAll(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.28, 8), mat('#c9955f'))), 2.1, 2.9, 0.14);
  put(group, grapeBunch(0.05, '#7b4bc4'), 2.1, 2.9, 0.4);
  return { friend: [2.5, 2.6], friendRot: -0.35 };
}

/* ---------------- 5. toko profil ---------------- */
function shopSignTexture() {
  return textTexture((ctx, w, h) => {
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath();
    ctx.roundRect(6, 6, w - 12, h - 12, 30);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#e0607e';
    ctx.stroke();
    ctx.fillStyle = '#5b3a1e';
    ctx.font = '70px Lemon, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t({ en: `${profile.name}'s Shop`, id: `Toko ${profile.name}` }), w / 2, h / 2 + 4);
  }, 768, 180);
}

function buildShop(group, ar, interact, anim, refreshers) {
  group.add(patch(4.0, 3.4, '#e8d8b0'));
  const house = new THREE.Group();
  const wall = mat('#fff1dc');
  house.add(at(new THREE.Mesh(boxGeometry(4.2, 2.6, 3), wall), 0, 1.3, -1.2));
  // atap pelana
  const shape = new THREE.Shape();
  shape.moveTo(-2.5, 0); shape.lineTo(0, 1.5); shape.lineTo(2.5, 0); shape.lineTo(-2.5, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 3.6, bevelEnabled: false }), mat('#e0607e'));
  roof.position.set(0, 2.6, -3.0);
  house.add(roof);
  const chimney = new THREE.Mesh(boxGeometry(0.4, 0.9, 0.4), mat('#c9955f'));
  chimney.position.set(1.3, 3.6, -1.6);
  house.add(chimney);
  // pintu & jendela
  house.add(at(new THREE.Mesh(boxGeometry(0.9, 1.6, 0.08), mat('#a86b3d')), -1.1, 0.8, 0.32));
  house.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), mat('#ffd84d')), -0.8, 0.8, 0.38));
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe7f5', emissive: '#ffe7a8', emissiveIntensity: 0.35, roughness: 0.2 });
  house.add(at(new THREE.Mesh(boxGeometry(1.4, 0.9, 0.08), glass), 0.9, 1.4, 0.32));
  house.add(at(new THREE.Mesh(boxGeometry(1.55, 0.08, 0.14), mat('#ffffff')), 0.9, 0.92, 0.36));
  // tenda bergaris
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(boxGeometry(0.47, 0.05, 1.1), mat(i % 2 ? '#ffffff' : '#e0607e'));
    s.position.set(-1.88 + i * 0.47, 2.3, 0.75);
    s.rotation.x = 0.35;
    house.add(s);
  }
  const signTex = shopSignTexture();
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.56), signMat);
  sign.position.set(0, 3.08, 0.64);
  house.add(sign);
  refreshers.push(() => { signMat.map.dispose(); signMat.map = shopSignTexture(); signMat.needsUpdate = true; });
  put(group, shadowAll(house), 0, -0.6);

  // meja konter + barang
  const counter = new THREE.Group();
  counter.add(at(new THREE.Mesh(boxGeometry(3.2, 0.9, 0.8), mat('#c9955f')), 0, 0.45, 0));
  counter.add(at(new THREE.Mesh(boxGeometry(3.4, 0.08, 0.95), mat('#a86b3d')), 0, 0.93, 0));
  put(group, shadowAll(counter), 0, 1.9);

  const items = [
    { tab: 'about', build: () => {
      const g = new THREE.Group();
      g.add(at(new THREE.Mesh(boxGeometry(0.5, 0.12, 0.38), glowMat('#3fa7d6')), 0, 0.06, 0));
      g.add(at(new THREE.Mesh(boxGeometry(0.46, 0.09, 0.36), mat('#fffaf0')), 0.02, 0.06, 0));
      g.rotation.y = 0.3;
      return g;
    } },
    { tab: 'experience', build: () => {
      const g = new THREE.Group();
      g.add(at(new THREE.Mesh(boxGeometry(0.5, 0.36, 0.2), glowMat('#b07a4a')), 0, 0.18, 0));
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 4, 10, Math.PI), mat('#5b3a1e'));
      handle.position.y = 0.36;
      g.add(handle);
      g.add(at(new THREE.Mesh(boxGeometry(0.52, 0.04, 0.22), mat('#ffd84d')), 0, 0.2, 0));
      return g;
    } },
    { tab: 'contact', build: () => {
      const g = new THREE.Group();
      const env = new THREE.Mesh(boxGeometry(0.5, 0.34, 0.04), glowMat('#ffe3a3'));
      env.position.y = 0.2;
      env.rotation.x = -0.25;
      g.add(env);
      const heart = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), mat('#e0607e'));
      heart.position.set(0, 0.2, 0.06);
      heart.rotation.x = -0.25;
      g.add(heart);
      g.add(at(new THREE.Mesh(boxGeometry(0.08, 0.16, 0.08), mat('#b07a4a')), 0, 0.05, -0.08));
      return g;
    } },
  ];
  items.forEach((it, i) => {
    const obj = it.build();
    put(group, shadowAll(obj), -1.0 + i * 1.0, 2.05, 0.97);
    obj.userData = { type: 'profile', areaId: ar.id, tab: it.tab, hover: 0 };
    interact.push(obj);
    anim.push((tm) => {
      obj.position.y = 0.97 - drop(-1.0 + i * 1.0, 2.05) + Math.sin(tm * 2 + i) * 0.03;
      obj.traverse((o) => { if (o.material?.userData.glow) o.material.emissiveIntensity = 0.15 + (Math.sin(tm * 2.5 + i) * 0.5 + 0.5) * 0.3; });
    });
  });
  // tanaman pot & lentera
  for (const x of [-2.6, 2.6]) {
    put(group, shadowAll(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.4, 8), mat('#d97a52'))), x, 1.0, 0.2);
    put(group, shadowAll(new THREE.Mesh(blobGeometry(0.4), mat('#5fae4e'))), x, 1.0, 0.7);
  }
  // Raka berdiri di belakang konter (di atas kotak kecil supaya terlihat)
  const crate = new THREE.Mesh(boxGeometry(0.7, 0.5, 0.6), mat('#b98550'));
  put(group, shadowAll(crate), 0, 1.15, 0.25);
  return { friend: [0, 1.15], friendY: 0.5, friendRot: 0 };
}

const builders = { gameui: buildSunflower, product: buildMango, wordpress: buildPond, webdev: buildVineyard, profile: buildShop };

export const CAM_BACK = 7.8; // jarak kamera area dari pusat (unit permukaan)
export const CAM_H = 3.5;

export function buildAreas(world) {
  const list = [];
  const refreshers = [];
  for (const ar of areas) {
    const group = new THREE.Group();
    const interact = [];
    const anim = [];
    const layout = builders[ar.id](group, ar, interact, anim, refreshers);
    const critter = makeCharacter(furriendSpecFor[ar.id]);
    const [fx, fz] = layout.friend;
    put(group, critter.group, fx, fz, layout.friendY ?? 0);
    critter.group.rotation.y = layout.friendRot ?? 0;
    critter.group.userData = { type: 'friend', areaId: ar.id, hover: 0 };
    critter.state.alert = true;
    interact.push(critter.group);
    // Pusat area di jalan az, menghadap persimpangan.
    placeOnSurface(group, pointAt(ar.az, AREA_A), tangentAt(ar.az, AREA_A).negate());
    world.add(group);
    interact.forEach((o) => (o.userData.baseScale = o.scale.x));
    // kilau berkelip di sekitar objek proyek (gaya cozy)
    if (COZY) {
      for (const o of interact) {
        if (o.userData.type !== 'project' && o.userData.type !== 'profile') continue;
        const box = new THREE.Box3().setFromObject(o);
        const size = box.getSize(new THREE.Vector3());
        const tw = addSparkles(o, { count: o.userData.type === 'profile' ? 3 : 5, radius: Math.min(0.9, Math.max(size.x, size.z) * 0.45), height: Math.max(0.3, size.y * 0.55), size: o.userData.type === 'profile' ? 0.14 : 0.22 });
        anim.push(tw);
      }
    }
    list.push({
      id: ar.id, data: ar, group, critter, interact,
      update(tm, dt) {
        critter.update(tm, dt);
        anim.forEach((f) => f(tm, dt));
      },
      /** Pose kamera "orang ketiga" saat berada di area. */
      camPose(aspect = 1.6) {
        // layar portrait: mundur & naik supaya area dan furriend tetap masuk bingkai
        const extra = aspect < 1.1 ? Math.min(5, (1.1 / aspect - 1) * 4.5) : 0;
        const a = AREA_A - (CAM_BACK + extra) / R;
        const pos = pointAt(ar.az, a, CAM_H + extra * 0.45);
        const target = pointAt(ar.az, AREA_A + 0.3 / R, 0.7);
        return { pos, target, up: pos.clone().normalize() };
      },
      friendWorld() { return critter.group.getWorldPosition(new THREE.Vector3()); },
    });
  }
  return { list, refreshText: () => refreshers.forEach((f) => f()) };
}
