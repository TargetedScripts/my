# AGENTS.md — MyIFGFPalmy (`my.ifgfpalmy.org`)

## 1. Peran & Cakupan Agen
Dokumen ini menjadi panduan kerja bagi agen AI (seperti Antigravity AI atau asisten kode) saat membaca, merancang, memecah, atau memperbarui kode pada repositori **`TargetedScripts/my`**.

- **Target Sistem:** Portal gereja dan pelayanan **IFGF Palmerston North** (`my.ifgfpalmy.org`) di atas **GitHub Pages** dan **Firebase (`myifgfpalmy` — Auth & Cloud Firestore)**.
- **Zona Waktu & Mata Uang:** Selalu gunakan `Pacific/Auckland` (`APP_TIMEZONE`) dan `NZD` (`APP_CURRENCY`).
- **Format Tanggal:** Tampilan tanggal ke pengguna selalu `dd/mm/yyyy`; penyimpanan internal / kunci filter menggunakan ISO (`YYYY-MM-DD` atau `YYYY-MM`).
- **Bahasa:** Komentar header, penjelasan teknis, dan dokumentasi ditulis dalam **Bahasa Indonesia**; label, tombol, pesan status, dan teks antarmuka UI ditulis dalam **Bahasa Inggris**.

---

## 2. Aturan Utama Sebelum Mengubah Kode
1. **Baca Konteks Terkait Dulu:** Periksa file target, pemanggil/import terkait, `SKILLS.md`, serta `docs/PRD.md` dan `docs/architecture.md` sebelum menulis atau mengedit kode.
2. **Jaga Batas Ukuran Modul:** Setiap file JavaScript maksimal **200 baris aktif** (di luar komentar header/penjelasan). Jika sebuah modul melebihi batas atau menggabungkan terlalu banyak tanggung jawab, pecah menjadi sub-modul terfokus.
3. **Pertahankan Kontrak Lintas-Modul:** Jangan mengubah nama *export*, ID elemen DOM yang dipakai bersama, struktur state panel, atau nama field Firestore tanpa memperbarui seluruh file yang bergantung padanya.
4. **Cegah Duplikasi Listener & Loop Render:**
   - Gunakan guard idempoten (`state.bound = true` atau flag serupa) saat memasang *event listener*.
   - Hindari memicu query Firestore berulang di dalam fungsi *render* UI.
   - Sanitasi seluruh nilai dinamis sebelum dimasukkan ke HTML (`esc()`).

---

## 3. Aturan Efisiensi Kuota Firestore (Spark Plan)
Aplikasi berjalan pada kuota harian terbatas sehingga setiap query harus hemat *reads*:
- **Multi-Tab Cache (`js/firebase-config.js`):** Gunakan `persistentLocalCache` dengan `persistentMultipleTabManager()` dan sediakan *fallback* aman ke `getFirestore()` jika mode Incognito/Safari Private membatasi penyimpanan lokal.
- **Daily Reflections:** Muat awal hanya jendela **4 hari** (`Today` s/d `Today + 3` waktu `Pacific/Auckland`), ambil marker tanggal terbaru dengan `limit(1)` untuk badge `Available up to`, dan muat data penuh *on-demand* saat filter/pencarian dipakai.
- **Weekly Themes Guideline:** Default filter di **`CURRENT_NEXT_2_MONTHS`** (`where("month_key", "in", [currentMonth, nextMonth])` berdasarkan kalender `Pacific/Auckland`), dengan badge `Available up to` (`limit(1)`) dan pemuatan bulan lain secara *on-demand*.
- **Monthly Themes:** Render dalam tata letak *full-width* (`col-span-full`) dan gunakan pop-up modal (`#modal-curr-monthly-edit`) untuk proses edit/tambah.

---

## 4. Aturan Keamanan & Autentikasi
- **Alur Akun Baru (`js/auth.js`, `js/main.js`, `js/ui/self-register-disciple.js`):** Jika pengguna berhasil login tetapi tidak ditemukan di koleksi `disciples` (`lookupError == null`), buka modal **Complete Your Disciple Profile** dengan `email` terkunci (`readonly`) sesuai akun login, batasi maksimal **3 percobaan simpan per sesi** (`sessionStorage`), kunci tombol saat `isSubmitting`, dan set nilai awal aman (`system_role: "member"`, `status: "Active"`, `dj_traffic_light: "red"`, `pastoral_notes: ""`).
- **Error Lookup vs Belum Terdaftar:** Jangan memunculkan form registrasi baru jika terjadi error izin/jaringan (`lookupError`).
- **Firestore Security Rules v2:** Hormati aturan akses koleksi publik (`read: if true`), pembatasan pembuatan/perubahan `disciples`, larangan `delete` permanen (`allow delete: if false` — *soft delete* saja), dan sifat *append-only* pada `audit_logs`.

---

## 5. Format Output Saat Memberikan Kode
- Sertakan header komentar berbahasa Indonesia di awal file JS (mencantumkan *Nama Script*, *File Terkoneksi / Dipakai*, dan *Tujuan Script*).
- Berikan kode penuh yang siap ditempel (*copy-pasteable*) tanpa potongan placeholder tersembunyi untuk file yang diperbarui.
- Setelah pembaruan JS/UI, ingatkan perlunya **Hard Reload (`Ctrl + Shift + R`)** atau uji **Incognito** agar cache browser/IndexedDB tidak menyembunyikan perubahan.
