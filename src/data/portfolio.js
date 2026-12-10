// SEMUA konten ada di sini. Ubah teks/proyek tanpa menyentuh logika.
// Teks dua bahasa: { en, id }. Bahasa default: en (bisa diganti di HUD).
const FK = 'https://fkjournal.my.id';

export const site = {
  title: { en: "FK's Little Planet", id: 'Planet Mungil FK' },
  tagline: {
    en: 'A tiny planet of things I designed and built.',
    id: 'Planet mungil berisi karya yang aku desain dan bangun.',
  },
};

export const guide = {
  name: 'Mochi',
  species: { en: 'postal cat', id: 'kucing pos' },
  color: '#f3c58f',
};

export const profile = {
  name: 'Ifa',
  fullName: 'Nur Fauzia K',
  role: 'Product & UI/UX Designer',
  years: { en: '10+ years in tech', id: '10+ tahun di industri teknologi' },
  base: 'Jakarta, ID',
  deployment: {
    en: 'Remote, or relocating · open to visa sponsorship',
    id: 'Remote, atau relokasi · terbuka untuk sponsor visa',
  },
  status: { en: 'Open to new mission', id: 'Terbuka untuk misi baru' },
  bio: {
    en: 'Self-taught Product and UI/UX Designer with over 10 years in tech. I work end to end, from research and user journeys to developer-ready design, and I love turning complex problems into products that feel simple, right where UX logic meets UI craft.',
    id: 'Product dan UI/UX Designer otodidak dengan pengalaman lebih dari 10 tahun di dunia teknologi. Aku bekerja dari ujung ke ujung, mulai riset dan user journey sampai desain siap-develop, dan senang mengubah masalah rumit jadi produk yang terasa sederhana, tepat di pertemuan logika UX dan keahlian UI.',
  },
  specialities: ['Product Design', 'UI/UX', 'User Research', 'Design Systems', 'WordPress', 'SaaS Design', 'B2B System'],
  experience: [
    { role: 'UI/UX Designer', org: 'Reporty', period: { en: 'Mar 2025 – Now', id: 'Mar 2025 – Sekarang' } },
    { role: 'Freelance Designer & WordPress Developer', org: 'Self-employed', period: { en: 'Mar 2019 – Now', id: 'Mar 2019 – Sekarang' } },
    { role: 'Lead Designer', org: 'Techno Infinity', period: { en: 'Feb 2022 – Mar 2024', id: 'Feb 2022 – Mar 2024' } },
    { role: 'Product Designer', org: 'Techno Infinity', period: { en: 'Feb 2019 – Jan 2022', id: 'Feb 2019 – Jan 2022' } },
  ],
  socials: [
    { label: 'Instagram', handle: '@fkjournal', url: 'https://www.instagram.com/fkjournal/' },
    { label: 'LinkedIn', handle: 'ifakhasanah', url: 'https://www.linkedin.com/in/ifakhasanah/' },
    { label: 'Dribbble', handle: 'ifakhasanah', url: 'https://dribbble.com/ifakhasanah' },
    { label: 'TikTok', handle: '@designwithfk', url: 'https://www.tiktok.com/@designwithfk' },
  ],
  contactUrl: `${FK}/contact-me/`,
  website: FK,
};

