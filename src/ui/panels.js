// Panel proyek (carousel), panel profil (toko), peta, dan tampilan daftar.
import { t, getLang } from '../i18n.js';
import { S } from '../data/strings.js';
import { areas, profile, site, guide } from '../data/portfolio.js';
import { sfx } from './audio.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const panel = document.getElementById('panel');
const listEl = document.getElementById('list');

let current = null; // { kind: 'projects'|'profile', areaId, index, tab }
let onCloseCb = null;

function linkButtons(p) {
  const links = p.draft ? [] : p.links;
  if (!links.length) {
    const msg = p.draft ? S.comingSoon : S.demoSoon;
    return `<span class="chip chip-soon">${esc(t(msg))}</span>`;
  }
  return links.map((l, i) => `<a class="btn ${i === 0 ? 'btn-primary' : ''}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(t(l.label))} ↗</a>`).join('');
}

function projectCard(p, ar) {
  return `
  <article class="card" style="--accent:${ar.color}">
    <div class="card-thumb"><img src="${esc(p.thumb)}" alt="${esc(p.title)}" loading="lazy" onerror="this.parentNode.classList.add('noimg')"></div>
    <div class="card-body">
      <h3>${esc(p.title)}</h3>
      <dl class="meta">
        <div><dt>${esc(t(S.client))}</dt><dd>${esc(t(p.client))}</dd></div>
        <div><dt>${esc(t(S.role))}</dt><dd>${esc(p.role)}</dd></div>
        <div><dt>🗓</dt><dd>${p.year}</dd></div>
      </dl>
      <p>${esc(t(p.summary))}</p>
      <div class="tags">${p.tags.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <div class="card-actions">${linkButtons(p)}</div>
    </div>
  </article>`;
}

/** Panel detail proyek bergaya kertas binder: gelar di atas, kartu bergambar + teks, titik carousel. */
function renderProjects() {
  const ar = areas.find((a) => a.id === current.areaId);
  const n = ar.projects.length;
  const i = current.index;
  const p = ar.projects[i];
  panel.innerHTML = `
    <header class="pp-head">
      <p class="pp-sub">${esc(t(ar.segment))}</p>
      <h2 class="pp-title">${esc(p.title)}</h2>
    </header>
    <button class="pp-close" data-act="close" aria-label="${esc(t(S.close))}"><img src="/ui/close-star.webp" alt=""></button>
    <article class="pp-card" style="--accent:${ar.color}">
      <span class="pp-tape" aria-hidden="true"></span>
      <div class="pp-media"><img src="${esc(p.thumb)}" alt="${esc(p.title)}" onerror="this.remove()"></div>
      <div class="pp-body fit-text">
        <dl class="meta">
          <div><dt>${esc(t(S.client))}</dt><dd>${esc(t(p.client))}</dd></div>
          <div><dt>${esc(t(S.role))}</dt><dd>${esc(p.role)}</dd></div>
          <div><dt>🗓</dt><dd>${p.year}</dd></div>
        </dl>
        <p>${esc(t(p.summary))}</p>
        <div class="tags">${p.tags.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
        <div class="card-actions">${linkButtons(p)}</div>
      </div>
    </article>
    ${n > 1 ? `<nav class="pp-dots" aria-label="${esc(t(S.projects))}">${ar.projects.map((q, k) => `<button class="pp-dot ${k === i ? 'on' : ''}" data-go="${k}" aria-label="${esc(q.title)}" ${k === i ? 'aria-current="true"' : ''}></button>`).join('')}</nav>` : ''}`;
}

/** Geser carousel proyek (+1 / -1), berputar. */
function step(d) {
  const ar = areas.find((a) => a.id === current.areaId);
  const n = ar.projects.length;
  if (n < 2) return;
  current.index = (current.index + d + n) % n;
  sfx.pop();
  render();
}

/* Lembar map profil (urutan sama dengan tab). Posisi & ukuran dalam piksel desain map 378×516. */
const FOLDER = { w: 378, h: 516 };
const SHEETS = [
  { tab: 'about', img: '/ui/folder-1.webp', x: 11, y: 11, w: 354, h: 504, tx: 26, tw: 101, ty: 12, th: 40 },
  { tab: 'experience', img: '/ui/folder-2.webp', x: 15, y: 6, w: 364, h: 509, tx: 144, tw: 99, ty: 7, th: 38 },
  { tab: 'contact', img: '/ui/folder-3.webp', x: 1, y: 9, w: 372, h: 509, tx: 260, tw: 98, ty: 10, th: 36 },
];
const pct = (v, total) => `${(v / total) * 100}%`;

