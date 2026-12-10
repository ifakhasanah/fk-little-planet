// Bootstrap + alur: loading → intro (orbit) → mendarat di gerbang → jalan (HUD)
// → persimpangan → ditarik lari ke area → furriend → kembali / pindah area.
import * as THREE from 'three';
import gsap from 'gsap';
import { R, X, EYE, pointAt, tangentAt, offsetPoint, placeOnSurface, baseTangent } from './world/sphere.js';
import { buildPlanet, AREA_A, GATE_A, GATE_AZ } from './world/planet.js';
import { buildAreas, CAM_BACK } from './world/areas.js';
import { makeCharacter, setBillboardCamera, spriteChars, furriendSpecFor } from './world/characters.js';
import { areas, areaById, guide as guideData, site } from './data/portfolio.js';
import { S } from './data/strings.js';
import { t, onLang } from './i18n.js';
import { dialog } from './ui/dialog.js';
import { panels } from './ui/panels.js';
import { sfx } from './ui/audio.js';
import * as hud from './ui/hud.js';
import { loadIcons } from './ui/icons.js';
import { COZY, setFog, skyTexture, grassUniforms } from './style-mode.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)').matches;
const $ = (s) => document.querySelector(s);

/* ---------------- renderer ---------------- */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(small ? 68 : 58, innerWidth / innerHeight, 0.1, 400);
const BASE_FOV = camera.fov;

/* ---------------- gaya cozy: tone mapping, cahaya lingkungan, AO, bloom ---------------- */
let composer = null;
let aoPass = null;
let bloomPass = null;
if (COZY) {
  document.body.classList.add('cozy');
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  scene.background = skyTexture();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  if (!small) {
    const ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
    // Sprite (gelembung "!", kilau) jangan ikut dihitung AO, supaya tidak muncul kotak abu-abu.
    const aoRender = ao.render.bind(ao);
    ao.render = (...args) => {
      const hidden = [];
      scene.traverseVisible((o) => { if (o.isSprite || o.userData.noAO) hidden.push(o); });
      hidden.forEach((o) => (o.visible = false));
      aoRender(...args);
      hidden.forEach((o) => (o.visible = true));
    };
    ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 12 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    ao.blendIntensity = 0.75;
    composer.addPass(ao);
    aoPass = ao;
  }
  bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.55, 0.88);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  composer?.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

/* ---------------- rig kamera ---------------- */
const rig = { pos: new THREE.Vector3(0, 20, 60), target: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), bobAmp: 0, bobFreq: 9, phase: 0 };
let lastStep = 0;
function applyCamera(dt) {
  rig.phase += dt * rig.bobFreq;
  const b = reduce ? 0 : rig.bobAmp;
  const n = rig.pos.clone().normalize();
  camera.position.copy(rig.pos).addScaledVector(n, Math.abs(Math.sin(rig.phase)) * b);
  camera.up.copy(rig.up);
  camera.lookAt(rig.target);
  if (b > 0.01) {
    const s = Math.floor(rig.phase / Math.PI);
    if (s !== lastStep) { lastStep = s; sfx.step(); }
  }
}

/* ---------------- dunia ---------------- */
let planet, areaSet, guide;
const areaMap = {};
let state = 'loading';
let currentArea = null; // id area tempat kamera berada (null = persimpangan / gerbang)

const GATE_CAM = 6.2; // jarak kamera di belakang gerbang
const STOP = 3.8; // jarak kamera dari persimpangan saat berhenti di depan papan
const signTarget = pointAt(0, 0, 1.75);
const guideSpeaker = { name: guideData.name, species: guideData.species, color: guideData.color, img: spriteChars.mochi?.src };

function placeChar(obj, pos, front) { placeOnSurface(obj, pos, front); }

/** Kotak dialog di samping Mochi, bukan menutupinya:
 *  - persimpangan: Mochi di kiri layar → kotak di kanannya;
 *  - area (saat Mochi yang bicara): Mochi di kanan layar → kotak di kirinya (tetap di kanan peta mini).
 *  Bila ruangnya kurang (layar sempit), kotak kembali ke tengah. */
