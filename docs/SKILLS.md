# SKILLS.md — Standar Implementasi & Skill Kode (`MyIFGFPalmy`)

## 1. Tujuan Dokumen
`SKILLS.md` mendefinisikan standar teknis wajib saat menulis, memecah (*splitting*), memperbaiki (*debugging*), atau memperbarui kode pada repositori **`TargetedScripts/my`** (`my.ifgfpalmy.org`). Dokumen ini berlaku bagi pengembang maupun agen/asisten kode AI.

---

## 2. Aturan Arsitektur & Batas Ukuran File
1. **Batas Maksimal 200 Baris Aktif per File:**
   - Setiap file JavaScript/modul wajib dijaga agar tetap modular dan **tidak melebihi 200 baris kode aktif** (di luar komentar header/penjelasan).
   - Bila sebuah file melewati batas atau menumpuk banyak tanggung jawab (misalnya state, rendering DOM, modal, dan query Firestore digabung), pecah menjadi sub-modul terpisah (seperti pola pada `js/portal/portal-my-curriculum*.js` atau `js/ui/*.js`).
2. **Pemisahan Tanggung Jawab (Single Responsibility):**
   - `js/firebase-config.js`: Inisialisasi singleton Firebase App, Auth, dan Firestore (`persistentLocalCache` + `persistentMultipleTabManager` dengan *fallback* aman ke `getFirestore()`).
   - `js/auth.js`: Autentikasi Google & Magic Link, resolusi `system_role` dari koleksi `disciples` (`limit(1)`), serta pelaporan `isRegistered` dan `lookupError`.
   - `js/main.js`: *Boot sequence*, navigasi 3 tab utama, pemantauan auth state, dan pemicu modal registrasi mandiri.
   - `js/db-*.js`: Akses & normalisasi data Firestore (`db-portal.js`, `db-reflections.js`, `db-master.js`).
   - `js/ui/*.js` & `js/portal/*.js`: Komponen antarmuka, modal, state lokal panel, dan *event handler*.

---

## 3. Konvensi Bahasa, Lokalisasi & Format Data
1. **Bahasa Komentar & Dokumentasi:** Komentar header di awal file serta penjelasan teknis ditulis dalam **Bahasa Indonesia**.
   - Cantumkan minimal: **Nama Script**, **File Terkoneksi / Dipakai**, dan **Tujuan Script**.
2. **Bahasa Antarmuka (UI):** Seluruh teks yang tampil ke pengguna pada antarmuka aplikasi (label, tombol, judul modal, pesan status, placeholder, notifikasi) ditulis dalam **Bahasa Inggris**.
3. **Zona Waktu & Mata Uang:**
   - Selalu gunakan `Pacific/Auckland` (`APP_TIMEZONE`) untuk penentuan hari, bulan, batas waktu, dan filter kalender.
   - Selalu gunakan `NZD` (`APP_CURRENCY`) untuk format mata uang/nominal finansial.
4. **Format Tanggal:**
   - Tampilkan tanggal ke pengguna dalam format **`dd/mm/yyyy`**.
   - Simpan tanggal atau kunci pengurutan/filter secara internal menggunakan format ISO (`YYYY-MM-DD` atau `YYYY-MM`).

---

## 4. Optimasi Read Firestore & Performa UI
1. **Windowed Queries (Baca Secukupnya):**
   - **Daily Reflections:** Pemuatan awal dibatasi ke jendela **4 hari** (`Today` sampai `Today + 3` waktu `Pacific/Auckland`); badge `Available up to` memakai query `limit(1)` tanggal terbaru; data lengkap dimuat *on-demand* saat filter/pencarian berubah.
   - **Weekly Themes Guideline:** Filter default menggunakan **`CURRENT_NEXT_2_MONTHS`** (`where("month_key", "in", [currentMonth, nextMonth])` berdasarkan kalender `Pacific/Auckland`), disertai badge `Available up to` (`limit(1)`) dan pemuatan bulan lain secara *on-demand*.
2. **Tata Letak & Modal:**
   - **Monthly Themes:** Gunakan tata letak *full-width* (`col-span-full`, grid responsif) dan buka form edit/tambah melalui pop-up modal (`#modal-curr-monthly-edit`) alih-alih panel kiri statis.
3. **Idempotensi & Sanitasi:**
   - Pasang guard idempoten (`bound` flag) agar *event listener* tidak terikat ganda saat *re-render*.
   - Sanitasi seluruh string dinamis sebelum diinjeksi ke DOM (`esc()`).
   - Hindari memicu query Firestore berulang di dalam *render loop*.

---

## 5. Keamanan & Validasi Pengguna Baru
1. **Self-Registration Modal (`js/ui/self-register-disciple.js`):**
   - Dipicu dari `js/main.js` hanya saat user terautentikasi tidak ditemukan di koleksi `disciples` (`lookupError == null`).
   - Kunci field `email` (`readonly`) sesuai akun login dan isi awal `full_name` dari `displayName`.
   - Terapkan penguncian tombol saat `isSubmitting` aktif dan batasi maksimal **3 percobaan simpan per sesi** (`sessionStorage`).
   - Tetapkan nilai awal aman: `system_role: "member"`, `status: "Active"`, `dj_traffic_light: "red"`, dan `pastoral_notes: ""`.
2. **Penanganan Error & Firestore Rules v2:**
   - Jangan membuka modal registrasi baru jika terjadi error izin atau lookup (`lookupError`).
   - Selaraskan perubahan data dengan **Firestore Security Rules v2** (akses baca publik pada koleksi publik, aturan pembuatan/pembaruan `disciples`, larangan `delete` permanen/`allow delete: if false`, dan sifat *append-only* pada `audit_logs`).

---

## 6. Standar Pengiriman Kode & Verifikasi
- Saat memperbarui file kode, berikan **kode penuh** yang siap ditempel (*copy-pasteable*) tanpa potongan tersembunyi.
- Sertakan catatan pengujian: publikasikan *Firestore Security Rules* sebelum uji akun baru, lalu lakukan **Hard Reload (`Ctrl + Shift + R`)** atau uji di jendela **Incognito** untuk memastikan *cache* lama tidak memengaruhi hasil.