// Urutan = urutan panah di papan penunjuk (kiri ke kanan) dan tombol 1–5.
// az = arah (derajat) dari persimpangan; 0 = lurus ke depan.
export const areas = [
  {
    id: 'gameui',
    az: -110,
    color: '#f2b705',
    place: { en: 'Sunflower Field', id: 'Ladang Bunga Matahari' },
    segment: { en: 'Game UI Design', id: 'Desain UI Game' },
    furriend: {
      name: 'Kuaci',
      species: { en: 'farmer hamster', id: 'hamster petani' },
      lines: {
        en: [
          "Oh! A visitor! I'm Kuaci, and this is my sunflower field.",
          'Every giant sunflower here is a Game UI project Ifa made. Cozy games are her favourite!',
          'Tap a sunflower, or let me show you all of them.',
        ],
        id: [
          'Wah, ada tamu! Aku Kuaci, ini ladang bunga matahariku.',
          'Setiap bunga matahari raksasa di sini adalah proyek UI game buatan Ifa. Game cozy itu favoritnya!',
          'Ketuk salah satu bunga, atau biar aku tunjukkan semuanya.',
        ],
      },
    },
    projects: [
      {
        id: 'bakery',
        title: 'Fluffy White Bakery: Cozy Shop UI',
        client: "HowardLe's Garden · July UI Challenge",
        role: 'Game UI Designer',
        year: 2026,
        thumb: '/thumbs/bakery.webp',
        tags: ['Game UI', 'Community challenge', 'Hand-drawn assets'],
        summary: {
          en: 'A shop page for a cozy game, designed from nothing but a theme: two currencies, strikethrough discounts, a NEW! badge, a chatty shopkeeper and in-world UI like an Open sign. Every asset is drawn by hand.',
          id: 'Halaman toko untuk game cozy yang didesain hanya dari sebuah tema: dua mata uang, harga coret, lencana NEW!, penjaga toko yang suka mengobrol, dan UI di dalam dunia game seperti papan Open. Semua aset digambar tangan.',
        },
        links: [{ label: { en: 'Read case study', id: 'Baca studi kasus' }, url: `${FK}/cozy-bakery-shop-ui-game-ui-community-challenge/` }],
      },
      {
        id: 'companion',
        title: 'Hey, Buddy!: Cozy Desktop Companion',
        client: 'Tulip Tales Studio',
        role: 'UI/UX Designer',
        year: 2026,
        thumb: '/thumbs/companion.webp',
        tags: ['Pixel art', 'Productivity game', 'Design tokens'],
        summary: {
          en: 'My first pixel-art project: a desktop companion and productivity game. I delivered end-to-end UI for every feature, plus a lean style guide and design tokens, on a tight deadline.',
          id: 'Proyek pixel art pertamaku: game pendamping desktop sekaligus alat produktivitas. Aku menyerahkan UI lengkap untuk semua fitur, ditambah style guide ringkas dan design token, dengan tenggat yang ketat.',
        },
        links: [{ label: { en: 'Read case study', id: 'Baca studi kasus' }, url: `${FK}/cozy-desktop-companion-ui-ux-design-in-pixel-art/` }],
      },
      {
        id: 'peak',
        title: 'Secret Mission UI Concept',
        client: "HowardLe's Garden · October UI Challenge",
        role: 'Game UI Designer',
        year: 2026,
        thumb: '/thumbs/peak.webp',
        tags: ['Game UI', 'Fan concept', 'Community challenge'],
        summary: {
          en: 'A fan-concept mission UI for a challenge prompt. Unofficial and not affiliated with the original game. Case study coming soon.',
          id: 'UI misi berupa fan concept untuk tantangan komunitas. Tidak resmi dan tidak berafiliasi dengan game aslinya. Studi kasus segera hadir.',
        },
        // draft: link disembunyikan sampai postingan di fkjournal dipublish.
        draft: true,
        links: [{ label: { en: 'Read case study', id: 'Baca studi kasus' }, url: `${FK}/secret-mission-ui-concept-peak/` }],
      },
      {
        id: 'musicbox',
        title: 'Music Box Portfolio for a Software Developer',
        client: 'Olivia, software developer',
        role: 'Portfolio UI Designer',
        year: 2026,
        thumb: '/thumbs/musicbox.webp',
        tags: ['Portfolio', 'Scrapbook UI', 'Interactive'],
        summary: {
          en: 'A scrapbook-style portfolio home with a playable record player as the hero, song cards and a folder of intro papers. UI design only.',
          id: 'Halaman utama portfolio bergaya scrapbook dengan pemutar piringan hitam yang bisa dimainkan sebagai hero, kartu lagu, dan map berisi kertas perkenalan. Khusus desain UI.',
        },
        links: [{ label: { en: 'Read case study', id: 'Baca studi kasus' }, url: `${FK}/music-box-portfolio-website-software-developer/` }],
      },
    ],
  },
  {
    id: 'product',
    az: -55,
    color: '#f59e2b',
    place: { en: 'Mango Orchard', id: 'Kebun Mangga' },
    segment: { en: 'Product Design', id: 'Desain Produk' },
    furriend: {
      name: 'Gogo',
      species: { en: 'orchard monkey', id: 'monyet kebun' },
      lines: {
        en: [
          "Hey hey! Gogo here. Careful, the mangoes are ripe!",
          'These are product design projects: real users, messy problems, and research before pixels.',
          'Pick a glowing mango to see what Ifa worked on.',
        ],
        id: [
          'Hai hai! Aku Gogo. Hati-hati, mangganya sudah matang!',
          'Ini proyek desain produk: pengguna sungguhan, masalah yang rumit, dan riset sebelum piksel.',
          'Petik mangga yang bersinar untuk melihat apa yang Ifa kerjakan.',
        ],
      },
    },
    projects: [
      {
        id: 'risk',
        title: 'Risk Matrix Selection Redesign',
        client: 'Techno Infinity · Harmonie (ISO management system)',
        role: 'UI/UX Designer & UX Researcher',
        year: 2026,
        thumb: '/thumbs/risk.webp',
        tags: ['B2B SaaS', 'Usability testing', 'Maze'],
        summary: {
          en: 'Setting up a risk heatmap used to span several master-data menus, so I moved it onto one page. A Maze test with 4 participants hit 75% success against an 80% target, which pointed to clear next steps.',
          id: 'Pengaturan heatmap risiko dulu tersebar di beberapa menu master data, jadi aku menyatukannya dalam satu halaman. Uji Maze dengan 4 partisipan mencapai 75% keberhasilan dari target 80%, dan hasilnya memberi langkah lanjutan yang jelas.',
        },
        links: [{ label: { en: 'Read case study', id: 'Baca studi kasus' }, url: `${FK}/redesigning-risk-matrix-selection-for-risk-management-module/` }],
      },
      {
        id: 'clinic',
        title: 'Smart Scheduling for Clinic Appointments',
        client: 'Reporty',
        role: 'UI/UX Designer & UX Researcher',
        year: 2026,
        thumb: '/thumbs/clinic.webp',
        tags: ['Healthcare', 'Journey mapping', 'Unified agent'],
        summary: {
          en: "Reporty pivoted to manage patient–clinic communication through one unified agent. I designed the receptionist's smart-scheduling journey, covering five key requirements, in about a day.",
          id: 'Reporty beralih untuk mengelola komunikasi pasien dan klinik lewat satu agen terpadu. Aku mendesain alur smart scheduling untuk resepsionis, mencakup lima kebutuhan utama, dalam sekitar satu hari.',
        },
        links: [{ label: { en: 'Read case study', id: 'Baca studi kasus' }, url: `${FK}/enhance-the-experience-of-appointment-booking-in-a-clinic/` }],
      },
    ],
  },
  {
    id: 'wordpress',
    az: 0,
    color: '#3fa7d6',
    place: { en: 'Fish Pond', id: 'Kolam Ikan' },
    segment: { en: 'WordPress Development', id: 'Pengembangan WordPress' },
    furriend: {
      name: 'Lele',
      species: { en: 'fishing beaver', id: 'berang-berang pemancing' },
      lines: {
        en: [
          'Shh… the fish are biting. Oh, hi! I\'m Lele.',
          'Ifa builds WordPress sites that load fast and are easy for clients to manage.',
          'See that fish jumping? That one is a live website!',
        ],
        id: [
          'Ssst… ikannya lagi makan umpan. Eh, halo! Aku Lele.',
          'Ifa membangun situs WordPress yang cepat dan gampang dikelola klien.',
          'Lihat ikan yang melompat itu? Itu situs yang sudah live!',
        ],
      },
    },
    projects: [
      {
        id: 'aysar',
        title: 'Aysar Junior Website Redesign',
        client: "Aysar Junior, kids' Quran learning (Singapore)",
        role: 'UI/UX Designer & WordPress Developer',
        year: 2025,
        thumb: '/thumbs/aysar.webp',
        tags: ['WordPress', 'Information architecture', 'Corporate site'],
        summary: {
          en: 'The client felt their old site was "too plain". I handled IA, design and the WordPress build in two weeks, and the site is now live.',
          id: 'Klien merasa situs lamanya "terlalu polos". Aku mengerjakan IA, desain, dan pembangunan WordPress dalam dua minggu, dan situsnya sekarang sudah live.',
        },
        links: [
          { label: { en: 'Read case study', id: 'Baca studi kasus' }, url: `${FK}/aysar-junior-website-redesign/` },
          { label: { en: 'Visit live site', id: 'Kunjungi situs' }, url: 'https://aysarjunior.com/' },
        ],
      },
    ],
  },
  {
    id: 'webdev',
    az: 55,
    color: '#8e5bd6',
    place: { en: 'Vineyard', id: 'Kebun Anggur' },
    segment: { en: 'Web Development', id: 'Pengembangan Web' },
    furriend: {
      name: 'Anggi',
      species: { en: 'vineyard fox', id: 'rubah kebun anggur' },
      lines: {
        en: [
          "Welcome to the vineyard! I'm Anggi.",
          'Here grow the sites Ifa codes by hand: animation, interaction, little surprises.',
          'The big bunch on the pergola is ready to taste. Go on!',
        ],
        id: [
          'Selamat datang di kebun anggur! Aku Anggi.',
          'Di sini tumbuh situs yang Ifa kode sendiri: animasi, interaksi, dan kejutan kecil.',
          'Tandan besar di pergola sudah siap dicicipi. Ayo!',
        ],
      },
    },
    projects: [
      {
        id: 'memories',
        title: 'One Year Memories Book',
        client: { en: 'Personal gift project (anonymised demo)', id: 'Proyek hadiah pribadi (demo anonim)' },
        role: 'Designer & Front-end Developer',
        year: 2026,
        thumb: '/thumbs/memories.webp',
        tags: ['Vite', 'GSAP', 'Interactive flipbook'],
        summary: {
          en: 'An interactive flipbook site that celebrates a year of memories, with page-turn spreads, stickers and music, built from a Figma design using Vite and GSAP. Shown here as the anonymised "John Doe" version.',
          id: 'Situs flipbook interaktif untuk merayakan kenangan setahun, dengan halaman yang bisa dibalik, stiker, dan musik, dibangun dari desain Figma memakai Vite dan GSAP. Ditampilkan dalam versi anonim "John Doe".',
        },
        // TODO: isi url demo setelah johndoe-day di-deploy.
        links: [],
      },
    ],
  },
  {
    id: 'profile',
    az: 110,
    color: '#e0607e',
    place: { en: 'Corner Shop', id: 'Toko Pojok' },
    segment: { en: 'Profile', id: 'Profil' },
    furriend: {
      name: 'Raka',
      species: { en: 'shopkeeper raccoon', id: 'rakun penjaga toko' },
      lines: {
        en: [
          'Welcome, welcome! Raka at your service.',
          "This shop sells everything about Ifa: who she is, where she's worked, and how to reach her.",
          'What would you like to see?',
        ],
        id: [
          'Selamat datang! Raka siap melayani.',
          'Toko ini menjual semua tentang Ifa: siapa dia, di mana dia pernah bekerja, dan cara menghubunginya.',
          'Mau lihat yang mana?',
        ],
      },
    },
    projects: [],
  },
];

export const areaById = Object.fromEntries(areas.map((a) => [a.id, a]));
