# PRD.md — Product Requirements Document (`MyIFGFPalmy`)

**Produk:** MyIFGFPalmy (`my.ifgfpalmy.org`) — IFGF Palmerston North  
**Repositori:** `TargetedScripts/my` (Hosting: GitHub Pages, Backend: Firebase `myifgfpalmy`)  
**Zona Waktu & Mata Uang:** `Pacific/Auckland` (`APP_TIMEZONE`), `NZD` (`APP_CURRENCY`)  
**Format Tanggal Tampilan:** `dd/mm/yyyy` (penyimpanan/kunci internal ISO `YYYY-MM-DD` / `YYYY-MM`)  
**Tanggal Pembaruan:** 15/12/2026  

---

## 1. Ringkasan Produk & Tujuan Bisnis
**MyIFGFPalmy** adalah portal gereja dan ruang kerja pelayanan berbasis web *serverless* untuk **IFGF Palmerston North** di `my.ifgfpalmy.org`. Produk ini menyatukan informasi publik jemaat dan pengelolaan pelayanan internal dalam satu aplikasi web yang ringan, hemat biaya kuota Firestore (Spark plan: **50.000 reads/hari**), serta aman dari eskalasi hak akses maupun spam data.

Tujuan utama produk:
1. Menyediakan akses cepat dan jelas bagi pengunjung/jemaat ke informasi ibadah, khotbah, warta/buletin, pengumuman, departemen, profil gereja, dan *Daily Reflection*.
2. Menyediakan portal terautentikasi bagi anggota, koordinator, admin, dan super admin untuk mengelola profil *Disciples*, progres *Discipleship Journey (DJ)*, *Care & Growth*, *Curriculum Hub*, roster pelayanan, *Media & Services*, dan *Prayer Requests*.
3. Menjaga biaya operasional tetap pada batas gratis Firestore melalui strategi *query windowing*, *persistent multi-tab cache*, dan pemuatan data *on-demand*.

---

## 2. Pengguna & Peran Sistem (`system_role`)
Sistem melayani pengunjung publik serta pengguna terautentikasi dengan empat level peran pada koleksi `disciples`:

| Peran / Status | Deskripsi & Cakupan Akses |
| :--- | :--- |
| **Publik (Belum Login)** | Mengakses **Church Portal**: jadwal ibadah Minggu, arsip khotbah, warta/buletin, pengumuman, departemen & peran pelayanan, profil gereja, dan *Daily Reflection* (jendela 4 hari: Hari ini s/d +3 hari). |
| **`member`** | Akses *Church Portal* ditambah **My Portal**: profil pribadi & tugas pelayanan (*My Profile & Duties*), *Care & Growth*, materi *DJ Syllabus*, serta registrasi mandiri otomatis saat akun login baru belum tercatat di `disciples`. |
| **`coordinator`** | Mencakup akses `member` ditambah pengelolaan jadwal/roster pelayanan dan penyusunan konten (*Weekly Themes Guideline* / *Daily Reflection* sesuai wewenang). |
| **`admin` / `super_admin`** | Akses penuh lintas sub-tab portal, manajemen master data `disciples`, pengelolaan *Monthly Themes* via modal, pengaturan konten gereja, dan moderasi data sesuai aturan keamanan. |

---

## 3. Ruang Lingkup Fitur Utama

### 3.1 Church Portal (Publik)
- **Ibadah & Konten Gereja:** Informasi ibadah Minggu, arsip khotbah, warta/buletin, pengumuman, departemen & peran pelayanan, dan profil gereja.
- **Daily Reflection (4-Day Window):** Menampilkan refleksi harian untuk jendela 4 hari (`Today` s/d `Today + 3` waktu `Pacific/Auckland`) pada pembukaan awal, lengkap dengan badge `Available up to` dan pemuatan penuh *on-demand* saat filter/pencarian digunakan.

### 3.2 My Portal (Terautentikasi)
- **Autentikasi & Onboarding Mandiri:** Masuk melalui **Google** atau **Magic Link** (`js/auth.js`). Jika akun belum terdaftar di koleksi `disciples` (`lookupError == null`), sistem membuka modal **Complete Your Disciple Profile** (`js/ui/self-register-disciple.js`) dengan `email` terkunci (`readonly`), `full_name` ter-*pre-fill* dari `displayName`, pembatasan maksimal **3 percobaan simpan per sesi**, dan penetapan awal `system_role: "member"` serta `status: "Active"`.
- **Profil, Perjalanan & Pelayanan:** Manajemen profil jemaat (`disciples`), *Discipleship Journey (DJ)*, *Care & Growth*, roster pelayanan, *Media & Services*, dan *Prayer Requests*.
- **Curriculum Hub:**
  - **Monthly Themes:** Ditampilkan dalam tata letak *full-width* (`col-span-full`, grid responsif) dengan proses edit/tambah melalui pop-up modal `#modal-curr-monthly-edit`.
  - **Weekly Themes Guideline:** Filter default **`CURRENT_NEXT_2_MONTHS`** (*Current & Next Month* waktu `Pacific/Auckland`) menggunakan query `where("month_key", "in", [currentMonth, nextMonth])`, badge `Available up to`, dan pemuatan bulan lain *on-demand*.
  - **Daily Reflection:** Pengelolaan dan peninjauan refleksi harian melalui modal edit/tambah (`js/portal/portal-reflection-modal.js`).

---

## 4. Persyaratan Non-Fungsional & Batasan Teknis
- **Arsitektur Modular:** Setiap file JavaScript dibatasi maksimal **200 baris aktif** (di luar komentar header/penjelasan) dengan pemisahan jelas antar modul (`js/firebase-config.js`, `js/main.js`, `js/auth.js`, `js/db-*.js`, `js/ui/*.js`, `js/portal/*.js`).
- **Bahasa & Lokalisasi:** Komentar header, penjelasan teknis, dan dokumentasi menggunakan **Bahasa Indonesia**; label, tombol, pesan status, dan antarmuka UI menggunakan **Bahasa Inggris**.
- **Optimasi Kuota Firestore:** Menggabungkan `persistentLocalCache` + `persistentMultipleTabManager()` (dengan *fallback* aman ke `getFirestore()`), *windowed queries* (`4 hari` pada *Daily Reflections*, `2 bulan` pada *Weekly Themes Guideline*), marker tanggal terbaru (`limit(1)`), dan *on-demand full load*.
- **Keamanan (`Firestore Rules v2`):** Menegakkan validasi pembuatan profil `disciples` (`email == request.auth.token.email`, `system_role == "member"`, `status == "Active"`), larangan penghapusan permanen (`allow delete: if false` — *soft delete* saja), dan log audit *append-only* (`audit_logs`).

---

## 5. Status Rilis & Kriteria Penerimaan (UAT)
- **Selesai diimplementasikan:** `persistentLocalCache` multi-tab, filter 2 bulan + badge `Available up to` pada *Weekly Themes Guideline*, tata letak *full-width* + modal edit *Monthly Themes*, dan modal *self-registration* `js/ui/self-register-disciple.js`.
- **Langkah UAT wajib sebelum produksi:**
  1. Mempublikasikan **Firestore Security Rules** terbaru pada project `myifgfpalmy`.
  2. Menguji login dengan akun baru yang belum terdaftar di `disciples` untuk memastikan profil baru tercipta dengan `system_role: "member"` dan masuk ke portal.
  3. Melakukan verifikasi setelah rilis dengan **Hard Reload (`Ctrl + Shift + R`)** atau jendela **Incognito** serta memantau konsumsi *Firestore Reads* harian.
