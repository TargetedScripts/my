/**
 * Nama Script: js/ui/public-portal-fallback.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js dan js/ui/public-portal-view.js
 * Tujuan Script: Merender 5 bagian Church Portal termasuk Today's Reflection dengan fitur Read full (baca penuh & tautan website) serta format tanggal dd/mm/yyyy.
 */

const TODAY_REFLECTION = {
  dateIso: "2026-11-30",
  passages: "Kejadian 41:57 & Mazmur 97:10 (TB)",
  title: "Sanctuary of Influence for the Nations",
  excerpt:
    'Kejadian 41:57 (TB) "Juga dari seluruh bumi datanglah orang ke Mesir untuk membeli gandum dari Yusuf, sebab kelaparan itu sangat hebat di seluruh bumi." Mazmur 97:10 (TB) "Hai orang-orang yang mengasihi TUHAN, bencilah kejahatan! Ia, yang memelihara jiwa orang-ora...',
  fullText:
    'Kejadian 41:57 (TB) "Juga dari seluruh bumi datanglah orang ke Mesir untuk membeli gandum dari Yusuf, sebab kelaparan itu sangat hebat di seluruh bumi."\n\nMazmur 97:10 (TB) "Hai orang-orang yang mengasihi TUHAN, bencilah kejahatan! Ia, yang memelihara jiwa orang-orang yang dikasihi-Nya, melepaskan mereka dari tangan orang-orang fasik."\n\nKetika kelaparan melanda di sekitar, integritas dan kesiapan rohani menjadikan umat Tuhan sebagai tempat pemulihan dan berkat bagi banyak orang.',
  websiteUrl: "https://ifgfpalmy.org/daily-devotion/"
};

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatDateDdMmYyyy(input) {
  const raw = String(input || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  return raw;
}

function ensureReflectionModal() {
  if (document.getElementById("modal-reflection-full")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div id="modal-reflection-full" class="hidden fixed inset-0 bg-slate-900/75 flex items-center justify-center p-4 z-50">
      <div class="w-full max-w-lg bg-white rounded-2xl shadow-xl p-6 relative text-slate-900 space-y-3 max-h-[85vh] overflow-y-auto">
        <button type="button" id="btn-close-reflection" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-sm font-bold">✕</button>
        <div class="flex items-center justify-between gap-2 pr-6">
          <span class="text-xs font-bold text-amber-800">${escapeHtml(TODAY_REFLECTION.passages)}</span>
          <span class="font-mono text-[11px] px-2 py-0.5 rounded bg-amber-300 text-slate-950 font-bold">${escapeHtml(formatDateDdMmYyyy(TODAY_REFLECTION.dateIso))}</span>
        </div>
        <h3 class="text-lg font-extrabold text-slate-900">${escapeHtml(TODAY_REFLECTION.title)}</h3>
        <div class="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">${escapeHtml(TODAY_REFLECTION.fullText)}</div>
        <div class="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
          <a href="${escapeHtml(TODAY_REFLECTION.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-700 hover:underline">Open on ifgfpalmy.org ↗</a>
          <button type="button" id="btn-done-reflection" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">Close</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap.firstElementChild);
  const closeModal = () => document.getElementById("modal-reflection-full")?.classList.add("hidden");
  document.getElementById("btn-close-reflection")?.addEventListener("click", closeModal);
  document.getElementById("btn-done-reflection")?.addEventListener("click", closeModal);
}

function bindReflectionReadMore() {
  ensureReflectionModal();
  const btnRead = document.getElementById("btn-read-full-reflection");
  if (btnRead && btnRead.dataset.bound !== "1") {
    btnRead.dataset.bound = "1";
    // Buka modal baca penuh saat tautan Read full diklik agar bisa dibaca langsung tanpa meninggalkan portal
    btnRead.addEventListener("click", (e) => {
      e.preventDefault();
      document.getElementById("modal-reflection-full")?.classList.remove("hidden");
    });
  }
}

function renderTopChurchBanner(bannerEl) {
  bannerEl.className =
    "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl shadow-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4";
  bannerEl.innerHTML = `
    <div class="space-y-1.5">
      <div class="flex flex-wrap items-center gap-2">
        <span class="px-2.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider rounded-full">IFGF PALMERSTON NORTH</span>
        <span class="px-2.5 py-0.5 bg-white/10 text-slate-200 text-[11px] font-semibold rounded-full">Sunday • 4:30 PM</span>
      </div>
      <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">Church Portal &amp; Internal Hub</h2>
      <p class="text-xs sm:text-sm text-slate-300">27 Matipo St, Palmerston North, New Zealand</p>
    </div>
    <div class="flex flex-wrap items-center gap-2.5">
      <a href="https://ifgfpalmy.org" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition">Public Website (ifgfpalmy.org) ↗</a>
      <button type="button" id="btn-church-info" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition">Church Info</button>
    </div>
  `;
}

function renderDjClassesGrid(djEl) {
  const classes = [
    { badge: "DJ: Grow", status: "OPEN", title: "Grow 4 Dec 2026", facilitator: "Tedy Sutedja", meta: "Prereq: COME • Chapters: 0/0 • Enrolled: 2", reg: "27/11/2026 → 03/12/2026" },
    { badge: "DJ: Come", status: "OPEN", title: "Come 21 Jan 2027", facilitator: "Tedy Sutedja", meta: "Prereq: None • Chapters: 0/0 • Enrolled: 0", reg: "27/11/2026 → 20/01/2027" }
  ];
  djEl.innerHTML = `
    <div class="flex items-center justify-between">
      <div><h3 class="font-bold text-sm text-slate-900">Discipleship Journey (DJ) Classes</h3><p class="text-[11px] text-slate-500">Sequential path: COME → GROW → SERVE → LEAD</p></div>
      <span class="text-[11px] text-slate-500">${classes.length} visible</span>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${classes.map((c) => `
        <div class="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold text-[10px]">${escapeHtml(c.badge)}</span>
            <span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[10px]">${escapeHtml(c.status)}</span>
          </div>
          <h4 class="font-bold text-sm text-slate-900">${escapeHtml(c.title)}</h4>
          <p class="text-slate-600">Facilitator: <strong>${escapeHtml(c.facilitator)}</strong></p>
          <p class="text-slate-500">${escapeHtml(c.meta)}</p>
          <p class="font-mono text-[10px] text-slate-400">Reg: ${escapeHtml(c.reg)}</p>
          <button type="button" class="mt-1 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">Enroll Class</button>
        </div>
      `).join("")}
    </div>
  `;
}

export function renderFallbackChurchPortal() {
  const bannerEl = document.getElementById("public-monthly-banner");
  const detailEl = document.getElementById("public-compass-detail");
  const djEl = document.getElementById("public-dj-classes-section");
  const servicesEl = document.getElementById("public-upcoming-services");
  const devotionsEl = document.getElementById("public-devotions-list");
  const mediaEl = document.getElementById("public-media-list");

  if (bannerEl) renderTopChurchBanner(bannerEl);
  if (detailEl) {
    detailEl.innerHTML = `
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2 text-xs">
        <div class="flex items-center justify-between"><h3 class="font-bold text-sm text-slate-900">Announcement Board</h3><span class="text-slate-500">1 active</span></div>
        <div class="p-3.5 rounded-xl border border-amber-300 bg-amber-50/40 space-y-1">
          <div class="flex items-center gap-2 text-[10px] font-bold">
            <span class="px-2 py-0.5 rounded bg-amber-300 text-slate-950">PINNED</span>
            <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700">General</span>
            <span class="font-mono text-slate-500">${escapeHtml(formatDateDdMmYyyy("2026-11-26"))}</span>
          </div>
          <h4 class="font-bold text-sm text-slate-900">Appreciation Night</h4>
          <p class="text-slate-600">Appreciation night schedule &amp; updates for IFGF Palmerston North.</p>
        </div>
      </div>
    `;
  }
  if (djEl) renderDjClassesGrid(djEl);
  if (servicesEl) {
    servicesEl.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(formatDateDdMmYyyy("2026-12-06"))} • 4:30 PM</span>
          <span class="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[11px]">Ps. Simon Luhur</span>
        </div>
        <h4 class="font-bold text-sm text-slate-900">Negeri Mesir Lapar, Tetapi Rumahku Penuh</h4>
        <p class="text-slate-500">Kejadian 41:53–57 • Kejadian 41:54–55</p>
      </div>
    `;
  }
  if (devotionsEl) {
    devotionsEl.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <span class="font-bold text-sm text-slate-900">✨ Today's Reflection</span>
          <span class="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 font-bold">${escapeHtml(formatDateDdMmYyyy(TODAY_REFLECTION.dateIso))}</span>
        </div>
        <p class="text-amber-800 font-semibold">${escapeHtml(TODAY_REFLECTION.passages)}</p>
        <h4 class="font-bold text-sm text-slate-900">${escapeHtml(TODAY_REFLECTION.title)}</h4>
        <p class="text-slate-700 leading-relaxed">${escapeHtml(TODAY_REFLECTION.excerpt)}</p>
        <div class="pt-1 flex items-center justify-between">
          <a id="btn-read-full-reflection" href="${escapeHtml(TODAY_REFLECTION.websiteUrl)}" class="font-semibold text-blue-700 hover:underline">Read full on website ↗</a>
          <span class="text-slate-500">Manage →</span>
        </div>
      </div>
    `;
    bindReflectionReadMore();
  }
  if (mediaEl) {
    mediaEl.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
        <h4 class="font-bold text-sm text-slate-900">Ministry Hub Snapshot</h4>
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="p-2 rounded-lg bg-slate-50 border border-slate-200"><p class="font-bold text-base text-slate-900">23</p><p class="text-[9px] font-bold uppercase text-slate-500">Active Disciples</p></div>
          <div class="p-2 rounded-lg bg-slate-50 border border-slate-200"><p class="font-bold text-base text-slate-900">9</p><p class="text-[9px] font-bold uppercase text-slate-500">Departments</p></div>
          <div class="p-2 rounded-lg bg-slate-50 border border-slate-200"><p class="font-bold text-base text-slate-900">39</p><p class="text-[9px] font-bold uppercase text-slate-500">Ministry Roles</p></div>
        </div>
      </div>
    `;
  }
}