/** Panel profil bergaya kertas: map dengan tiga tab, lembar aktif paling depan. */
function renderProfile() {
  const tab = current.tab;
  let body = '';
  if (tab === 'about') {
    body = `
      <span class="chip chip-status">● ${esc(t(profile.status))}</span>
      <p>${esc(t(profile.bio))}</p>
      <dl class="meta meta-stack">
        <div><dt>⏳</dt><dd>${esc(t(profile.years))}</dd></div>
        <div><dt>📍</dt><dd>${esc(profile.base)}</dd></div>
        <div><dt>✈️</dt><dd>${esc(t(profile.deployment))}</dd></div>
      </dl>
      <h4>${esc(t(S.specialities))}</h4>
      <div class="tags">${profile.specialities.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>`;
  } else if (tab === 'experience') {
    body = `<ol class="timeline">${profile.experience.map((e) => `
      <li><div class="tl-period">${esc(t(e.period))}</div><div class="tl-role">${esc(e.role)}</div><div class="muted">${esc(e.org)}</div></li>`).join('')}</ol>`;
  } else {
    body = `
      <p>${esc(t({ en: 'Got a project, a role, or just want to say hi? Leave Ifa a message.', id: 'Punya proyek, lowongan, atau sekadar mau menyapa? Tinggalkan pesan untuk Ifa.' }))}</p>
      <a class="btn btn-primary btn-wide" href="${esc(profile.contactUrl)}" target="_blank" rel="noopener">✉ ${esc(t(S.sendMessage))} ↗</a>
      <ul class="socials">${profile.socials.map((s) => `
        <li><a href="${esc(s.url)}" target="_blank" rel="noopener"><span>${esc(s.label)}</span><span class="muted">${esc(s.handle)}</span></a></li>`).join('')}</ul>`;
  }
  const active = SHEETS.findIndex((x) => x.tab === tab);
  // lembar lain di belakang sesuai urutan aslinya, lembar aktif paling depan
  const sheets = SHEETS.map((x, k) => `<img class="pf-sheet" src="${x.img}" alt="" style="left:${pct(x.x, FOLDER.w)};top:${pct(x.y, FOLDER.h)};width:${pct(x.w, FOLDER.w)};height:${pct(x.h, FOLDER.h)};z-index:${k === active ? 10 : 3 - k}">`).join('');
  const tabs = SHEETS.map((x, k) => `<button role="tab" aria-selected="${k === active}" class="pf-tab ${k === active ? 'on' : ''}" data-tab="${x.tab}" style="left:${pct(x.tx, FOLDER.w)};top:${pct(x.ty, FOLDER.h)};width:${pct(x.tw, FOLDER.w)};height:${pct(x.th, FOLDER.h)}">${esc(t(S[x.tab]))}</button>`).join('');
  panel.innerHTML = `
    <header class="pp-head">
      <p class="pp-sub">${esc(profile.role)}</p>
      <h2 class="pp-title">${esc(profile.name)} <small>(${esc(profile.fullName)})</small></h2>
    </header>
    <button class="pp-close" data-act="close" aria-label="${esc(t(S.close))}"><img src="/ui/close-star.webp" alt=""></button>
    <div class="pf-folder">
      ${sheets}
      <nav class="pf-tabs" role="tablist">${tabs}</nav>
      <div class="pf-body fit-text" role="tabpanel">${body}</div>
    </div>`;
}

/** Kecilkan huruf teks panel sedikit demi sedikit sampai muat tanpa scroll. */
function fitProjectText() {
  const b = panel.querySelector('.fit-text');
  if (!b) return;
  b.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(b).fontSize);
  while (b.scrollHeight > b.clientHeight + 1 && fs > 10.5) {
    fs -= 0.5;
    b.style.fontSize = `${fs}px`;
  }
}
addEventListener('resize', () => { if (current) fitProjectText(); });

function render() {
  if (!current) return;
  panel.classList.add('paper');
  if (current.kind === 'projects') renderProjects();
  else renderProfile();
  fitProjectText();
}

panel.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'close') return panels.close();
  if (act === 'next' || act === 'prev') step(act === 'next' ? 1 : -1);
  if (b.dataset.go) { current.index = +b.dataset.go; sfx.pop(); render(); }
  if (b.dataset.tab) { current.tab = b.dataset.tab; sfx.pop(); render(); }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!listEl.hidden) return panels.closeList();
    if (!panel.hidden) return panels.close();
  }
  if (!panel.hidden && current?.kind === 'projects') {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  }
});