const _gv = new THREE.Vector3(), _camRight = new THREE.Vector3();
const dlgEl = document.getElementById('dialog');
const dlgName = dlgEl.querySelector('.dlg-name');
const MINIMAP_RIGHT = 28 + 144 + 16; // --gutter + lebar peta mini + jarak
let besideKey = '';
function guideScreenX(side) {
  _camRight.setFromMatrixColumn(camera.matrixWorld, 0);
  _gv.copy(guide.group.position).addScaledVector(_camRight, side * 0.5).project(camera);
  return Math.round((_gv.x + 1) / 2 * innerWidth);
}
function placeDialogBeside() {
  let mode = '', x = 0;
  if (state === 'crossroads') {
    x = Math.max(12, guideScreenX(1) + 12);
    if (innerWidth - x - 20 >= 560) mode = 'right';
  } else if (state === 'area' && !dlgEl.hidden && dlgName.textContent === guideData.name) {
    const edge = guideScreenX(-1) - 12; // tepi kiri Mochi
    if (edge - MINIMAP_RIGHT >= 560 && edge < innerWidth - 40) { mode = 'left'; x = innerWidth - edge; }
  }
  const key = mode + x;
  if (key === besideKey) return;
  besideKey = key;
  document.body.classList.toggle('dlg-beside', mode === 'right');
  document.body.classList.toggle('dlg-beside-left', mode === 'left');
  if (mode === 'right') document.body.style.setProperty('--guide-right', x + 'px');
  if (mode === 'left') document.body.style.setProperty('--guide-left', x + 'px');
}

/** Putar karakter perlahan supaya menghadap pengunjung (kamera), tetap tegak di permukaan. */
const _face = new THREE.Object3D();
function faceVisitor(obj, dt) {
  const front = camera.position.clone().sub(obj.position);
  placeOnSurface(_face, obj.position, front);
  obj.quaternion.slerp(_face.quaternion, 1 - Math.exp(-dt * 6));
}

/** Di area: pemandu menghadap 3/4 ke kamera, sedikit menoleh ke area (bukan membelakangi). */
function guideAreaFront(az, gp, camPos) {
  const up = gp.clone().normalize();
  const f = camPos.clone().sub(gp).normalize().add(tangentAt(az, AREA_A).multiplyScalar(0.3));
  return f.sub(up.multiplyScalar(f.dot(up))).normalize();
}

/* ---------------- rute (kurva di permukaan) ---------------- */
const AREA_END = AREA_A * R - CAM_BACK; // jarak titik akhir lari dari persimpangan

function legPoints(az, toward) {
  // titik-titik di sepanjang jalan az, dari jauh ke dekat (toward=true) atau sebaliknya
  if (az === 'stop') return [pointAt(GATE_AZ, STOP / R)];
  const pts = [];
  for (let d = AREA_END; d >= 3; d -= 2) pts.push(pointAt(az, d / R));
  if (pts[pts.length - 1].distanceTo(pointAt(az, 3 / R)) > 0.5) pts.push(pointAt(az, 3 / R));
  return toward ? pts : pts.reverse();
}

function makeRoute(from, to) {
  const fromAz = from === 'stop' ? GATE_AZ : areaById[from].az;
  const toAz = to === 'stop' ? GATE_AZ : areaById[to].az;
  const inBack = baseTangent(fromAz);
  const out = baseTangent(toAz);
  let side = inBack.clone().add(out);
  if (side.length() < 0.35) side = new THREE.Vector3().crossVectors(out, X).negate(); // lurus: lewat sisi kanan
  side.normalize().multiplyScalar(1.9);
  const corner = X.clone().multiplyScalar(R).add(side).normalize().multiplyScalar(R);
  const pts = [...legPoints(from === 'stop' ? 'stop' : fromAz, true), corner, ...legPoints(to === 'stop' ? 'stop' : toAz, false)];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const length = curve.getLength();
  const tmp = new THREE.Vector3();
  const endAz = toAz;
  const endA = to === 'stop' ? STOP / R : AREA_END / R;
  const startAz = fromAz;
  const startA = from === 'stop' ? STOP / R : AREA_END / R;
  return {
    length,
    point(s, h = 0, out = new THREE.Vector3()) {
      if (s > length) return pointAt(endAz, endA + (s - length) / R, h, out);
      if (s < 0) return pointAt(startAz, startA - s / R, h, out);
      curve.getPointAt(s / length, tmp);
      return out.copy(tmp).normalize().multiplyScalar(R + h);
    },
    /** titik di samping kanan rute (relatif arah gerak). */
    side(s, offset, h = 0) {
      const p = this.point(s, 0);
      const q = this.point(s + 0.3, 0);
      const n = p.clone().normalize();
      const fwd = q.sub(p).normalize();
      const right = new THREE.Vector3().crossVectors(fwd, n).normalize();
      return { pos: p.addScaledVector(right, offset).normalize().multiplyScalar(R + h), fwd };
    },
  };
}

