// Kotak dialog dengan efek mesin tik + pilihan jawaban.
// await dialog.say(speaker, lines, { choices: [{label, value}] }) -> value pilihan (atau undefined)
import { t } from '../i18n.js';
import { S } from '../data/strings.js';
import { sfx } from './audio.js';

const el = document.getElementById('dialog');
const nameEl = el.querySelector('.dlg-name');
const speciesEl = el.querySelector('.dlg-species');
const textEl = el.querySelector('.dlg-text');
const choicesEl = el.querySelector('.dlg-choices');
const nextEl = el.querySelector('.dlg-next');
const avatarEl = el.querySelector('.dlg-face');

let typing = null; // { full, i, timer, resolve }
let advance = null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function typeLine(line) {
  return new Promise((resolve) => {
    textEl.textContent = '';
    nextEl.hidden = true;
    let i = 0;
    const full = line;
    const step = () => {
      i = Math.min(full.length, i + (reduce ? full.length : 1));
      textEl.textContent = full.slice(0, i);
      if (i % 3 === 1) sfx.blip();
      if (i >= full.length) {
        typing = null;
        resolve();
        return;
      }
      const ch = full[i - 1];
      typing.timer = setTimeout(step, /[.,!?…]/.test(ch) ? 140 : 22);
    };
    typing = { full, resolve, timer: setTimeout(step, 60) };
  });
}

function finishTyping() {
  if (!typing) return false;
  clearTimeout(typing.timer);
  textEl.textContent = typing.full;
  const r = typing.resolve;
  typing = null;
  r();
  return true;
}

function waitAdvance() {
  nextEl.hidden = false;
  return new Promise((resolve) => (advance = resolve));
}

el.addEventListener('click', (e) => {
  if (e.target.closest('.dlg-choices')) return;
  if (finishTyping()) return;
  if (advance) {
    const a = advance;
    advance = null;
    a();
  }
});

window.addEventListener('keydown', (e) => {
  if (el.hidden) return;
  if (e.key === 'Enter' || e.key === ' ') {
    if (document.activeElement?.closest?.('.dlg-choices')) return; // biarkan tombol menangani
    e.preventDefault();
    el.click();
  }
});

let token = 0;

export const dialog = {
  get open() { return !el.hidden; },
  async say(speaker, lines, opts = {}) {
    const my = ++token;
    el.hidden = false;
    el.classList.toggle('dlg-persist', !!opts.persist);
    choicesEl.className = 'dlg-choices';
    nameEl.textContent = speaker.name;
    speciesEl.textContent = t(speaker.species) || '';
    avatarEl.style.setProperty('--c', speaker.color || '#f3c58f');
    avatarEl.textContent = speaker.img ? '' : speaker.name[0];
    avatarEl.style.backgroundImage = speaker.img ? `url(${speaker.img})` : '';
    avatarEl.classList.toggle('has-img', !!speaker.img);
    choicesEl.innerHTML = '';
    const arr = Array.isArray(lines) ? lines : [lines];
    for (let k = 0; k < arr.length; k++) {
      if (my !== token) return undefined;
      await typeLine(arr[k]);
      if (my !== token) return undefined;
      const last = k === arr.length - 1;
      if (!last || (!opts.choices && !opts.persist)) await waitAdvance();
    }
    if (my !== token) return undefined;
    nextEl.hidden = true;
    if (opts.renderChoices) opts.renderChoices(choicesEl); // pilihan buatan pemanggil (mis. pilihan jalan)
    if (opts.persist) return undefined; // tetap terbuka, ditutup pemanggil
    if (opts.choices) {
      const v = await new Promise((resolve) => {
        opts.choices.forEach((c, i) => {
          const b = document.createElement('button');
          b.className = 'btn' + (i === 0 ? ' btn-primary' : '');
          b.textContent = t(c.label);
          b.onclick = (e) => { e.stopPropagation(); sfx.pop(); resolve(c.value); };
          choicesEl.appendChild(b);
        });
        choicesEl.querySelector('button')?.focus({ preventScroll: true });
      });
      if (my !== token) return v;
      this.close();
      return v;
    }
    this.close();
    return undefined;
  },
  close() {
    token++;
    if (typing) { clearTimeout(typing.timer); typing = null; }
    advance = null;
    el.hidden = true;
    choicesEl.innerHTML = '';
  },
  skipLabel: () => t(S.skip),
  get choicesEl() { return choicesEl; },
};