// geser (swipe) di gambar proyek untuk pindah slide
let swipeX = null;
panel.addEventListener('pointerdown', (e) => { swipeX = e.target.closest('.pp-media') ? e.clientX : null; });
panel.addEventListener('pointerup', (e) => {
  if (swipeX === null || current?.kind !== 'projects') return;
  const dx = e.clientX - swipeX;
  swipeX = null;
  if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
});

/* ---------------- peta ---------------- */
/* ---------------- tampilan daftar ---------------- */
let listCloseCb = null;
function renderList() {
  listEl.innerHTML = `
    <div class="list-wrap">
      <header class="list-head">
        <div>
          <h1>${esc(t(site.title))}</h1>
          <p class="muted">${esc(t(site.tagline))}</p>
        </div>
        <button class="btn btn-primary" data-act="world">🪐 ${esc(t(S.world))}</button>
      </header>
      <section class="list-section">
        <h2 style="--accent:#e0607e">${esc(t(areas.find((a) => a.id === 'profile').segment))}</h2>
        <p><strong>${esc(profile.name)}</strong> · ${esc(profile.role)} · ${esc(t(profile.years))} · ${esc(profile.base)}</p>
        <p>${esc(t(profile.bio))}</p>
        <div class="tags">${profile.specialities.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
        <h3>${esc(t(S.experience))}</h3>
        <ol class="timeline">${profile.experience.map((e) => `<li><div class="tl-period">${esc(t(e.period))}</div><div class="tl-role">${esc(e.role)}</div><div class="muted">${esc(e.org)}</div></li>`).join('')}</ol>
        <h3>${esc(t(S.contact))}</h3>
        <p><a class="btn btn-primary" href="${esc(profile.contactUrl)}" target="_blank" rel="noopener">✉ ${esc(t(S.sendMessage))} ↗</a></p>
        <ul class="socials">${profile.socials.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener"><span>${esc(s.label)}</span><span class="muted">${esc(s.handle)}</span></a></li>`).join('')}</ul>
      </section>
      ${areas.filter((a) => a.projects.length).map((a) => `
        <section class="list-section">
          <h2 style="--accent:${a.color}">${esc(t(a.segment))} <small class="muted">· ${esc(t(a.place))}</small></h2>
          <div class="list-grid">${a.projects.map((p) => projectCard(p, a)).join('')}</div>
        </section>`).join('')}
      <footer class="muted list-foot">© ${new Date().getFullYear()} ${esc(profile.fullName)} · <a href="${esc(profile.website)}" target="_blank" rel="noopener">fkjournal.my.id</a></footer>
    </div>`;
}
listEl.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="world"]')) panels.closeList();
});

export const panels = {
  get isOpen() { return !panel.hidden; },
  openProjects(areaId, projectId, onClose) {
    const ar = areas.find((a) => a.id === areaId);
    const idx = Math.max(0, ar.projects.findIndex((p) => p.id === projectId));
    current = { kind: 'projects', areaId, index: idx };
    onCloseCb = onClose;
    render();
    panel.hidden = false;
    fitProjectText(); // ukur ulang setelah panel tampil
    requestAnimationFrame(() => panel.classList.add('show'));
    sfx.chime();
  },
  openProfile(tab = 'about', onClose) {
    current = { kind: 'profile', areaId: 'profile', tab };
    onCloseCb = onClose;
    render();
    panel.hidden = false;
    fitProjectText();
    requestAnimationFrame(() => panel.classList.add('show'));
    sfx.chime();
  },
  /** silent: tutup tanpa memanggil onClose (mis. saat pindah area). */
  close(silent = false) {
    if (panel.hidden) return;
    panel.classList.remove('show');
    panel.hidden = true;
    current = null;
    const cb = onCloseCb;
    onCloseCb = null;
    if (!silent) cb?.();
  },
  openList(onClose) { listCloseCb = onClose; renderList(); listEl.hidden = false; listEl.scrollTop = 0; },
  closeList() { listEl.hidden = true; const cb = listCloseCb; listCloseCb = null; cb?.(); },
  get listOpen() { return !listEl.hidden; },
  rerender() {
    render();
    if (!listEl.hidden) renderList();
  },
  guideSpeaker: () => ({ name: guide.name, species: guide.species, color: guide.color }),
  lang: getLang,
};
