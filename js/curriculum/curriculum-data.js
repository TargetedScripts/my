/**
 * Nama Script: js/curriculum/curriculum-data.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-curriculum.js dan js/curriculum/curriculum-dj-classes.js; memakai ../firebase-config.js
 * Tujuan Script: Menyimpan data default kurikulum (DJ Classes, Monthly Themes 2026–2027, Weekly Guidelines) dan fungsi seeding Firestore.
 */

import { db } from "../firebase-config.js";
import { doc, serverTimestamp, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const COLLECTION_MONTHLY = "monthly_themes";
export const COLLECTION_WEEKLY = "weekly_insights";
export const COLLECTION_DJ_CLASSES = "dj_classes";

export const DJ_CLASSES_DEFAULT = [
  {
    class_key: "come", class_name: "Come", order: 1,
    tagline: "Fondasi iman, keselamatan, perjanjian, dan kebebasan dalam Kristus",
    description: "Kelas awal perjalanan pemuridan (Discipleship Journey) untuk membangun dasar iman yang kokoh.",
    chapters: [
      { chapter_no: 1, title: "Keselamatan", page: "", summary: "", notes: "" },
      { chapter_no: 2, title: "Keselamatan dan Transformasi Kehidupan", page: "", summary: "", notes: "" },
      { chapter_no: 3, title: "Baptisan Air", page: "", summary: "", notes: "" },
      { chapter_no: 4, title: "Roh Kudus", page: "", summary: "", notes: "" },
      { chapter_no: 5, title: "Setiap Hari Bersama Kristus", page: "", summary: "", notes: "" },
      { chapter_no: 6, title: "Ikatan Perjanjian dalam Gereja Lokal", page: "", summary: "", notes: "" },
      { chapter_no: 7, title: "Karya Salib", page: "", summary: "", notes: "" },
      { chapter_no: 8, title: "Pelayanan Pelepasan", page: "", summary: "", notes: "" }
    ]
  },
  {
    class_key: "grow", class_name: "Grow", order: 2,
    tagline: "Visi, misi, DNA/nilai utama IFGF, dan pertumbuhan dalam tempat perlindungan & pertumbuhan",
    description: "Kelas lanjutan Discipleship Journey untuk memahami identitas, visi-misi, nilai utama, dan pertumbuhan rohani dalam IFGF.",
    chapters: [
      { chapter_no: 1, title: "Pernyataan Misi IFGF", page: "", summary: "", notes: "" },
      { chapter_no: 2, title: "Pernyataan Visi IFGF (1)", page: "", summary: "", notes: "" },
      { chapter_no: 3, title: "Pernyataan Visi IFGF (2)", page: "", summary: "", notes: "" },
      { chapter_no: 4, title: "Dna Dan Nilai-Nilai Utama IFGF", page: "", summary: "", notes: "" },
      { chapter_no: 5, title: "Tempat Perlindungan", page: "", summary: "", notes: "" },
      { chapter_no: 6, title: "Tempat Pertumbuhan", page: "", summary: "", notes: "" }
    ]
  },
  {
    class_key: "serve", class_name: "Serve", order: 3,
    tagline: "Hubungan, hati pelayanan, relawan, potensi, relevansi, dan pelayanan berdampak",
    description: "Kelas pembekalan Discipleship Journey untuk melayani melalui hubungan yang sehat, potensi diri, dan dampak nyata.",
    chapters: [
      { chapter_no: 1, title: "Arti Sebuah Hubungan", page: "4", summary: "", notes: "Hal. 4" },
      { chapter_no: 2, title: "Arti Sebuah Pelayanan", page: "9", summary: "", notes: "Hal. 9" },
      { chapter_no: 3, title: "Keindahan Relawan", page: "15", summary: "", notes: "Hal. 15" },
      { chapter_no: 4, title: "Melayani dengan Potensi Anda", page: "21", summary: "", notes: "Hal. 21" },
      { chapter_no: 5, title: "Melayani Secara Relevan", page: "28", summary: "", notes: "Hal. 28" },
      { chapter_no: 6, title: "Pelayanan yang Membawa Dampak", page: "33", summary: "", notes: "Hal. 33" }
    ]
  },
  {
    class_key: "lead", class_name: "Lead", order: 4,
    tagline: "Undangan istimewa, penginjilan one-to-one, memimpin & memultiplikasi iCare, serta mengatasi tantangan",
    description: "Kelas pendalaman Discipleship Journey untuk menjangkau jiwa, memimpin dan memultiplikasi iCare, serta menghadapi konflik/tantangan.",
    chapters: [
      { chapter_no: 1, title: "Undangan Istimewa", page: "4", summary: "", notes: "Hal. 4" },
      { chapter_no: 2, title: "Penginjilan One To One – 1", page: "10", summary: "", notes: "Hal. 10" },
      { chapter_no: 3, title: "Penginjilan One To One – 2", page: "22", summary: "", notes: "Hal. 22" },
      { chapter_no: 4, title: "Memimpin ICare Anda", page: "26", summary: "", notes: "Hal. 26" },
      { chapter_no: 5, title: "Multiplikasi ICare", page: "36", summary: "", notes: "Hal. 36" },
      { chapter_no: 6, title: "Mengatasi Konflik dan Tantangan Dalam Icare", page: "", summary: "", notes: "" }
    ]
  }
];

export const MONTHLY_THEMES_2026 = [
  { month_key: "2026-01", month_name: "January", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Begin with the end in mind", subtitle: "Genesis • Align in Promise", passages: "Gen 1-3", scripture: "Gen 3:14-20", synopsis: "In the midst of pain and suffering caused by the fall, God's promises for His people still stand. Having the promises as the end in mind will get us aligned in the new journey of 2026.", topic: "Resolution", notable_events: "New Year, iDeclare, 21 days of prayer and fasting", keyword: "Planning, Reflection", preacher_guide: "Arahkan khotbah pada ketetapan janji Tuhan di tengah kejatuhan & awal tahun baru.", status: "Published" },
  { month_key: "2026-02", month_name: "February", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "God who restores", subtitle: "Genesis • Align in Promise", passages: "Gen 6-9", scripture: "Gen 6:9-18", synopsis: "God re-established His covenant with Noah and restored the circumstances for Noah to start again.", topic: "Restoration", notable_events: "Chinese New Year", keyword: "Restoration", preacher_guide: "Soroti pemulihan perjanjian dan keadaan oleh Tuhan untuk memulai kembali.", status: "Published" },
  { month_key: "2026-03", month_name: "March", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Overcoming pride", subtitle: "Genesis • Align in Promise", passages: "Gen 11:1-8", scripture: "Gen 11:6-7", synopsis: "Pride is the killer of man's potential to operate in the promise of God.", topic: "Humility", notable_events: "", keyword: "Pride", preacher_guide: "Tekankan kerendahan hati dan ketaatan pada amanat Tuhan.", status: "Published" },
  { month_key: "2026-04", month_name: "April", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Something different", subtitle: "Genesis • Align in Promise", passages: "Gen 12:1-5", scripture: "Gen 12:4-5", synopsis: "Living in God's promise calls for a separation from the world.", topic: "Separated", notable_events: "Good Friday, Easter", keyword: "Separated, Holiness", preacher_guide: "Arahkan pembicara pada panggilan pengudusan & melangkah keluar dari zona nyaman.", status: "Published" },
  { month_key: "2026-05", month_name: "May", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "The fire and the altar", subtitle: "Genesis • Align in Promise", passages: "Gen 12:6-8, Gen 13:14-18, Gen 22", scripture: "Gen 12:7", synopsis: "Worship and sacrifices are the evidence of faith towards the promises of God.", topic: "Worship and sacrifice", notable_events: "Ascension Day, Pentecost, Mother's Day", keyword: "Worship, Sacrifice", preacher_guide: "Fokuskan khotbah pada mezbah penyembahan dan penyerahan diri.", status: "Published" },
  { month_key: "2026-06", month_name: "June", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Building a legacy", subtitle: "Genesis • Align in Promise", passages: "Gen 17", scripture: "Gen 17:7,9", synopsis: "God's promises are to be kept by more than one generation.", topic: "Generations", notable_events: "Father's Day", keyword: "Generations", preacher_guide: "Arahkan jemaat pada warisan iman lintas generasi.", status: "Published" },
  { month_key: "2026-07", month_name: "July", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "In between", subtitle: "Genesis • Align in Promise", passages: "Gen 16,18,21", scripture: "Gen 16:1-2", synopsis: "The in-between waiting moments are as important as the promise itself.", topic: "Waiting period", notable_events: "", keyword: "Transitions, Seasons", preacher_guide: "Soroti kesetiaan & pembentukan iman selama masa penantian.", status: "Published" },
  { month_key: "2026-08", month_name: "August", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "A new well", subtitle: "Genesis • Align in Promise", passages: "Gen 26", scripture: "Gen 26:25", synopsis: "Worship and faith precede providence for the promise.", topic: "Providence", notable_events: "Independence Day", keyword: "Providence", preacher_guide: "Tekankan bahwa ibadah & kesepakatan mendahului pemeliharaan Tuhan.", status: "Published" },
  { month_key: "2026-09", month_name: "September", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Equal unequal", subtitle: "Genesis • Align in Promise", passages: "Gen 25,27", scripture: "Gen 25:23", synopsis: "Make peace with similar and unique promises from God.", topic: "Identity", notable_events: "", keyword: "Identity", preacher_guide: "Arahkan pembicara pada keunikan panggilan tiap pribadi.", status: "Published" },
  { month_key: "2026-10", month_name: "October", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Labor and purpose", subtitle: "Genesis • Align in Promise", passages: "Gen 30-31", scripture: "Gen 31:1-3", synopsis: "Labor is a means to fulfil the purpose of God.", topic: "Purpose", notable_events: "", keyword: "Mission, Purpose", preacher_guide: "Kaitkan kerja keras harian dengan penggenapan tujuan panggilan Tuhan.", status: "Published" },
  { month_key: "2026-11", month_name: "November", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Dreams and visions", subtitle: "Mimpi di masa sulit (Yusuf di penjara)", passages: "Gen 40-41", scripture: "Gen 41:38-39", synopsis: "God's promise becomes reality when dreams and visions are accompanied with implications.", topic: "Dreaming again", notable_events: "", keyword: "Dreaming again", preacher_guide: "Arahkan khotbah pada kedewasaan rohani & penerapan praktis visi.", status: "Published" },
  { month_key: "2026-12", month_name: "December", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Living in abundance", subtitle: "Fruitfulness, not fortunes (Kejadian 41:44–57)", passages: "Gen 41:44-57", scripture: "Gen 41:50-52", synopsis: "Abundance speaks of fruitfulness, not fortunes, in the land of suffering.", topic: "Abundance", notable_events: "Christmas, End of Year", keyword: "Abundance", preacher_guide: "Fokus pada keberbuahan di tengah proses & ucapan syukur menutup tahun.", status: "Published" }
];

export const MONTHS_2027 = [
  { month_key: "2027-01", month_name: "January", phase: "FASE 1: SEE (Jan–Apr 2027)", title: "GOD SEES OUR CRY", subtitle: "Begin to See", pillar: "Compassionate Awareness", scripture: "Keluaran 1–3", passages: "Keluaran 1–3", status: "Scheduled" },
  { month_key: "2027-02", month_name: "February", phase: "FASE 1: SEE (Jan–Apr 2027)", title: "CALLED BY NAME", subtitle: "Dipanggil & Diutus dari Semak Berduri", pillar: "Identity & Calling", scripture: "Keluaran 3–4", passages: "Keluaran 3–4", status: "Scheduled" },
  { month_key: "2027-03", month_name: "March", phase: "FASE 1: SEE (Jan–Apr 2027)", title: "LET MY PEOPLE GO", subtitle: "Kuasa Tuhan Mengalahkan Setiap Belenggu", pillar: "Spiritual Breakthrough", scripture: "Keluaran 5–11", passages: "Keluaran 5–11", status: "Scheduled" },
  { month_key: "2027-04", month_name: "April", phase: "FASE 1: SEE (Jan–Apr 2027)", title: "THE PASSOVER LAMB", subtitle: "Darah Anak Domba & Pembebasan Sejati", pillar: "Redemption in Christ", scripture: "Keluaran 12–13", passages: "Keluaran 12–13", status: "Scheduled" },
  { month_key: "2027-05", month_name: "May", phase: "FASE 2: WALK (Mei–Agu 2027)", title: "CROSSING THE RED SEA", subtitle: "Melangkah dengan Iman di Tengah Jalan Buntu", pillar: "Faith in Action", scripture: "Keluaran 14–15", passages: "Keluaran 14–15", status: "Scheduled" },
  { month_key: "2027-06", month_name: "June", phase: "FASE 2: WALK (Mei–Agu 2027)", title: "BREAD FROM HEAVEN", subtitle: "Pemeliharaan Tuhan Sehari demi Sehari di Padang Gurun", pillar: "Daily Dependence", scripture: "Keluaran 16–17", passages: "Keluaran 16–17", status: "Scheduled" },
  { month_key: "2027-07", month_name: "July", phase: "FASE 2: WALK (Mei–Agu 2027)", title: "SHARED LEADERSHIP", subtitle: "Membangun Komunitas yang Saling Menopang", pillar: "Healthy Community", scripture: "Keluaran 18", passages: "Keluaran 18", status: "Scheduled" },
  { month_key: "2027-08", month_name: "August", phase: "FASE 2: WALK (Mei–Agu 2027)", title: "COVENANT AT SINAI", subtitle: "Hidup Kudus sebagai Umat Perjanjian", pillar: "Obedience & Holiness", scripture: "Keluaran 19–24", passages: "Keluaran 19–24", status: "Scheduled" },
  { month_key: "2027-09", month_name: "September", phase: "FASE 3: DWELL (Sep–Des 2027)", title: "A PLACE TO DWELL", subtitle: "Membangun Rumah Tempat Tuhan Berdiam", pillar: "God's Presence", scripture: "Keluaran 25–31", passages: "Keluaran 25–31", status: "Scheduled" },
  { month_key: "2027-10", month_name: "October", phase: "FASE 3: DWELL (Sep–Des 2027)", title: "GRACE AFTER FAILURE", subtitle: "Pemulihan & Kasih Karunia di Balik Anak Lembu Emas", pillar: "Restoration & Mercy", scripture: "Keluaran 32–34", passages: "Keluaran 32–34", status: "Scheduled" },
  { month_key: "2027-11", month_name: "November", phase: "FASE 3: DWELL (Sep–Des 2027)", title: "WILLING HEARTS", subtitle: "Memberi yang Terbaik untuk Pekerjaan Tuhan", pillar: "Generous Stewardship", scripture: "Keluaran 35–39", passages: "Keluaran 35–39", status: "Scheduled" },
  { month_key: "2027-12", month_name: "December", phase: "FASE 3: DWELL (Sep–Des 2027)", title: "GLORY FILLS THE HOUSE", subtitle: "Kemuliaan Tuhan Memenuhi Kemah Suci & Hidup Kita", pillar: "Spirit-Filled Mission", scripture: "Keluaran 40", passages: "Keluaran 40", status: "Scheduled" }
];

export const WEEKLY_THEMES_GUIDELINES = [
  { service_date: "2026-12-06", month_key: "2026-12", week_label: "MINGGU 1: 6 DESEMBER 2026", speaker_guideline: "Ps. Simon Luhur (Wellington)", monthly_focus: "Living in abundance — Fruitfulness, not fortunes (Kejadian 41:44-57)", flow_position: "MINGGU 1 – Fruitfulness vs fortunes", title: "Berbuah di Tanah Kesengsaraan (Manasye & Efraim)", key_verse: 'Kejadian 41:51–52', scripture_reading: "Kejadian 41:50–52", connection_to_monthly: "Kelimpahan sejati adalah keberbuahan di tengah kesengsaraan.", winning_point: "Tuhan memulihkan Yusuf dengan memberinya kemampuan berbuah di Mesir.", status: "Published" },
  { service_date: "2026-12-13", month_key: "2026-12", week_label: "MINGGU 2: 13 DESEMBER 2026", speaker_guideline: "Sendiron Enumby", monthly_focus: "Living in abundance — Fruitfulness, not fortunes (Kejadian 41:44-57)", flow_position: "MINGGU 2 – Membuka lumbung", title: "Tangan yang Terbuka (Membuka Lumbung untuk Sesama)", key_verse: 'Kejadian 41:56a', scripture_reading: "Kejadian 41:53–57", connection_to_monthly: "Membuka lumbung untuk menghidupi banyak jiwa.", winning_point: "Berkat yang dibagikan menjadi saluran berkat bagi sesama.", status: "Published" },
  { service_date: "2026-12-20", month_key: "2026-12", week_label: "MINGGU 3: 20 DESEMBER 2026 (PRA-NATAL)", speaker_guideline: "Tikva Mooy", monthly_focus: "Living in abundance — Fruitfulness, not fortunes (Kejadian 41:44-57)", flow_position: "MINGGU 3 (PRA-NATAL)", title: "Kelimpahan dalam Palungan (Kehadiran-Nya yang Memuaskan)", key_verse: 'Yohanes 1:16', scripture_reading: "Lukas 2:1–20 & Yohanes 1:14–16", connection_to_monthly: "Kelimpahan tertinggi adalah pribadi Kristus.", winning_point: "Dalam Kristus kita menerima kasih karunia demi kasih karunia.", status: "Published" },
  { service_date: "2026-12-25", month_key: "2026-12", week_label: "MINGGU 4: 25 DESEMBER 2026 (HARI NATAL)", speaker_guideline: "Tedy Sutedja", monthly_focus: "Living in abundance — Fruitfulness, not fortunes (Kejadian 41:44-57)", flow_position: "MINGGU 4 (HARI NATAL)", title: "Kasih Karunia yang Berlimpah (Align in Promise)", key_verse: 'Yohanes 1:14', scripture_reading: "Yohanes 1:14–18", connection_to_monthly: "Janji Tuhan digenapi dalam Yesus Kristus.", winning_point: "Menjadi saksi dan saluran kasih Kristus bagi keluarga dan kota.", status: "Published" }
];

function getSundaysOf2027() {
  const sundays = [];
  const d = new Date(Date.UTC(2027, 0, 3));
  while (d.getUTCFullYear() === 2027) {
    sundays.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return sundays;
}

export async function seed2027Curriculum() {
  const batch = writeBatch(db);
  const monthMap = Object.fromEntries(MONTHS_2027.map(m => [m.month_key, m]));
  MONTHS_2027.forEach(m => batch.set(doc(db, COLLECTION_MONTHLY, m.month_key), { ...m, updated_at: serverTimestamp() }, { merge: true }));
  const sundays = getSundaysOf2027();
  sundays.forEach((dateStr, idx) => {
    const monthKey = dateStr.slice(0, 7);
    const mInfo = monthMap[monthKey] || MONTHS_2027[0];
    batch.set(doc(db, COLLECTION_WEEKLY, dateStr), {
      service_date: dateStr, month_key: monthKey, week_label: `Week ${idx + 1} • 2027`, speaker_guideline: "",
      monthly_focus: mInfo.subtitle, flow_position: "", title: `${mInfo.title} (Part ${(idx % 4) + 1})`,
      key_verse: mInfo.scripture, scripture_reading: mInfo.scripture, connection_to_monthly: mInfo.subtitle,
      winning_point: "", status: "Scheduled", updated_at: serverTimestamp()
    }, { merge: true });
  });
  await batch.commit();
  return { months: MONTHS_2027.length, weeks: sundays.length };
}

export async function seedNovDec2026WeeklyGuidelines() {
  const batch = writeBatch(db);
  WEEKLY_THEMES_GUIDELINES.forEach(w => batch.set(doc(db, COLLECTION_WEEKLY, w.service_date), { ...w, updated_at: serverTimestamp() }, { merge: true }));
  await batch.commit();
  return WEEKLY_THEMES_GUIDELINES.length;
}
