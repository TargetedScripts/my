/**
 * Nama Script: js/data/curriculum-defaults.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/services/curriculum-service.js dan js/ui/curriculum-tab.js
 * Tujuan Script: Menyimpan data bawaan (default) kelas DJ, tema bulanan 2026-2027, dan panduan tema mingguan kurikulum.
 */

export const DJ_CLASSES_DEFAULT = [
  {
    class_key: "come",
    class_name: "Come",
    order: 1,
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
    class_key: "grow",
    class_name: "Grow",
    order: 2,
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
    class_key: "serve",
    class_name: "Serve",
    order: 3,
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
    class_key: "lead",
    class_name: "Lead",
    order: 4,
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
  { month_key: "2026-01", month_name: "January", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Begin with the end in mind", subtitle: "Genesis • Align in Promise", passages: "Gen 1-3", scripture: "Gen 3:14-20", synopsis: "In the midst of pain and suffering caused by the fall, God's promises for His people still stand.", topic: "Resolution", notable_events: "New Year, iDeclare, 21 days of prayer and fasting", keyword: "Planning, Reflection", preacher_guide: "Focus sermons on God's steadfast promises amid the fall and a new year.", status: "Published" },
  { month_key: "2026-02", month_name: "February", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "God who restores", subtitle: "Genesis • Align in Promise", passages: "Gen 6-9", scripture: "Gen 6:9-18", synopsis: "God re-established His covenant with Noah and restored the circumstances for Noah to start again.", topic: "Restoration", notable_events: "Chinese New Year", keyword: "Restoration", preacher_guide: "Highlight covenant restoration and circumstances renewed by God for a fresh start.", status: "Published" },
  { month_key: "2026-03", month_name: "March", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Overcoming pride", subtitle: "Genesis • Align in Promise", passages: "Gen 11:1-8", scripture: "Gen 11:6-7", synopsis: "While God calls His people to be fruitful and fill the earth, they chose to gather and build their own name.", topic: "Humility", notable_events: "", keyword: "Pride", preacher_guide: "Emphasize humility and obedience to God's mandate over self-exaltation.", status: "Published" },
  { month_key: "2026-04", month_name: "April", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Something different", subtitle: "Genesis • Align in Promise", passages: "Gen 12:1-5", scripture: "Gen 12:4-5", synopsis: "As God called Abraham to go from his countrymen, he was willing to be separated completely.", topic: "Separated", notable_events: "Good Friday, Easter", keyword: "Separated, Holiness", preacher_guide: "Direct speakers to holiness and stepping out in faith.", status: "Published" },
  { month_key: "2026-05", month_name: "May", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "The fire and the altar", subtitle: "Genesis • Align in Promise", passages: "Gen 12:6-8, Gen 13:14-18, Gen 22", scripture: "Gen 12:7", synopsis: "Whenever God confirms His promises to Abraham, Abraham built an altar of sacrifice.", topic: "Worship and sacrifice", notable_events: "Ascension Day, Pentecost, Mother's Day", keyword: "Worship, Sacrifice", preacher_guide: "Focus messages on altars of worship and surrender as evidence of faith.", status: "Published" },
  { month_key: "2026-06", month_name: "June", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Building a legacy", subtitle: "Genesis • Align in Promise", passages: "Gen 17", scripture: "Gen 17:7,9", synopsis: "God established His promises with Abraham and his generations.", topic: "Generations", notable_events: "Father's Day", keyword: "Generations", preacher_guide: "Guide the church toward a multi-generational legacy of faith.", status: "Published" },
  { month_key: "2026-07", month_name: "July", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "In between", subtitle: "Genesis • Align in Promise", passages: "Gen 16,18,21", scripture: "Gen 16:1-2", synopsis: "The in-between waiting moments are as important as the promise itself.", topic: "Waiting period", notable_events: "", keyword: "Transitions, Seasons", preacher_guide: "Highlight faithfulness and character formation during seasons of waiting.", status: "Published" },
  { month_key: "2026-08", month_name: "August", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "A new well", subtitle: "Genesis • Align in Promise", passages: "Gen 26", scripture: "Gen 26:25", synopsis: "With agreement to God's promise, Isaac met God's providence.", topic: "Providence", notable_events: "Independence Day", keyword: "Providence", preacher_guide: "Stress that faith and worship precede provision for the promise.", status: "Published" },
  { month_key: "2026-09", month_name: "September", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Equal unequal", subtitle: "Genesis • Align in Promise", passages: "Gen 25,27", scripture: "Gen 25:23", synopsis: "Alignment in promise involves making peace with both shared and unique callings.", topic: "Identity", notable_events: "", keyword: "Identity", preacher_guide: "Direct speakers to unique calling without unhealthy comparison.", status: "Published" },
  { month_key: "2026-10", month_name: "October", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Labor and purpose", subtitle: "Genesis • Align in Promise", passages: "Gen 30-31", scripture: "Gen 31:1-3", synopsis: "Labor is a means to fulfil the purpose of God across seasons.", topic: "Purpose", notable_events: "", keyword: "Mission, Purpose", preacher_guide: "Connect daily labor and seasons of preparation to God's purpose.", status: "Published" },
  { month_key: "2026-11", month_name: "November", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Dreams and visions", subtitle: "Dreams in hard seasons (Joseph in prison)", passages: "Gen 40-41", scripture: "Gen 41:38-39", synopsis: "God's promise becomes reality when dreams and visions are accompanied with implications.", topic: "Dreaming again", notable_events: "", keyword: "Dreaming again", preacher_guide: "Focus on spiritual maturity and practical application of vision.", status: "Published" },
  { month_key: "2026-12", month_name: "December", phase: "2026 • GENESIS", annual_theme: "Align in Promise", book: "Genesis", title: "Living in abundance", subtitle: "Fruitfulness, not fortunes (Genesis 41:44–57)", passages: "Gen 41:44-57", scripture: "Gen 41:50-52", synopsis: "Abundance speaks of fruitfulness, not fortunes, even in difficult seasons.", topic: "Abundance", notable_events: "Christmas, End of Year", keyword: "Abundance", preacher_guide: "Focus on fruitfulness through the process and gratitude at year-end.", status: "Published" }
];

export const MONTHS_2027 = [
  { month_key: "2027-01", month_name: "January", phase: "PHASE 1: SEE (Jan–Apr 2027)", title: "GOD SEES OUR CRY", subtitle: "Begin to See God's purpose and vision amid life realities", pillar: "Compassionate Awareness", scripture: "Exodus 1–3", passages: "Exodus 1–3", status: "Scheduled" },
  { month_key: "2027-02", month_name: "February", phase: "PHASE 1: SEE (Jan–Apr 2027)", title: "CALLED BY NAME", subtitle: "Called and sent from the burning bush", pillar: "Identity & Calling", scripture: "Exodus 3–4", passages: "Exodus 3–4", status: "Scheduled" },
  { month_key: "2027-03", month_name: "March", phase: "PHASE 1: SEE (Jan–Apr 2027)", title: "LET MY PEOPLE GO", subtitle: "God's power overcomes every bondage", pillar: "Spiritual Breakthrough", scripture: "Exodus 5–11", passages: "Exodus 5–11", status: "Scheduled" },
  { month_key: "2027-04", month_name: "April", phase: "PHASE 1: SEE (Jan–Apr 2027)", title: "THE PASSOVER LAMB", subtitle: "The blood of the Lamb and true deliverance", pillar: "Redemption in Christ", scripture: "Exodus 12–13", passages: "Exodus 12–13", status: "Scheduled" },
  { month_key: "2027-05", month_name: "May", phase: "PHASE 2: WALK (May–Aug 2027)", title: "CROSSING THE RED SEA", subtitle: "Stepping forward in faith at a dead end", pillar: "Faith in Action", scripture: "Exodus 14–15", passages: "Exodus 14–15", status: "Scheduled" },
  { month_key: "2027-06", month_name: "June", phase: "PHASE 2: WALK (May–Aug 2027)", title: "BREAD FROM HEAVEN", subtitle: "Daily provision from God in the wilderness", pillar: "Daily Dependence", scripture: "Exodus 16–17", passages: "Exodus 16–17", status: "Scheduled" },
  { month_key: "2027-07", month_name: "July", phase: "PHASE 2: WALK (May–Aug 2027)", title: "SHARED LEADERSHIP", subtitle: "Building a mutually supporting community", pillar: "Healthy Community", scripture: "Exodus 18", passages: "Exodus 18", status: "Scheduled" },
  { month_key: "2027-08", month_name: "August", phase: "PHASE 2: WALK (May–Aug 2027)", title: "COVENANT AT SINAI", subtitle: "Living holy lives as a covenant people", pillar: "Obedience & Holiness", scripture: "Exodus 19–24", passages: "Exodus 19–24", status: "Scheduled" },
  { month_key: "2027-09", month_name: "September", phase: "PHASE 3: DWELL (Sep–Dec 2027)", title: "A PLACE TO DWELL", subtitle: "Building a dwelling place for God's presence", pillar: "God's Presence", scripture: "Exodus 25–31", passages: "Exodus 25–31", status: "Scheduled" },
  { month_key: "2027-10", month_name: "October", phase: "PHASE 3: DWELL (Sep–Dec 2027)", title: "GRACE AFTER FAILURE", subtitle: "Restoration and grace beyond the golden calf", pillar: "Restoration & Mercy", scripture: "Exodus 32–34", passages: "Exodus 32–34", status: "Scheduled" },
  { month_key: "2027-11", month_name: "November", phase: "PHASE 3: DWELL (Sep–Dec 2027)", title: "WILLING HEARTS", subtitle: "Giving our best for the work of God", pillar: "Generous Stewardship", scripture: "Exodus 35–39", passages: "Exodus 35–39", status: "Scheduled" },
  { month_key: "2027-12", month_name: "December", phase: "PHASE 3: DWELL (Sep–Dec 2027)", title: "GLORY FILLS THE HOUSE", subtitle: "God's glory filling the tabernacle and our lives", pillar: "Spirit-Filled Mission", scripture: "Exodus 40", passages: "Exodus 40", status: "Scheduled" }
];

export const WEEKLY_THEMES_GUIDELINES = [
  { service_date: "2026-11-01", month_key: "2026-11", week_label: "WEEK 1: 1 NOVEMBER 2026", speaker_guideline: "Wellington", monthly_focus: "Dreams in hard seasons (Joseph in prison)", flow_position: "DELAYED DREAM – God still speaks in dark places", title: "Joseph in Prison: The Dream Still Lives", key_verse: "Genesis 40:5", scripture_reading: "Genesis 40:1-8", connection_to_monthly: "God still speaks through dreams even in dark places.", winning_point: "God still speaks amid heavy study, tiring work, or uncertain seasons; your dream is not dead.", status: "Published" },
  { service_date: "2026-11-08", month_key: "2026-11", week_label: "WEEK 2: 8 NOVEMBER 2026", speaker_guideline: "Sendiron Enumbi", monthly_focus: "Dreams in hard seasons (Joseph in prison)", flow_position: "DO NOT FORGET ME – God never forgets", title: "Two Years That Felt Like Forever", key_verse: "Genesis 40:23", scripture_reading: "Genesis 40:9-23", connection_to_monthly: "People may forget, but God never forgets.", winning_point: "God's timing is never late and prepares one turning point.", status: "Published" },
  { service_date: "2026-11-15", month_key: "2026-11", week_label: "WEEK 3: 15 NOVEMBER 2026", speaker_guideline: "Tedy Sutedja", monthly_focus: "Dreams in hard seasons (Joseph in prison)", flow_position: "GOD STILL SPEAKS – God's timing is never late", title: "Pharaoh's Dream: From Prison to Palace", key_verse: "Genesis 41:16", scripture_reading: "Genesis 41:1-16", connection_to_monthly: "God's timing is never late.", winning_point: "God works in His own timing; you are never too late.", status: "Published" },
  { service_date: "2026-11-22", month_key: "2026-11", week_label: "WEEK 4: 22 NOVEMBER 2026", speaker_guideline: "Tikva Mooy", monthly_focus: "Dreams in hard seasons (Joseph in prison)", flow_position: "FROM PRISON TO PALACE – Suffering leads to calling", title: "Egyptian Garments: Life Changed Overnight", key_verse: "Genesis 41:41", scripture_reading: "Genesis 41:37-44", connection_to_monthly: "Hardship is not the end but preparation for calling.", winning_point: "God lifts His people in His appointed season.", status: "Published" },
  { service_date: "2026-11-29", month_key: "2026-11", week_label: "WEEK 5: 29 NOVEMBER 2026", speaker_guideline: "Tedy Sutedja", monthly_focus: "Dreams in hard seasons (Joseph in prison)", flow_position: "STEWARDING ABUNDANCE – God's dream blesses many", title: "Seven Years of Plenty, Seven Years of Famine", key_verse: "Genesis 41:35", scripture_reading: "Genesis 41:45-57", connection_to_monthly: "God's dream saves and blesses many.", winning_point: "God blesses us so we can steward abundance for others.", status: "Published" },
  { service_date: "2026-12-06", month_key: "2026-12", week_label: "WEEK 1: 6 DECEMBER 2026", speaker_guideline: "Ps. Simon Luhur (Wellington)", monthly_focus: "Living in abundance — Fruitfulness, not fortunes", flow_position: "WEEK 1 – True abundance is fruitfulness, not fortunes", title: "Fruitful in the Land of Affliction (Manasseh & Ephraim)", key_verse: "Genesis 41:51–52", scripture_reading: "Genesis 41:50–52", connection_to_monthly: "Highlights fruitfulness over fortunes in hard seasons.", winning_point: "God heals past pain and makes us fruitful even in hardship.", status: "Published" },
  { service_date: "2026-12-13", month_key: "2026-12", week_label: "WEEK 2: 13 DECEMBER 2026", speaker_guideline: "Sendiron Enumby", monthly_focus: "Living in abundance — Fruitfulness, not fortunes", flow_position: "WEEK 2 – Opening the storehouse for others", title: "Open Hands (Opening the Storehouse)", key_verse: "Genesis 41:56a", scripture_reading: "Genesis 41:53–57", connection_to_monthly: "Moves from gathering grain to opening storehouses.", winning_point: "Shared blessing nourishes many lives.", status: "Published" },
  { service_date: "2026-12-20", month_key: "2026-12", week_label: "WEEK 3: 20 DECEMBER 2026 (PRE-CHRISTMAS)", speaker_guideline: "Tikva Mooy", monthly_focus: "Living in abundance — Fruitfulness, not fortunes", flow_position: "WEEK 3 – Palace luxury vs. Bethlehem manger", title: "Abundance in the Manger", key_verse: "John 1:16", scripture_reading: "Luke 2:1–20 & John 1:14–16", connection_to_monthly: "The highest abundance given by God is Christ Himself.", winning_point: "In Christ we have all we truly need.", status: "Published" },
  { service_date: "2026-12-25", month_key: "2026-12", week_label: "WEEK 4: 25 DECEMBER 2026 (CHRISTMAS DAY)", speaker_guideline: "Tedy Sutedja", monthly_focus: "Living in abundance — Fruitfulness, not fortunes", flow_position: "WEEK 4 – Culmination of Align in Promise", title: "Abundant Grace (Align in Promise)", key_verse: "2 Corinthians 8:9 / John 1:14", scripture_reading: "John 1:14–18", connection_to_monthly: "God's promise fulfilled in Christ brings abundant grace.", winning_point: "Christmas calls us to share Christ's grace with our community.", status: "Published" }
];