/* ---------------- utilitas tween ---------------- */
const tween = ({ target, ...vars }) => new Promise((resolve) => gsap.to(target, { ...vars, onComplete: resolve }));
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const skipBtn = $('#btn-skip');
let skippable = null;
function setSkip(tl) {
  skippable = tl;
  skipBtn.hidden = !tl;
  skipBtn.textContent = `${t(S.skip)} ›`;
}
skipBtn.onclick = () => skippable?.progress(1);

function slerpDir(a, b, p) {
  const q = new THREE.Quaternion().setFromUnitVectors(a, b);
  return a.clone().applyQuaternion(new THREE.Quaternion().slerp(q, p));
}

/* ---------------- loading ---------------- */
async function boot() {
  const bar = $('#loader .bar i');
  $('#loader-text').textContent = t(S.loading);
  bar.style.width = '15%';
  await Promise.race([Promise.all([document.fonts.load('40px Lemon'), document.fonts.load('700 40px Mali'), document.fonts.load('40px Mali'), loadIcons()]), wait(2.5)]);
  bar.style.width = '40%';
  await wait(0.05);
  planet = buildPlanet(scene);
  bar.style.width = '65%';
  await wait(0.05);
  areaSet = buildAreas(planet.world);
  areaSet.list.forEach((a) => (areaMap[a.id] = a));
  guide = makeCharacter('mochi');
  setBillboardCamera(camera);
  planet.world.add(guide.group);
  placeChar(guide.group, pointAt(GATE_AZ, GATE_A + 2.2 / R), tangentAt(GATE_AZ, GATE_A));
  bar.style.width = '85%';
  if (small) planet.lights.sun.shadow.mapSize.set(1024, 1024);
  renderer.compile(scene, camera);
  ready = true;
  bar.style.width = '100%';
  await wait(0.25);
  $('#loader').classList.add('done');
  setTimeout(() => $('#loader').remove(), 700);
  renderIntroText();
  startIntro();
  if (location.hash === '#list') openList();
}

/* ---------------- intro (orbit) ---------------- */
// Planet berputar pelan sendiri; pengunjung bisa menyeret untuk memutarnya (dengan inersia).
let orbitAng = 0.6;
const ORBIT_DIST = Math.hypot(56, 45);
let orbitEl = Math.atan2(45, 56);           // sudut elevasi kamera
const orbit = { drag: null, vAng: 0, vEl: 0, idle: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'intro') return;
  orbit.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  orbit.vAng = orbit.vEl = 0;
  canvas.setPointerCapture?.(e.pointerId);
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', (e) => {
  const d = orbit.drag;
  if (!d || e.pointerId !== d.id || state !== 'intro') return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  d.x = e.clientX; d.y = e.clientY;
  orbit.vAng = -dx * 0.006;
  orbit.vEl = dy * 0.004;
  orbitAng += orbit.vAng;
  orbitEl = Math.min(1.35, Math.max(0.12, orbitEl + orbit.vEl));
});
const endOrbitDrag = (e) => {
  if (!orbit.drag || e.pointerId !== orbit.drag.id) return;
  orbit.drag = null; orbit.idle = 0;
  canvas.style.cursor = state === 'intro' ? 'grab' : '';
};
canvas.addEventListener('pointerup', endOrbitDrag);
canvas.addEventListener('pointercancel', endOrbitDrag);
function renderIntroText() {
  $('#intro-title').textContent = t(site.title);
  $('#intro-tag').textContent = t(site.tagline);
  $('#btn-enter').textContent = t(S.enter);
  $('#btn-intro-list').textContent = t(S.list);
}
function startIntro() {
  state = 'intro';
  canvas.style.cursor = 'grab';
  hud.fadeIntro(true);
}
$('#btn-enter-wrap').onclick = () => { sfx.unlock(); land(); };
$('#btn-intro-list').onclick = () => openList();

