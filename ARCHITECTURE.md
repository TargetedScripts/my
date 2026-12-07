# System Architecture Documentation — `my` Repository (`my.ifgfpalmy.org`)

## 1. Ringkasan Arsitektur Sistem
Portal **MyIFGFPalmy** (`my.ifgfpalmy.org`) adalah aplikasi web berbasis **Vanilla JavaScript (ES6+ Modules)**, **Tailwind CSS**, dan **Firebase (Authentication + Cloud Firestore)** yang digunakan untuk mendukung pelayanan dan administrasi **IFGF Palmerston North, New Zealand** dengan zona waktu lokal **`Pacific/Auckland`**.

Sistem ini membagi antarmuka ke dalam dua area utama:
* **Church Portal (`#panel-public`):** Tampilan publik untuk informasi gereja, pengumuman, tema bulanan/mingguan, renungan harian, serta pendaftaran kelas pemuridan (DJ Class).
* **My Portal (`#member-selfservice-body`):** Area anggota dan pengurus setelah login, terbagi ke dalam sub-tab (`My Profile & Duties`, `Departments & Service Roles`, `Curriculum`, `Media & Services`, `Disciples`, `Church Info`, dan `Announcement Board`).

### Prinsip Desain & Standar Teknis
* **Batas Ukuran File:** Setiap file kode (`.html`, `.js`, `.css`) wajib dijaga **maksimal 200 baris aktif** dengan struktur modular berbasis tanggung jawab tunggal.
* **Lokalisasi & Format:** Format tanggal menggunakan `dd/mm/yyyy` (`Pacific/Auckland`), mata uang default `NZD` bila digunakan, label UI berbahasa Inggris, serta komentar header file dan penjelasan teknis berbahasa Indonesia.
* **Kompatibilitas Skema:** Menjaga kompatibilitas field lama dan baru di Firestore (misalnya `main_topic` dan `topic`, serta `preacher_guideline` dan `winning_point`) agar modul yang sudah berjalan tidak terganggu.

---

## 2. Alur Bootstrapping & Autentikasi (End-to-End Flow)

```text
[index.html]
   │
   ▼
[js/main.js] ──► Memuat portal-sections.js & ui-portal.js
   │           ──► Memasang modal login & mengikat auth.js
   │
   ├──► (Belum Login) ──► initPublicPortal() ──► Render feed publik + syncStickyNavWithToday()
   │
   └──► (Sudah Login) ──► observeAuthState() di [js/auth.js]
                            │
                            ▼
                  resolveFirestoreRoleData(user)
                  (Cek koleksi 'disciples' by email, lalu 'users' by uid)
                            │
                            ▼
                  Menghasilkan profile (role, accessLevel, system_role, permissions, discipleDoc)
                            │
                            ▼
                  initMemberSelfService(profile) di [js/ui-portal.js]
