// Ikon datar bergaya emoji (digambar sendiri, tanpa garis tepi), dipakai di menu peta dan papan penunjuk.
// Semua viewBox 0 0 64 64.

const petals = Array.from({ length: 12 }, (_, i) =>
  `<ellipse cx="32" cy="13" rx="6.5" ry="11" fill="${i % 2 ? '#ffb81c' : '#ffcf33'}" transform="rotate(${i * 30} 32 32)"/>`).join('');

export const ICONS = {
  // Sunflower Field: bunga matahari
  gameui: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${petals}
    <circle cx="32" cy="32" r="12" fill="#8a5a33"/><circle cx="32" cy="32" r="8" fill="#6b4226"/>
    <circle cx="28.5" cy="28.5" r="2" fill="#a8774b"/><circle cx="35" cy="30" r="1.6" fill="#a8774b"/><circle cx="31" cy="35.5" r="1.6" fill="#a8774b"/></svg>`,

  // Mango Orchard: mangga dengan daun
  product: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M14 38c0-13 10-24 23-24 9 0 14 7 13 17-1 13-12 22-24 22-7 0-12-6-12-15z" fill="#ffb238"/>
    <path d="M37 14c9 0 14 7 13 17-1 13-12 22-24 22 14-6 19-22 11-39z" fill="#f79a1f"/>
    <ellipse cx="25" cy="30" rx="5" ry="7.5" fill="#ffd36b" transform="rotate(25 25 30)"/>
    <path d="M36 15c0-4 1-7 3-9" stroke="#8a5a33" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M39 9c6-5 14-4 18 0-6 5-13 5-18 0z" fill="#6cbf55"/><path d="M39 9c6-1 12-1 18 0-6 5-13 5-18 0z" fill="#4fa53e"/></svg>`,

  // Fish Pond: ikan
  wordpress: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M44 32 60 19v26z" fill="#3a95cc"/>
    <ellipse cx="28" cy="32" rx="22" ry="15" fill="#4fb3e8"/>
    <path d="M8 34c6 8 15 12 24 12 7 0 13-3 17-8-12 4-27 3-41-4z" fill="#8fd3f5"/>
    <path d="M22 18c5-6 14-7 18-3-5 1-11 3-18 3z" fill="#3a95cc"/>
    <path d="M26 36c3 4 8 5 11 3-3-1-7-2-11-3z" fill="#3a95cc"/>
    <circle cx="16" cy="28" r="4.5" fill="#fff"/><circle cx="15" cy="28" r="2.5" fill="#2b2b3a"/></svg>`,

  // Vineyard: anggur
  webdev: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M32 16c0-5 2-9 5-11" stroke="#8a5a33" stroke-width="3.2" stroke-linecap="round" fill="none"/>
    <path d="M35 10c7-6 17-5 21 1-7 5-16 5-21-1z" fill="#6cbf55"/>
    <g fill="#9b6bd6"><circle cx="20" cy="22" r="7.5"/><circle cx="34" cy="21" r="7.5"/><circle cx="46" cy="24" r="7"/>
    <circle cx="26" cy="34" r="7.5"/><circle cx="40" cy="34" r="7.5"/><circle cx="33" cy="46" r="7.5"/></g>
    <g fill="#7d4fc0"><circle cx="22" cy="24" r="4"/><circle cx="36" cy="23" r="4"/><circle cx="28" cy="36" r="4"/><circle cx="42" cy="36" r="4"/><circle cx="35" cy="48" r="4"/><circle cx="47" cy="26" r="3.6"/></g>
    <g fill="#c9a6f0"><circle cx="18" cy="19.5" r="1.8"/><circle cx="32" cy="18.5" r="1.8"/><circle cx="24" cy="31.5" r="1.8"/><circle cx="38" cy="31.5" r="1.8"/><circle cx="31" cy="43.5" r="1.8"/></g></svg>`,

  // Corner Shop: toko kecil dengan kanopi
  profile: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect x="10" y="26" width="44" height="30" rx="3" fill="#fff1d6"/>
    <rect x="10" y="50" width="44" height="6" rx="2" fill="#e8cfa3"/>
    <path d="M8 14h48l4 12H4z" fill="#e0607e"/>
    <path d="M17 14h7l-1 12h-9zM31 14h7l2 12h-9z" fill="#fff6e2"/><path d="M45 14h7l5 12h-9z" fill="#fff6e2"/>
    <path d="M4 26h56v3a5 5 0 0 1-9.3 2.5A5 5 0 0 1 41.4 31.5 5 5 0 0 1 32 31.5 5 5 0 0 1 22.6 31.5 5 5 0 0 1 13.3 31.5 5 5 0 0 1 4 29z" fill="#c94d6b"/>
    <rect x="16" y="37" width="14" height="19" rx="2" fill="#a8774b"/><circle cx="27" cy="47" r="1.4" fill="#ffd84d"/>
    <rect x="35" y="37" width="13" height="10" rx="2" fill="#8fd3f5"/><path d="M35 42h13" stroke="#fff" stroke-width="1.6"/></svg>`,

  // Persimpangan: tiang penunjuk jalan
  crossroads: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect x="29" y="8" width="6" height="50" rx="2" fill="#9b6b43"/>
    <path d="M27 12h-15l-7 7 7 7h15z" fill="#ffcf33"/>
    <path d="M37 28h16l7 7-7 7H37z" fill="#ec8da3"/>
    <path d="M32 3l5 6h-10z" fill="#e0607e"/>
    <ellipse cx="32" cy="58" rx="13" ry="3.5" fill="#d9b98a"/></svg>`,

  // Mochi: kepala kucing pos (penanda di peta mini)
  mochi: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M12 26 14 6l15 12zM52 26 50 6 35 18z" fill="#f2a65a"/>
    <path d="M16 20l1-9 7 7zM48 20l-1-9-7 7z" fill="#ffb4c2"/>
    <ellipse cx="32" cy="36" rx="22" ry="19" fill="#f2a65a"/>
    <ellipse cx="32" cy="44" rx="13" ry="10" fill="#fff6e2"/>
    <path d="M10 22c4-9 13-13 22-13s18 4 22 13z" fill="#3f63a8"/><rect x="27" y="11" width="10" height="6" rx="1.5" fill="#ffd84d"/>
    <circle cx="24" cy="35" r="3.6" fill="#2b2b3a"/><circle cx="40" cy="35" r="3.6" fill="#2b2b3a"/>
    <circle cx="25" cy="33.8" r="1.2" fill="#fff"/><circle cx="41" cy="33.8" r="1.2" fill="#fff"/>
    <path d="M30 41h4l-2 2.5z" fill="#2b2b3a"/><circle cx="17" cy="42" r="3" fill="#ff9fae" opacity=".7"/><circle cx="47" cy="42" r="3" fill="#ff9fae" opacity=".7"/></svg>`,

  // Gerbang
  gate: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect x="14" y="16" width="7" height="42" rx="2" fill="#8a5a33"/><rect x="43" y="16" width="7" height="42" rx="2" fill="#8a5a33"/>
    <rect x="8" y="12" width="48" height="7" rx="2" fill="#6b4226"/><rect x="16" y="22" width="32" height="9" rx="2" fill="#fff4dc"/>
    <path d="M17.5 4l5 8h-10zM46.5 4l5 8h-10z" fill="#e0607e"/></svg>`,
};

export const iconUrl = (id) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ICONS[id] || '')}`;

/* Gambar ikon untuk canvas (papan penunjuk). Dimuat sekali saat boot. */
const images = {};
export function loadIcons() {
  return Promise.all(Object.keys(ICONS).map((id) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { images[id] = img; resolve(); };
    img.onerror = () => resolve();
    img.src = iconUrl(id);
  })));
}
export const iconImage = (id) => images[id] || null;