async function land() {
  if (state !== 'intro') return;
  state = 'landing';
  orbit.drag = null;
  canvas.style.cursor = '';
  hud.fadeIntro(false);
  const startPos = rig.pos.clone();
  const startTarget = rig.target.clone();
  const endPos = pointAt(GATE_AZ, GATE_A + GATE_CAM / R, EYE);
  const endTarget = pointAt(GATE_AZ, GATE_A + 1.0 / R, 0.85);
  const a = startPos.clone().normalize();
  const b = endPos.clone().normalize();
  const rs = startPos.length();
  const re = endPos.length();
  const p = { v: 0 };
  const tl = gsap.to(p, {
    v: 1, duration: reduce ? 0.3 : 3.6, ease: 'power2.inOut',
    onUpdate() {
      const k = p.v;
      rig.pos.copy(slerpDir(a, b, k)).multiplyScalar(THREE.MathUtils.lerp(rs, re, gsap.parseEase('power3.in')(k)));
      rig.target.lerpVectors(startTarget, endTarget, gsap.parseEase('power2.in')(k));
      rig.up.copy(slerpDir(new THREE.Vector3(0, 1, 0), b, gsap.parseEase('power2.in')(k)));
    },
  });
  setSkip(tl);
  await tl;
  setSkip(null);
  hud.showHud(true);
  setFog(scene, true);
  atGate();
}

async function atGate() {
  state = 'gate';
  guide.state.wave = true;
  guide.state.talk = true;
  const choice = await dialog.say(guideSpeaker, t(S.guideHello), {
    choices: [{ label: S.yesTour, value: 'tour' }, { label: S.justList, value: 'list' }],
  });
  guide.state.wave = false;
  guide.state.talk = false;
  if (choice === 'list') {
    openList(() => atGate());
    return;
  }
  walkToCrossroads();
}

/* ---------------- jalan ke persimpangan ---------------- */
async function walkToCrossroads() {
  state = 'walking';
  hud.showBanner(`${guideData.name}: ${t(S.followMe)}`);
  const a0 = GATE_A + GATE_CAM / R;
  const a1 = STOP / R;
  const dist = (a0 - a1) * R;
  const p = { a: a0 };
  const startTarget = rig.target.clone();
  guide.state.walk = 1;
  rig.bobAmp = 0.05;
  rig.bobFreq = 9;
  const tl = gsap.timeline();
  tl.to(p, {
    a: a1, duration: reduce ? 0.5 : dist / 2.6, ease: 'sine.inOut',
    onUpdate() {
      const k = tl.progress();
      rig.pos.copy(pointAt(GATE_AZ, p.a, EYE));
      rig.up.copy(rig.pos).normalize();
      const ahead = pointAt(GATE_AZ, p.a - 4 / R, EYE * 0.85);
      // di akhir, perlahan menatap papan penunjuk
      const end = Math.max(0, (k - 0.75) / 0.25);
      rig.target.copy(k < 0.08 ? startTarget.clone().lerp(ahead, k / 0.08) : ahead).lerp(signTarget, end);
      const ga = Math.max(p.a - 3.8 / R, 0.4 / R);
      placeChar(guide.group, offsetPoint(GATE_AZ, ga, 0, 0.5 + end * 0.9), tangentAt(GATE_AZ, ga).negate());
    },
  });
  setSkip(tl);
  await tl;
  setSkip(null);
  rig.bobAmp = 0;
  guide.state.walk = 0;
  // pemandu berdiri di samping papan dan menghadap pengunjung
  placeChar(guide.group, offsetPoint(GATE_AZ, 0.4 / R, 0, 1.4), tangentAt(GATE_AZ, 0.4 / R));
  rig.target.copy(signTarget);
  atCrossroads();
}

