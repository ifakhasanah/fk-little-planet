// HUD: tombol atas, kompas, pilihan jalan, bar area, tooltip, tangan, garis kecepatan.
import gsap from 'gsap';
import * as THREE from 'three';
import { t, getLang, setLang, onLang } from '../i18n.js';
import { S } from '../data/strings.js';
import { areas, site, guide } from '../data/portfolio.js';
import { sfx } from './audio.js';
import { dialog } from './dialog.js';
import { ICONS } from './icons.js';
import { AREA_A, GATE_A, GATE_AZ } from '../world/planet.js';

const $ = (s) => document.querySelector(s);
const hud = $('#hud');
const areabar = $('#areabar');
const tooltip = $('#tooltip');
const hands = $('#hands');
const speed = $('#speed');
const banner = $('#banner');

/* ---------------- tombol atas ---------------- */
const btnLang = $('#btn-lang');
const btnSound = $('#btn-sound');
const btnList = $('#btn-list');
const btnBack = $('#btn-back');
const minimap = $('#minimap');
const menu = $('#minimap-menu');
function renderTop() {
  $('#brand-title').textContent = t(site.title);
  btnLang.textContent = getLang() === 'en' ? 'ID' : 'EN';
  btnLang.title = getLang() === 'en' ? 'Bahasa Indonesia' : 'English';
  btnSound.textContent = sfx.on ? '🔊' : '🔈';
  btnSound.title = t(S.sound);
  btnSound.setAttribute('aria-pressed', sfx.on);
  btnList.querySelector('span').textContent = t(S.list);
  btnBack.querySelector('span').textContent = t(S.back);
  minimap.setAttribute('aria-label', t(S.mapTitle));
  if (!menu.hidden) renderMenu();
}
btnLang.onclick = () => setLang(getLang() === 'en' ? 'id' : 'en');
btnSound.onclick = () => { sfx.toggle(); renderTop(); };
onLang(renderTop);
renderTop();
/* ---------------- peta mini ---------------- */
// Peta dari atas: persimpangan di tengah, gerbang di bawah, jalan ke tiap area. Mochi bergerak di atasnya.
const MM_R = 26; // radius area di peta (satuan viewBox)
const mmPos = (az, a) => {
  const r = (a / AREA_A) * MM_R;
  return [Math.sin((az * Math.PI) / 180) * r, -Math.cos((az * Math.PI) / 180) * r];
};
const svgIcon = (id, x, y, size) => ICONS[id].replace('<svg ', `<svg x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" `);
{
  const [gx, gy] = mmPos(GATE_AZ, GATE_A);
  minimap.innerHTML = `<svg viewBox="-40 -40 80 80" aria-hidden="true">
    <circle r="40" fill="#9ad672"/><circle r="40" fill="none" stroke="#86c862" stroke-width="3"/>
    <line x1="0" y1="0" x2="${gx}" y2="${gy}" stroke="#f1dcae" stroke-width="5" stroke-linecap="round"/>
    ${areas.map((a) => { const [x, y] = mmPos(a.az, AREA_A); return `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="#f1dcae" stroke-width="4" stroke-linecap="round"/>`; }).join('')}
    <circle r="5" fill="#f1dcae"/>
    ${svgIcon('gate', gx, gy + 2, 12)}
    ${areas.map((a) => { const [x, y] = mmPos(a.az, AREA_A); return `<circle cx="${x}" cy="${y}" r="8.5" fill="#fff6e2"/>${svgIcon(a.id, x, y, 13)}`; }).join('')}
    <g class="mm-cat"><circle r="8.5" fill="#fff"/>${svgIcon('mochi', 0, -0.5, 15)}</g>
  </svg>`;
}
const mmCat = minimap.querySelector('.mm-cat');
const vDir = new THREE.Vector3();
let mmLast = '';
/** Perbarui posisi Mochi di peta mini dari posisi dunianya. */
export function updateMinimap(worldPos) {
  vDir.copy(worldPos).normalize();
  const a = Math.acos(THREE.MathUtils.clamp(vDir.y, -1, 1));
  const az = (Math.atan2(vDir.x, -vDir.z) * 180) / Math.PI;
  let [x, y] = mmPos(az, a);
  const r = Math.hypot(x, y);
  if (r > 32) { x *= 32 / r; y *= 32 / r; }
  const tr = `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
  if (tr !== mmLast) { mmCat.setAttribute('transform', tr); mmLast = tr; }
}

// Menu tujuan (muncul saat peta mini diklik)
let mm = { go: () => {}, canGo: () => false, current: () => null };
export function initMinimap(handlers) { mm = { ...mm, ...handlers }; }
const places = () => [
  { id: 'crossroads', name: { en: 'Crossroads', id: 'Persimpangan' } },
  ...areas.map((a) => ({ id: a.id, name: a.place, sub: a.segment })),
];
function renderMenu() {
  const cur = mm.current();
  const can = mm.canGo();
  menu.innerHTML = `<div class="mm-title">${t(S.mapTitle)}</div>` + places().map((p) => `
    <button class="btn mm-item ${p.id === cur ? 'here' : ''}" role="menuitem" data-go="${p.id}" ${!can || p.id === cur ? 'disabled' : ''}>
      <span class="mm-ico">${ICONS[p.id]}</span>
      <span class="mm-txt"><strong>${t(p.name)}</strong>${p.id === cur ? `<small>${t({ en: 'You are here', id: 'Kamu di sini' })}</small>` : p.sub ? `<small>${t(p.sub)}</small>` : ''}</span>
    </button>`).join('');
}
export function toggleMinimapMenu(open = menu.hidden) {
  if (open) renderMenu();
  menu.hidden = !open;
  minimap.setAttribute('aria-expanded', open);
  if (open) menu.querySelector('.mm-item:not([disabled])')?.focus({ preventScroll: true });
}
minimap.onclick = (e) => { e.stopPropagation(); sfx.pop(); toggleMinimapMenu(); };
menu.addEventListener('click', (e) => {
  e.stopPropagation();
  const b = e.target.closest('[data-go]');
  if (!b || b.disabled) return;
  toggleMinimapMenu(false);
  mm.go(b.dataset.go);
});
document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('#minimap-wrap')) toggleMinimapMenu(false); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) toggleMinimapMenu(false); });

/* ---------------- tampil/sembunyi ---------------- */
export function showHud(on) { hud.classList.toggle('on', on); }

export function showBanner(text, ms = 2200) {
  banner.textContent = text;
  banner.classList.add('show');
  clearTimeout(showBanner._t);
  showBanner._t = setTimeout(() => banner.classList.remove('show'), ms);
}

/* ---------------- pilihan jalan di persimpangan (di dalam kotak dialog pemandu) ---------------- */
let pathResolve = null;
let pathHover = null;
/** Isi kotak pilihan dialog dengan tombol tempat (gaya tombol sekunder). items: [{ id, name, sub }] */
function renderPlaceButtons(box, items, onPick, onHover) {
  box.className = 'dlg-choices paths';
  box.innerHTML = items.map((p) => `
    <button class="btn path-btn" data-id="${p.id}">
      <span><strong>${t(p.name)}</strong>${p.sub ? `<small>${t(p.sub)}</small>` : ''}</span>
    </button>`).join('');
  box.querySelectorAll('.path-btn').forEach((b) => {
    b.onmouseenter = () => onHover?.(b.dataset.id);
    b.onmouseleave = () => onHover?.(null);
    b.onfocus = () => onHover?.(b.dataset.id);
    b.onclick = (e) => { e.stopPropagation(); onPick(b.dataset.id); };
  });
}
const areaItems = (skip) => areas.filter((a) => a.id !== skip).map((a) => ({ id: a.id, name: a.place, sub: a.segment }));
function renderPathChoices(box) {
  renderPlaceButtons(box, areaItems(), (id) => choosePath(id), pathHover);
}

/* Setelah info detail ditutup: pemandu bertanya mau ke mana lagi. Hasil: id area, atau null (tetap di sini). */
let nextResolve = null;
export function askWhereNext(speaker, currentId) {
  nextResolve?.(null);
  const p = new Promise((r) => (nextResolve = r));
  const pick = (id) => {
    const r = nextResolve;
    nextResolve = null;
    dialog.close();
    sfx.pop();
    r?.(id === 'stay' ? null : id);
  };
  const items = () => [...areaItems(currentId), { id: 'stay', name: S.stayHere }];
  dialog.say(speaker, t(S.whereNext), {
    persist: true,
    renderChoices: (box) => { if (nextResolve) renderPlaceButtons(box, items(), pick); },
  });
  return p;
}
/** Batalkan pertanyaan "mau ke mana lagi" (mis. pengunjung pindah tempat lewat cara lain). */
export function cancelWhereNext() {
  if (!nextResolve) return;
  const r = nextResolve;
  nextResolve = null;
  r(null);
}

/** speaker: { name, species, color, img } pemandu yang bertanya. */
export function askPath(onHover, speaker) {
  pathHover = onHover;
  const p = new Promise((r) => (pathResolve = r));
  dialog.say(speaker, t(S.crossroads), {
    persist: true,
    renderChoices: (box) => { if (pathResolve) renderPathChoices(box); },
  });
  return p;
}
onLang(() => { if (pathResolve && dialog.choicesEl.childElementCount) renderPathChoices(dialog.choicesEl); });
export function choosePath(id) {
  if (!pathResolve) return;
  const r = pathResolve;
  pathResolve = null;
  pathHover?.(null);
  dialog.close();
  sfx.pop();
  r(id);
}
export const choosingPath = () => !!pathResolve;
window.addEventListener('keydown', (e) => {
  if (!pathResolve) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= areas.length) choosePath(areas[n - 1].id);
});

/* ---------------- bar area ---------------- */
export function showAreabar(handlers) {
  areabar.innerHTML = `<span class="areabar-hint">${t(S.hintClick)}</span>`;
  areabar.hidden = false;
  btnBack.hidden = false;
  btnBack.onclick = handlers.back;
  document.body.classList.add('in-area');
}
export function hideAreabar() { areabar.hidden = true; btnBack.hidden = true; document.body.classList.remove('in-area'); }

/* ---------------- tooltip ---------------- */
export function setTooltip(text, x, y) {
  if (!text) { tooltip.hidden = true; return; }
  tooltip.hidden = false;
  tooltip.textContent = text;
  tooltip.style.transform = `translate(${x + 14}px, ${y + 14}px)`;
}

/* ---------------- tangan ditarik ---------------- */
const paw = hands.querySelector('.paw');
const mine = hands.querySelector('.mine');
let tug = null;
export function grabHand(reduce) {
  hands.hidden = false;
  gsap.killTweensOf([paw, mine]);
  const d = reduce ? 0.01 : 1;
  const tl = gsap.timeline();
  tl.set(paw, { xPercent: 70, yPercent: -80, rotation: 20, opacity: 1 })
    .set(mine, { yPercent: 100, opacity: 1 })
    .to(paw, { xPercent: 0, yPercent: 0, rotation: 0, duration: 0.45 * d, ease: 'back.out(1.6)' }, 0)
    .to(mine, { yPercent: 0, duration: 0.45 * d, ease: 'power2.out' }, 0.1 * d)
    .to([paw, mine], { scale: 0.94, duration: 0.08 * d, yoyo: true, repeat: 1 }) // genggam!
    .to([paw, mine], { yPercent: -12, duration: 0.18 * d, ease: 'power2.in' }); // ditarik
  tl.call(() => {
    if (reduce) return;
    tug = gsap.to([paw, mine], { yPercent: -4, rotation: 2, duration: 0.14, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  });
  return tl;
}
export function releaseHand(reduce) {
  tug?.kill();
  tug = null;
  const d = reduce ? 0.01 : 1;
  return gsap.timeline({ onComplete: () => (hands.hidden = true) })
    .to(paw, { xPercent: 80, yPercent: -60, rotation: 25, duration: 0.4 * d, ease: 'power2.in' }, 0)
    .to(mine, { yPercent: 110, duration: 0.4 * d, ease: 'power2.in' }, 0.05 * d);
}

export function speedLines(on) { speed.classList.toggle('on', on); }

export function fadeIntro(on) {
  const intro = $('#intro');
  if (on) { intro.hidden = false; requestAnimationFrame(() => intro.classList.add('show')); }
  else { intro.classList.remove('show'); setTimeout(() => (intro.hidden = true), 600); }
}

