// Bahasa aktif + helper t(). Komponen mendaftar lewat onLang() untuk render ulang.
const listeners = new Set();
let lang = localStorage.getItem('fk-lang') || ((navigator.language || 'en').startsWith('id') ? 'id' : 'en');

export const getLang = () => lang;
export function setLang(l) {
  lang = l;
  localStorage.setItem('fk-lang', l);
  document.documentElement.lang = l;
  listeners.forEach((f) => f(l));
}
export const onLang = (f) => listeners.add(f);
/** Ambil teks sesuai bahasa: string biasa dikembalikan apa adanya. */
export const t = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v[lang] ?? v.en : v);
document.documentElement.lang = lang;