/* ---------------- persimpangan ---------------- */
let hoveredSign = null;
async function atCrossroads() {
  state = 'crossroads';
  currentArea = null;
  guide.state.wave = true;
  setTimeout(() => (guide.state.wave = false), 1600);
  const id = await hud.askPath((hid) => highlightSign(hid), guideSpeaker);
  highlightSign(null);
  dash('stop', id);
}

function highlightSign(id) {
  hoveredSign = id;
}

/* ---------------- lari ditarik tangan ---------------- */
async function dash(from, to) {
  state = 'dashing';
  hud.hideAreabar();
  hud.cancelWhereNext();
  dialog.close();
  panels.close(true);
  if (from !== 'stop') areaMap[from].critter.state.alert = true;
  const route = makeRoute(from, to);
  hud.showBanner(`${guideData.name}: ${t(S.letsGo)}`, 1500);
  // pemandu muncul di depan-kanan, siap menarik
  const g0 = route.side(2.4, 0.8);
  placeChar(guide.group, g0.pos, g0.fwd);
  guide.state.walk = 0;

  // bila dari area: turun dulu ke sudut pandang orang pertama
  if (from !== 'stop') {
    const p0 = rig.pos.clone();
    const t0 = rig.target.clone();
    const p1 = route.point(0, EYE);
    const t1 = route.point(3.5, EYE * 0.85);
    const k = { v: 0 };
    await tween({ target: k, v: 1, duration: reduce ? 0.2 : 0.8, ease: 'power2.inOut', onUpdate() {
      rig.pos.lerpVectors(p0, p1, k.v);
      rig.target.lerpVectors(t0, t1, k.v);
      rig.up.copy(rig.pos).normalize();
    } });
  }

  await hud.grabHand(reduce);
  sfx.whoosh();
  hud.speedLines(!reduce);
  guide.state.walk = 1;
  rig.bobAmp = 0.09;
  rig.bobFreq = 16;
  const startTarget = rig.target.clone();
  const s = { v: 0 };
  const dur = reduce ? 0.6 : 1.0 + route.length / 8.5;
  gsap.to(camera, { fov: BASE_FOV + 16, duration: dur * 0.35, ease: 'power2.out', onUpdate: () => camera.updateProjectionMatrix() });
  gsap.to(camera, { fov: BASE_FOV, duration: dur * 0.4, delay: dur * 0.6, ease: 'power2.inOut', onUpdate: () => camera.updateProjectionMatrix() });
  await tween({ target: s, v: route.length, duration: dur, ease: 'power2.inOut', onUpdate() {
    rig.pos.copy(route.point(s.v, EYE));
    rig.up.copy(rig.pos).normalize();
    const ahead = route.point(s.v + 3.5, EYE * 0.85);
    const blend = Math.min(1, s.v / 1.2);
    rig.target.copy(startTarget).lerp(ahead, blend);
    const g = route.side(s.v + 2.4, 0.8);
    placeChar(guide.group, g.pos, g.fwd);
  } });
  hud.speedLines(false);
  rig.bobAmp = 0;
  guide.state.walk = 0;
  await hud.releaseHand(reduce);
  if (to === 'stop') return arriveCrossroads(route);
  arriveArea(to);
}

