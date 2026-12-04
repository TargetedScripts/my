/*
Nama Script: js/disciples-seed-data.js
File Terkoneksi / Dipakai: js/data/disciples-seed-part1.js, js/data/disciples-seed-part2.js, js/tools/sync-merged-disciples.js
Tujuan Script: Menggabungkan seluruh data seed jemaat terverifikasi (CSV 2026 + daftar jemaat) dan menyediakan helper sinkronisasi ke Firestore.
*/

import { DISCIPLES_SEED_PART1 } from "./data/disciples-seed-part1.js";
import { DISCIPLES_SEED_PART2 } from "./data/disciples-seed-part2.js";

export const RAW_DISCIPLES_LIST = [
  ...DISCIPLES_SEED_PART1,
  ...DISCIPLES_SEED_PART2
];
