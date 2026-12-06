/**
 * Nama Script: js/data/curriculum-defaults.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/services/curriculum-service.js dan js/ui/curriculum-tab.js
 * Tujuan Script: Menyimpan data bawaan (default) kelas DJ, tema bulanan 2026 (lengkap), dan re-ekspor data 2027 & mingguan.
 */

export { MONTHS_2027, WEEKLY_THEMES_GUIDELINES } from "./curriculum-schedule-defaults.js";

export const DJ_CLASSES_DEFAULT = [
  {
    class_key: "come", class_name: "Come", order: 1,
    tagline: "Foundation of faith, salvation, covenant, and freedom in Christ",
    description: "Initial Discipleship Journey class building a firm foundation in Christ.",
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
    tagline: "IFGF vision, mission, core DNA/values, and growth in shelter & nurture",
    description: "Next Discipleship Journey class covering identity, vision-mission, core values, and spiritual growth in IFGF.",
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
    tagline: "Relationships, servant heart, volunteers, potential, relevance, and impact",
    description: "Discipleship Journey equipping class for serving through healthy relationships, personal potential, and real impact.",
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
    tagline: "Special invitation, one-to-one evangelism, leading & multiplying iCare, and overcoming challenges",
    description: "Advanced Discipleship Journey class for outreach, leading/multiplying iCare, and handling challenges.",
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
  { month_key: "2026-01", month_name: "January", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Begin with the end in mind", subtitle: "Genesis • Align in Promise", passages: "Gen 1-3", scripture: "Gen 3:14-20", synopsis: "In the midst of pain and suffering caused by the fall, God's promises for His people still stand. Having the promises as the end in mind will get us aligned in the new journey of 2026.", topic: "Resolution", notable_events: "New Year, iDeclare, 21 days of prayer and fasting", keyword: "Planning, Reflection", preacher_guide: "Focus sermons on God's steadfast promises amid the fall and a new year.", status: "Published" },
  { month_key: "2026-02", month_name: "February", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "God who restores", subtitle: "Genesis • Align in Promise", passages: "Gen 6-9", scripture: "Gen 6:9-18", synopsis: "God re-established His covenant with Noah and restored the circumstances for Noah to start again. God does not only keep His promise, He restores the circumstances for His people to walk in the promise.", topic: "Restoration", notable_events: "Chinese New Year", keyword: "Restoration", preacher_guide: "Highlight covenant restoration and circumstances renewed by God for a fresh start.", status: "Published" },
  { month_key: "2026-03", month_name: "March", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Overcoming pride", subtitle: "Genesis • Align in Promise", passages: "Gen 11:1-8", scripture: "Gen 11:6-7", synopsis: "While God calls His people to be fruitful and fill the earth, they chose to gather and build their own name. Pride is the killer of man's potential to operate in the promise of God.", topic: "Humility", notable_events: "", keyword: "Pride", preacher_guide: "Emphasize humility and obedience to God's mandate over self-exaltation.", status: "Published" },
  { month_key: "2026-04", month_name: "April", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Something different", subtitle: "Genesis • Align in Promise", passages: "Gen 12:1-5", scripture: "Gen 12:4-5", synopsis: "As God called Abraham to go from his countrymen, he was willing to be separated completely. Living in God's promise calls for a separation from the world.", topic: "Separated", notable_events: "Good Friday, Easter", keyword: "Separated, Holiness", preacher_guide: "Direct speakers to holiness and stepping out in faith.", status: "Published" },
  { month_key: "2026-05", month_name: "May", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "The fire and the altar", subtitle: "Genesis • Align in Promise", passages: "Gen 12:6-8, Gen 13:14-18, Gen 22", scripture: "Gen 12:7", synopsis: "Whenever God confirms His promises to Abraham, Abraham built an altar of sacrifice. Worship and sacrifices are the evidence of faith towards the promises of God.", topic: "Worship and sacrifice", notable_events: "Ascension Day, Pentecost, Mother's Day", keyword: "Worship, Sacrifice", preacher_guide: "Focus messages on altars of worship and surrender as evidence of faith.", status: "Published" },
  { month_key: "2026-06", month_name: "June", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Building a legacy", subtitle: "Genesis • Align in Promise", passages: "Gen 17", scripture: "Gen 17:7,9", synopsis: "As the God of Abraham, Isaac, and Jacob, God established His promises with Abraham and his generations. The promises are not only to be received, but also to be kept by more than one generation.", topic: "Generations", notable_events: "Father's Day", keyword: "Generations", preacher_guide: "Guide the church toward a multi-generational legacy of faith.", status: "Published" },
  { month_key: "2026-07", month_name: "July", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "In between", subtitle: "Genesis • Align in Promise", passages: "Gen 16,18,21", scripture: "Gen 16:1-2", synopsis: "Conflicts arose when Sarah didn't agree with the waiting season. On the other hand, Abraham stayed active in the waiting season of the promise. The in-between moments are as important as the promise itself.", topic: "Waiting period", notable_events: "", keyword: "Transitions, Seasons", preacher_guide: "Highlight faithfulness and character formation during seasons of waiting.", status: "Published" },
  { month_key: "2026-08", month_name: "August", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "A new well", subtitle: "Genesis • Align in Promise", passages: "Gen 26", scripture: "Gen 26:25", synopsis: "With the agreement to the promise of God, Isaac met the providence of God. Worship and faith precedes providence for the promise.", topic: "Providence", notable_events: "Independence Day", keyword: "Providence", preacher_guide: "Stress that faith and worship precede provision for the promise.", status: "Published" },
  { month_key: "2026-09", month_name: "September", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Equal unequal", subtitle: "Genesis • Align in Promise", passages: "Gen 25,27", scripture: "Gen 25:23", synopsis: "Esau and Jacob have both similar and unique promises from God. The key to be aligned in the promise is to make peace with both of those types of promises.", topic: "Identity", notable_events: "", keyword: "Identity", preacher_guide: "Direct speakers to unique calling without unhealthy comparison.", status: "Published" },
  { month_key: "2026-10", month_name: "October", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Labor and purpose", subtitle: "Genesis • Align in Promise", passages: "Gen 30-31", scripture: "Gen 31:1-3", synopsis: "There are times that God led Jacob to Padan-Aran to be fruitful and there are times that God called Jacob to go back to live in His generational promise. Labor is a means to fulfil the purpose of God.", topic: "Purpose", notable_events: "", keyword: "Mission, Purpose", preacher_guide: "Connect daily labor and seasons of preparation to God's purpose.", status: "Published" },
  { month_key: "2026-11", month_name: "November", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Dreams and visions", subtitle: "Dreams in hard seasons (Joseph in prison)", passages: "Gen 40-41", scripture: "Gen 41:38-39", synopsis: "As Joseph became mature, he did not only understand the meaning of the dream, but also the implication of it. The promise of God becomes reality when dreams and visions are accompanied with implications.", topic: "Dreaming again", notable_events: "", keyword: "Dreaming again", preacher_guide: "Focus on spiritual maturity and practical application of vision.", status: "Published" },
  { month_key: "2026-12", month_name: "December", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Living in abundance", subtitle: "Fruitfulness, not fortunes (Genesis 41:44–57)", passages: "Gen 41:44-57", scripture: "Gen 41:50-52", synopsis: "The promise is fulfilled not only when Joseph was trouble free but when he was also fruitful in the land of his suffering. Abundance speaks of fruitfulness, not fortunes, which is the promise of God since the very beginning.", topic: "Abundance", notable_events: "Christmas, End of Year", keyword: "Abundance", preacher_guide: "Focus on fruitfulness through the process and gratitude at year-end.", status: "Published" }
];