async function arriveCrossroads() {
  // kamera menghadap ke gerbang; putar balik ke papan penunjuk
  const up = rig.pos.clone().normalize();
  const f0 = rig.target.clone().sub(rig.pos);
  f0.addScaledVector(up, -f0.dot(up)).normalize();
  const f1 = signTarget.clone().sub(rig.pos);
  f1.addScaledVector(up, -f1.dot(up)).normalize();
  let ang = Math.atan2(new THREE.Vector3().crossVectors(f0, f1).dot(up), f0.dot(f1));
  if (Math.abs(Math.abs(ang) - Math.PI) < 0.05) ang = Math.PI;
  const k = { v: 0 };
  const startT = rig.target.clone();
  const h0 = startT.clone().sub(rig.pos).dot(up);
  const h1 = signTarget.clone().sub(rig.pos).dot(up);
  // pemandu lari ke sampingnya papan
  placeChar(guide.group, offsetPoint(GATE_AZ, 0.4 / R, 0, 1.4), tangentAt(GATE_AZ, 0.4 / R));
  await tween({ target: k, v: 1, duration: reduce ? 0.2 : 0.9, ease: 'power2.inOut', onUpdate() {
    const dir = f0.clone().applyAxisAngle(up, ang * k.v);
    const d = THREE.MathUtils.lerp(startT.distanceTo(rig.pos), signTarget.distanceTo(rig.pos), k.v);
    rig.target.copy(rig.pos).addScaledVector(dir, d).addScaledVector(up, THREE.MathUtils.lerp(h0, h1, k.v));
  } });
  rig.target.copy(signTarget);
  atCrossroads();
}

/* ---------------- area ---------------- */
async function arriveArea(id) {
  const area = areaMap[id];
  currentArea = id;
  state = 'area-enter';
  // naik ke sudut pandang orang ketiga
  const pose = area.camPose(camera.aspect);
  const p0 = rig.pos.clone();
  const t0 = rig.target.clone();
  const k = { v: 0 };
  // pemandu berdiri di sisi kanan, menghadap area
  const gp = offsetPoint(area.data.az, AREA_A - (CAM_BACK - 3.4) / R, 0, 2.7);
  placeChar(guide.group, gp, guideAreaFront(area.data.az, gp, pose.pos));
  await tween({ target: k, v: 1, duration: reduce ? 0.2 : 1.1, ease: 'power2.inOut', onUpdate() {
    rig.pos.lerpVectors(p0, pose.pos, k.v);
    rig.target.lerpVectors(t0, pose.target, k.v);
    rig.up.copy(rig.pos).normalize();
  } });
  state = 'area';
  hud.showAreabar({ back: goBack });
  friendTalk(id, true);
}

async function friendTalk(id, first) {
  const area = areaMap[id];
  const ar = area.data;
  const fr = ar.furriend;
  area.critter.state.alert = false;
  area.critter.state.wave = true;
  area.critter.state.talk = true;
  const speaker = { name: fr.name, species: fr.species, color: ar.color, img: spriteChars[furriendSpecFor[ar.id]]?.src };
  const lines = t(fr.lines);
  const say = first ? lines : [lines[lines.length - 1]];
  const choices = ar.id === 'profile'
    ? [{ label: S.about, value: 'about' }, { label: S.experience, value: 'experience' }, { label: S.contact, value: 'contact' }, { label: S.bye, value: null }]
    : [{ label: S.showAll, value: 'all' }, { label: S.bye, value: null }];
  const v = await dialog.say(speaker, say, { choices });
  area.critter.state.wave = false;
  area.critter.state.talk = false;
  if (currentArea !== id || state !== 'area') return;
  if (!v) return;
  if (ar.id === 'profile') panels.openProfile(v, afterDetail);
  else panels.openProjects(ar.id, undefined, afterDetail);
}

/** Info detail ditutup: Mochi mengajak ngobrol, "mau berkeliling ke mana lagi?" */
async function afterDetail() {
  if (state !== 'area') return;
  const here = currentArea;
  await wait(0.25);
  if (state !== 'area' || currentArea !== here || panels.isOpen || dialog.open) return;
  guide.state.wave = true;
  setTimeout(() => (guide.state.wave = false), 1400);
  const id = await hud.askWhereNext(guideSpeaker, here);
  if (!id || state !== 'area' || currentArea !== here) return;
  dash(here, id);
}

function goBack() {
  if (state !== 'area') return;
  dash(currentArea, 'stop');
}

// Peta mini: pilih tujuan dari menu
hud.initMinimap({
  go: (id) => goTo(id),
  canGo: () => state === 'area' || state === 'crossroads',
  current: () => (state === 'crossroads' ? 'crossroads' : state === 'area' ? currentArea : null),
});

function goTo(id) {
  if (state === 'crossroads') {
    if (id === 'crossroads') return;
    hud.choosePath(id);
    return;
  }
  if (state !== 'area' || id === currentArea) return;
  dash(currentArea, id === 'crossroads' ? 'stop' : id);
}

