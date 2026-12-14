# ARCHITECTURE.md — Arsitektur Teknis `MyIFGFPalmy` (`my.ifgfpalmy.org`)

**Repositori:** `TargetedScripts/my` (Hosting: GitHub Pages, Domain: `my.ifgfpalmy.org`)  
**Backend:** Firebase (`myifgfpalmy` — Authentication & Cloud Firestore)  
**Standar Regional:** Zona Waktu `Pacific/Auckland` (`APP_TIMEZONE`), Mata Uang `NZD` (`APP_CURRENCY`), Tanggal Tampilan `dd/mm/yyyy` (ISO `YYYY-MM-DD` / `YYYY-MM` untuk penyimpanan & filter)  
**Tanggal Pembaruan:** 15/12/2026  

---

## 1. Gambaran Arsitektur Sistem
**MyIFGFPalmy** menggunakan arsitektur web *serverless* berbasis **Vanilla JavaScript (ES Modules)** dan **Tailwind CSS** yang di-hosting di **GitHub Pages** serta terhubung langsung ke **Firebase (`myifgfpalmy`)**. Sistem memisahkan tampilan publik (**Church Portal**) dan ruang kerja pelayanan terautentikasi (**My Portal**) sambil menjaga konsumsi kuota Firestore tetap hemat pada Spark plan (**50.000 reads/hari**).

### Alur Lapisan Aplikasi
1. **Shell & Mount Points (`index.html`, `css/app.css`):** Menyediakan kerangka halaman utama, navigasi, `#portal-panels-mount`, dan `#modals-mount`.
2. **Konfigurasi & Boot (`js/firebase-config.js`, `js/main.js`, `js/auth.js`):** Menginisialisasi Firebase App, Auth, dan Firestore (`persistentLocalCache` + `persistentMultipleTabManager`), menjalankan *boot sequence*, menangani login Google/Magic Link, dan memetakan peran dari koleksi `disciples`.
3. **Lapisan Data (`js/db-portal.js`, `js/db-reflections.js`, `js/db-master.js`):** Melakukan query terarah, *windowing*, marker tanggal terbaru (`limit(1)`), pemuatan *on-demand*, dan operasi CRUD master data.
4. **Antarmuka & Sub-Modul (`js/ui/*.js`, `js/portal/*.js`):** Mengorkestrasi panel portal, modal registrasi mandiri (`self-register-disciple.js`), *Curriculum Hub* (`portal-my-curriculum*.js`), dan modal *Daily Reflection* (`portal-reflection-modal.js`).

---

## 2. Peta Direktori & Modul Utama (`TargetedScripts/my`)

```text
my/
├── index.html                        # Shell utama, mount point panel & modal
├── manifest.json                     # Konfigurasi PWA / metadata aplikasi
├── CNAME                             # Domain kustom: my.ifgfpalmy.org
├── .gitignore                        # Pengecualian file lokal / artefak build
├── .env.example                      # Contoh variabel konfigurasi non-rahasia
├── AGENTS.md                         # Panduan kerja & batasan untuk agen AI
├── SKILLS.md                         # Standar implementasi (maks. 200 baris aktif, dd/mm/yyyy, NZD, dll.)
├── docs/
│   ├── PRD.md                        # Kebutuhan produk, peran pengguna & alur bisnis
│   └── architecture.md               # Diagram arsitektur, alur data & strategi kuota
├── css/
│   └── app.css                       # Utilitas & gaya tambahan di atas Tailwind CSS
└── js/
    ├── firebase-config.js            # Singleton Firebase App, Auth & persistentLocalCache (multi-tab)
    ├── main.js                       # Entry point (< 200 baris aktif), auth state & self-registration trigger
    ├── auth.js                       # Google & Magic Link auth, role resolution & status registrasi
    ├── ui-portal.js                  # Orkestrator tampilan portal publik & portal anggota
    ├── db-portal.js                  # Query & normalisasi data publik gereja
    ├── db-reflections.js             # Query window 4 hari, marker tanggal terbaru & full load on-demand
    ├── db-master.js                  # Operasi CRUD data master (disciples, peran, dsb.)
    ├── ui/
    │   ├── header-nav.js             # Navigasi 3 tab utama & konsistensi header
    │   ├── media-services-bridge.js  # Bridge sub-tab Media & Services
    │   ├── portal-sections.js        # Mount point panel-panel portal
    │   ├── public-portal-fallback.js # Tampilan fallback saat error/offline
    │   └── self-register-disciple.js # Modal registrasi mandiri disciple baru + anti-spam client guard
    └── portal/
        ├── portal-member-ui.js       # UI profil anggota, DJ progress & self-service
        ├── portal-member-events.js   # Event handler interaksi anggota
        ├── portal-my-curriculum.js   # State & kontrol Curriculum Hub + filter 2 bulan Weekly Themes
        ├── portal-my-curriculum-view.js   # Template kerangka DOM sub-panel kurikulum
        ├── portal-my-curriculum-themes.js # Full-width Monthly Themes + modal edit + Weekly Themes list
        └── portal-reflection-modal.js# Modal edit/tambah Daily Reflection
