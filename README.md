# FK Planet: Ifa's Little Planet

Portfolio 3D low-poly berbentuk planet mungil (Three.js + GSAP + Vite, tanpa framework).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil di dist/, siap deploy (mis. Vercel, framework "Vite")
```

## Gaya visual
Low-poly. (Contoh gaya cozy 3D masih ada di `src/style-mode.js` dan bisa dibuka dengan `?style=cozy`,
tapi tombolnya sudah tidak ditampilkan.) Font: Lemon untuk teks dekoratif, Mali untuk teks bacaan.
Tombol utama, tombol sekunder, kotak dialog, bingkai potret, dan papan nama mengikuti desain di `public/ui/`.

## Karakter
Keenam karakter (Mochi, Kuaci, Lele, Raka, Gogo, Anggi) dibuat low-poly di kode
(`src/world/lowpolyChars.js`, objek `designs`), mengikuti desain gambar Gemini di `public/chars/*.webp`.
Gambar itu juga dipakai sebagai potret di kotak dialog. Di mode cozy, karakter memakai shading halus.
Versi gambar 2D yang menghadap kamera masih tersedia lewat `?chars=sprite` (`spriteChars` di `characters.js`).

## Alur
Intro (planet berputar, bisa diseret) → mendarat di gerbang → Mochi (kucing pos) menyapa → jalan
→ persimpangan: Mochi bertanya lewat kotak dialog (klik pilihan, papan, atau tombol 1–5) → Mochi menggandeng
tangan pengunjung dan berlari → area → furriend mengajak bicara → kartu proyek / panel profil
→ setelah ditutup, Mochi bertanya "mau berkeliling ke mana lagi?".
HUD: "Kembali ke persimpangan" (kiri atas), judul (tengah), peta mini di kiri bawah yang menunjukkan posisi Mochi
(klik untuk memilih tujuan, atau tekan M). "Tampilan daftar" (juga `/#list`) menampilkan semuanya sebagai halaman biasa.
Ikon emoji datar ada di `src/ui/icons.js` (dipakai di menu peta dan papan penunjuk).

## Mengubah konten
Semua teks dan proyek ada di `src/data/portfolio.js` (EN + ID). Teks UI ada di `src/data/strings.js`.
- Tambah proyek: tambahkan objek ke `projects` di area yang sesuai, lalu taruh thumbnail 800×600 (webp) di `public/thumbs/`.
  Objek di dunia (bunga, mangga, ikan, anggur) dibuat otomatis per proyek.
- `draft: true` menyembunyikan link (dipakai untuk PEAK Secret Mission sampai postingannya dipublish).
- `links: []` menampilkan "Demo segera hadir" (One Year Memories Book: isi URL setelah johndoe-day di-deploy).

## Struktur
- `src/world/sphere.js` matematika permukaan planet; `planet.js` planet, jalan, dekorasi, gerbang, papan
- `src/world/areas.js` 5 area + pose kamera; `characters.js` karakter placeholder (Mochi, Kuaci, Gogo, Lele, Anggi, Raka)
- `src/ui/` dialog, HUD (peta mini, tangan, garis kecepatan), panel/daftar, ikon, audio sintetis (default mati)
- `src/main.js` alur & kamera

## Belum / berikutnya
- URL demo One Year Memories Book; publish PEAK lalu hapus `draft: true`.
- Gambar OG (og:image) untuk dibagikan di media sosial.
- Deploy.