/* ---------------- tampilan daftar ---------------- */
function openList(onClose) {
  hud.fadeIntro(false);
  panels.openList(() => {
    history.replaceState(null, '', location.pathname);
    if (onClose) onClose();
    else if (state === 'intro') hud.fadeIntro(true);
  });
  history.replaceState(null, '', '#list');
}
$('#btn-list').onclick = () => openList();

/* ---------------- interaksi pointer ---------------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let hovered = null;

function pickables() {
  if (state === 'crossroads') return planet.signBoards;
  if (state === 'area' && currentArea) return areaMap[currentArea].interact;
  return [];
}

function rootOf(obj) {
  let o = obj;
  while (o && !o.userData?.type) o = o.parent;
  return o;
}

function labelFor(o) {
  const u = o.userData;
  if (u.type === 'sign') return `${u.index + 1}. ${t(areaById[u.areaId].place)} · ${t(areaById[u.areaId].segment)}`;
  if (u.type === 'friend') return `${areaById[u.areaId].furriend.name} · ${t(S.talk)}`;
  if (u.type === 'project') return areaById[u.areaId].projects.find((p) => p.id === u.projectId)?.title;
  if (u.type === 'profile') return t(S[u.tab]);
  return '';
}

function pick(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(pickables(), true);
  for (const h of hits) {
    const r = rootOf(h.object);
    if (r) return r;
  }
  return null;
}

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  if (state === 'intro') { canvas.style.cursor = orbit.drag ? 'grabbing' : 'grab'; return; }
  const o = pick(e.clientX, e.clientY);
  hovered = o;
  canvas.style.cursor = o ? 'pointer' : '';
  hud.setTooltip(o ? labelFor(o) : null, e.clientX, e.clientY);
  if (state === 'crossroads') highlightSign(o?.userData.areaId ?? null);
});
canvas.addEventListener('pointerleave', () => { hovered = null; hud.setTooltip(null); });

let downAt = null;
canvas.addEventListener('pointerdown', (e) => (downAt = [e.clientX, e.clientY]));
canvas.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
  downAt = null;
  if (state === 'intro') return; // di intro, seret = putar planet; mendarat lewat tombol
  const o = pick(e.clientX, e.clientY);
  if (!o) return;
  const u = o.userData;
  hud.setTooltip(null);
  if (u.type === 'sign' && state === 'crossroads') return hud.choosePath(u.areaId);
  if (state !== 'area') return;
  sfx.pop();
  if (u.type === 'friend') { panels.close(true); hud.cancelWhereNext(); dialog.close(); friendTalk(u.areaId, false); return; }
  hud.cancelWhereNext();
  dialog.close();
  areaMap[currentArea].critter.state.wave = false;
  areaMap[currentArea].critter.state.talk = false;
  if (u.type === 'project') panels.openProjects(u.areaId, u.projectId, afterDetail);
  if (u.type === 'profile') panels.openProfile(u.tab, afterDetail);
});

addEventListener('keydown', (e) => {
  if (panels.listOpen || e.target.closest?.('input, textarea')) return;
  if (state === 'intro' && (e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) land();
  if (state === 'area' && !panels.isOpen) {
    if (e.key === 'b' || e.key === 'B' || e.key === 'Backspace') goBack();
    if (e.key === 'm' || e.key === 'M') hud.toggleMinimapMenu();
  }
});

/* ---------------- bahasa ---------------- */
onLang(() => {
  planet?.refreshText();
  areaSet?.refreshText();
  panels.rerender();
  renderIntroText();
  if (state === 'area') hud.showAreabar({ back: goBack });
  if (skippable) skipBtn.textContent = `${t(S.skip)} ›`;
});

/* ---------------- loop ---------------- */
/* Kualitas adaptif (cozy): bila FPS rendah, matikan AO, lalu bloom, lalu turunkan resolusi. */
const quality = { frames: 0, time: 0, step: 0, settle: 1.5 };
function adaptQuality(dt) {
  if (quality.step > 3 || state === 'intro' || state === 'loading') return;
  if (quality.settle > 0) { quality.settle -= dt; return; }
  quality.frames++;
  quality.time += dt;
  if (quality.time < 2) return;
  const fps = quality.frames / quality.time;
  quality.frames = 0;
  quality.time = 0;
  quality.settle = 1;
  if (fps >= 45) { quality.step = 99; return; } // cukup lancar, berhenti memeriksa
  quality.step++;
  if (aoPass?.enabled) aoPass.enabled = false;
  else if (bloomPass.enabled) bloomPass.enabled = false;
  else { renderer.setPixelRatio(Math.max(0.75, renderer.getPixelRatio() * 0.8)); composer.setPixelRatio(renderer.getPixelRatio()); }
  if (import.meta.env.DEV) console.info('[fk] quality step', quality.step, 'fps', fps.toFixed(1));
}

const timer = new THREE.Timer();
let ready = false;
function frame(now) {
  requestAnimationFrame(frame);
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.05);
  const tm = timer.getElapsed();
  if (ready) {
    if (state === 'intro' || state === 'loading') {
      if (!orbit.drag) {
        // inersia setelah dilepas, lalu kembali berputar pelan sendiri
        const k = Math.exp(-dt * 4);
        orbit.vAng *= k; orbit.vEl *= k;
        orbitAng += orbit.vAng;
        orbitEl = Math.min(1.35, Math.max(0.12, orbitEl + orbit.vEl));
        orbit.idle += dt;
        const auto = reduce ? 0 : 0.07 * Math.min(1, Math.max(0, orbit.idle - 0.6));
        orbitAng += dt * auto;
      }
      const hz = Math.cos(orbitEl) * ORBIT_DIST;
      rig.pos.set(Math.sin(orbitAng) * hz, -7 + Math.sin(orbitEl) * ORBIT_DIST, Math.cos(orbitAng) * hz);
      rig.target.set(0, -7, 0);
      rig.up.set(0, 1, 0);
    }
    planet.clouds.rotation.y += dt * 0.012;
    if (state === 'crossroads') faceVisitor(guide.group, dt);
    placeDialogBeside();
    guide.update(tm, dt);
    for (const a of areaSet.list) a.update(tm, dt);
    // efek hover: sedikit membesar
    const targets = pickables();
    for (const o of targets) {
      const isHover = rootOf(o) === hovered || (o.userData.type === 'sign' && o.userData.areaId === hoveredSign);
      if (o.userData.type === 'sign') {
        const dir = Math.sign(o.userData.baseX) || 0;
        o.position.x = THREE.MathUtils.lerp(o.position.x, o.userData.baseX + (isHover ? dir * 0.1 : 0), 0.2);
        o.scale.setScalar(THREE.MathUtils.lerp(o.scale.x, isHover ? 1.08 : 1, 0.2));
      } else {
        const base = o.userData.baseScale ?? 1;
        o.scale.setScalar(THREE.MathUtils.lerp(o.scale.x, base * (isHover ? 1.07 : 1), 0.2));
      }
    }
    applyCamera(dt);
    if (state !== 'intro') hud.updateMinimap(guide.group.position);
    grassUniforms.uTime.value = tm;
    if (composer) adaptQuality(dt);
    if (composer) composer.render(dt);
    else renderer.render(scene, camera);
  }
}
requestAnimationFrame(frame);
boot();

if (import.meta.env.DEV) {
  window.__fk = {
    get state() { return state; }, rig, camera, areaMap, dash, goTo, composer, renderer, scene,
    jump(id) {
      hud.fadeIntro(false); hud.showHud(true); dialog.close();
      const pose = areaMap[id].camPose(camera.aspect);
      rig.pos.copy(pose.pos); rig.target.copy(pose.target); rig.up.copy(pose.up);
      state = 'area'; currentArea = id;
      const gp = offsetPoint(areaById[id].az, AREA_A - (CAM_BACK - 3.4) / R, 0, 2.7);
      placeChar(guide.group, gp, guideAreaFront(areaById[id].az, gp, pose.pos));
      hud.showAreabar({ back: goBack });
    },
  };
}
