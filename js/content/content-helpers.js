/*
Nama Script: js/content/content-helpers.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-compass-editor.js, js/content/content-services-media.js
Tujuan Script: Menyediakan helper aman DOM, konversi tanggal dd/mm/yyyy untuk tampilan, perpindahan subtab, dan injeksi UI form/tab modul konten.
*/

const ID_MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
];

export function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Konversi ISO YYYY-MM-DD ke dd/mm/yyyy untuk tampilan tanpa mengubah kunci penyimpanan.
export function formatDisplayDate(dateStr = "") {
  const clean = String(dateStr || "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) return clean || "-";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function safeInsertBefore(parent, newNode, refNode) {
  if (!parent || !newNode) return;
  if (refNode && refNode.parentNode === parent) {
    parent.insertBefore(newNode, refNode);
  } else {
    parent.appendChild(newNode);
  }
}

export function computeEditorDateLabels(startDateStr) {
  if (!startDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(startDateStr)) {
    return { date_label: "", header_date: "" };
  }
  const [y, m, d] = startDateStr.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(y, m - 1, d + 6));

  const sDay = start.getUTCDate();
  const sMonth = ID_MONTHS[start.getUTCMonth()];
  const sYear = start.getUTCFullYear();
  const eDay = end.getUTCDate();
  const eMonth = ID_MONTHS[end.getUTCMonth()];
  const eYear = end.getUTCFullYear();

  const header_date = `${sDay} ${sMonth} ${sYear}`;
  let date_label = `${sDay} – ${eDay} ${sMonth} ${sYear}`;
  if (sYear !== eYear) {
    date_label = `${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}`;
  } else if (sMonth !== eMonth) {
    date_label = `${sDay} ${sMonth} – ${eDay} ${eMonth} ${eYear}`;
  }
  return { date_label, header_date };
}

export function findRealSubtabBar() {
  const anySubtab = document.querySelector(
    ".content-subtab[data-subtab='weekly'], .content-subtab[data-subtab='monthly'], .content-subtab"
  );
  return anySubtab ? anySubtab.parentElement : null;
}

export function switchToSubtab(subtabName) {
  document.querySelectorAll(".content-subtab").forEach(b => {
    const active = b.dataset.subtab === subtabName;
    b.classList.toggle("bg-slate-900", active);
    b.classList.toggle("text-white", active);
    b.classList.toggle("bg-slate-100", !active);
    b.classList.toggle("text-slate-700", !active);
  });
  document.querySelectorAll(".content-subpanel").forEach(p => {
    p.classList.toggle("hidden", p.id !== `subpanel-${subtabName}`);
  });
}

export function ensureWeeklyPosterFields() {
  const form = document.getElementById("form-weekly");
  if (!form || document.getElementById("wk-speaker")) return;

  const focusField = document.getElementById("wk-focus")?.parentElement;
  const targetParent = focusField?.parentElement || form;
  const extraRow = document.createElement("div");
  extraRow.className = "grid grid-cols-1 sm:grid-cols-3 gap-2";
  extraRow.innerHTML = `
    <div>
      <label class="font-semibold text-slate-600">Preacher</label>
      <input type="text" id="wk-speaker" placeholder="Preacher name" class="w-full px-3 py-2 border rounded-lg" />
    </div>
    <div>
      <label class="font-semibold text-slate-600">Poster Image URL</label>
      <input type="url" id="wk-poster" placeholder="https://.../poster.jpg" class="w-full px-3 py-2 border rounded-lg" />
    </div>
    <div>
      <label class="font-semibold text-slate-600">YouTube URL</label>
      <input type="url" id="wk-youtube" placeholder="https://youtube.com/watch?v=..." class="w-full px-3 py-2 border rounded-lg" />
    </div>
  `;
  safeInsertBefore(targetParent, extraRow, focusField);

  const modalHeading = form.parentElement?.querySelector("h3");
  if (modalHeading && !modalHeading.id) modalHeading.id = "modal-weekly-title";
}

export function ensureMonthlyCompassTabUI() {
  const monthlyPanel = document.getElementById("subpanel-monthly");
  if (!monthlyPanel || document.getElementById("form-monthly-theme")) return;

  monthlyPanel.className = "content-subpanel hidden space-y-4";
  monthlyPanel.innerHTML = `
    <div class="space-y-2.5">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-sm text-slate-900">📚 The Monthly Compass</h3>
        <span id="mt-count-badge" class="text-xs text-slate-500"></span>
      </div>
      <div id="list-monthly-themes" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"></div>
    </div>

    <form id="form-monthly-theme" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 id="mt-form-title" class="font-bold text-sm text-slate-900">🧭 Add / Edit Monthly Compass</h3>
        <div class="flex items-center gap-2">
          <button type="button" id="btn-gen-compass-from-curr" class="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded-lg text-[11px]">
            ✨ Pull from Curriculum
          </button>
          <button type="button" id="btn-reset-monthly-theme" class="text-[11px] text-slate-500 hover:underline">Reset</button>
        </div>
      </div>
      <p class="text-[11px] text-slate-500">Pulled from Curriculum or edited/inserted for preachers & web readers.</p>

      <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Month Key *</label>
          <input type="month" id="mt-key" value="2027-01" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Phase</label>
          <input type="text" id="mt-phase" placeholder="Optional" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Scripture</label>
          <input type="text" id="mt-scripture" placeholder="e.g., Exodus 1–2" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Pillar</label>
          <input type="text" id="mt-pillar" placeholder="Optional" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Theme Title *</label>
          <input type="text" id="mt-title" required placeholder="e.g., Begin to See" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 font-semibold" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Subtitle</label>
          <input type="text" id="mt-subtitle" placeholder="Short summary" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
      </div>

      <div>
        <label class="font-semibold text-slate-600">Monthly Compass Narrative</label>
        <textarea id="mt-narrative" rows="4" placeholder="Monthly guide for preachers & internet readers..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Monthly Reflection</label>
          <textarea id="mt-reflection" rows="2" placeholder="Monthly reflection..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea>
        </div>
        <div>
          <label class="font-semibold text-slate-600">Closing</label>
          <input type="text" id="mt-closing" value="God bless you." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
      </div>

      <div class="flex items-center justify-between gap-2 pt-1">
        <button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">
          💾 Save Monthly Compass
        </button>
        <span id="mt-status-msg" class="text-[11px] font-semibold text-emerald-700"></span>
      </div>
    </form>
  `;
}

export function ensureEditorsInsightTabUI() {
  const subtabBar = findRealSubtabBar();
  const mediaPanel = document.getElementById("subpanel-media");
  if (!subtabBar || !mediaPanel || document.getElementById("subpanel-editors")) return;

  const tabBtn = document.createElement("button");
  tabBtn.type = "button";
  tabBtn.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  tabBtn.dataset.subtab = "editors";
  tabBtn.textContent = "✍️ Editor's Insight";
  safeInsertBefore(subtabBar, tabBtn, mediaPanel.parentNode === subtabBar ? mediaPanel : null);

  const panel = document.createElement("div");
  panel.id = "subpanel-editors";
  panel.className = "content-subpanel hidden space-y-4";
  panel.innerHTML = `
    <div class="space-y-2.5">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-sm text-slate-900">📚 Published Editor's Insights</h3>
        <span id="ei-count-badge" class="text-xs text-slate-500"></span>
      </div>
      <div id="list-editors-insights" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
    </div>

    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-bold text-sm text-slate-900">✍️ Add / Edit Editor's Insight (Weekly)</h3>
        <div class="flex flex-wrap items-center gap-2">
          <select id="ei-source-week" class="px-2 py-1 border rounded-lg text-[11px] bg-slate-50 max-w-[240px]"></select>
          <button type="button" id="btn-gen-editor-from-week" class="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded-lg text-[11px]">
            ✨ Pull from Weekly Curriculum
          </button>
          <button type="button" id="btn-reset-editor-insight" class="text-[11px] text-slate-500 hover:underline">Reset</button>
        </div>
      </div>

      <input type="hidden" id="ei-edit-id" value="" />
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Start Date *</label>
          <input type="date" id="ei-start-date" value="2027-01-03" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Edition No *</label>
          <input type="text" id="ei-edition-no" value="NO. II.45" placeholder="NO. II.45" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 uppercase" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Date Label</label>
          <input type="text" id="ei-date-label" value="3 – 9 JANUARY 2027" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 uppercase" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Header Date</label>
          <input type="text" id="ei-header-date" value="3 JANUARY 2027" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 uppercase" />
        </div>
      </div>

      <div>
        <label class="font-semibold text-slate-600">Weekly Insight Content *</label>
        <textarea id="ei-raw-text" rows="10" placeholder="Write/paste weekly insight or click Pull from Weekly Curriculum..." class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-0.5 font-sans leading-relaxed"></textarea>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="btn-parse-editor-insight" class="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg">
          ⚡ Auto-Parse & Preview
        </button>
        <button type="button" id="btn-save-editor-insight" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">
          💾 Save to Firestore
        </button>
        <span id="ei-status-msg" class="text-[11px] font-medium text-slate-600"></span>
      </div>

      <div id="ei-parsed-preview" class="hidden p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-[11px]"></div>
    </div>
  `;
  mediaPanel.parentElement?.appendChild(panel);
}

export function ensureDailyReflectionGeneratorUI() {
  const devForm = document.getElementById("form-devotion");
  if (!devForm || document.getElementById("dev-source-week")) return;

  const helperBar = document.createElement("div");
  helperBar.className = "p-2.5 bg-amber-50/80 border border-amber-200 rounded-lg space-y-2 text-xs mb-2";
  helperBar.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="font-bold text-amber-950">✨ Pull from Curriculum</span>
      <select id="dev-source-week" class="px-2 py-1 border rounded-lg text-[11px] bg-white max-w-[230px]"></select>
    </div>
    <button type="button" id="btn-gen-reflection-from-week" class="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px]">
      ⚡ Draft Daily Reflection from Curriculum
    </button>
  `;
  safeInsertBefore(devForm, helperBar, devForm.firstChild);
}

export function ensureSundayServicesStudioUI() {
  const subtabBar = findRealSubtabBar();
  const mediaPanel = document.getElementById("subpanel-media");
  if (!subtabBar || !mediaPanel || document.getElementById("subpanel-sunday")) return;

  const tabBtn = document.createElement("button");
  tabBtn.type = "button";
  tabBtn.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  tabBtn.dataset.subtab = "sunday";
  tabBtn.textContent = "🎬 Sunday Services";
  subtabBar.appendChild(tabBtn);

  const panel = document.createElement("div");
  panel.id = "subpanel-sunday";
  panel.className = "content-subpanel hidden space-y-4";
  panel.innerHTML = `
    <div class="space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-bold text-sm text-slate-900">🎞️ Published Sunday Services (Cinema Gallery)</h3>
        <div class="flex items-center gap-2">
          <input type="text" id="ss-filter-query" placeholder="Search date, title, preacher..." class="px-2.5 py-1 border rounded-lg text-xs bg-white" />
          <span id="ss-count-badge" class="text-xs text-slate-500"></span>
        </div>
      </div>
      <div id="list-sunday-services" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
    </div>

    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-sm text-slate-900">🎬 Sunday Service Poster & Cinema Data</h3>
        <button type="button" id="btn-reset-sunday-service" class="text-[11px] text-slate-500 hover:underline">New Entry</button>
      </div>
      <form id="form-sunday-service" class="space-y-2.5">
        <input type="hidden" id="ss-edit-id" value="" />
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label class="font-semibold text-slate-600">Service Date *</label>
            <input type="date" id="ss-date" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-600">Preacher *</label>
            <input type="text" id="ss-speaker" required placeholder="e.g., Tikva Mooy" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-600">Service / Series Title *</label>
            <input type="text" id="ss-title" required placeholder="e.g., From Prison To Palace" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label class="font-semibold text-slate-600">Poster Image URL *</label>
            <input type="url" id="ss-poster" required placeholder="https://ifgfpalmy.org/wp-content/uploads/..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-600">YouTube URL (optional)</label>
            <input type="url" id="ss-youtube" placeholder="https://www.youtube.com/live/..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-600">Post URL (optional)</label>
            <input type="url" id="ss-post" placeholder="https://ifgfpalmy.org/2026/..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
        </div>
        <label class="flex items-center gap-2 pt-1 cursor-pointer">
          <input type="checkbox" id="ss-published" checked class="rounded border-slate-300" />
          <span class="font-semibold text-slate-700">Published in Public Gallery</span>
        </label>
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <button type="submit" id="btn-save-sunday-service" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">
            💾 Save Sunday Service
          </button>
          <span id="ss-status-msg" class="text-[11px] font-medium text-slate-600"></span>
        </div>
      </form>
    </div>
  `;
  mediaPanel.parentElement?.appendChild(panel);
}

export function ensureSundayServiceArchiveTabUI() {
  const subtabBar = findRealSubtabBar();
  if (!subtabBar || document.getElementById("subpanel-sunday-archive")) return;

  const tabBtn = document.createElement("button");
  tabBtn.type = "button";
  tabBtn.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  tabBtn.dataset.subtab = "sunday-archive";
  tabBtn.textContent = "🎬 Sunday Service Archive";
  subtabBar.appendChild(tabBtn);

  const panel = document.createElement("div");
  panel.id = "subpanel-sunday-archive";
  panel.className = "content-subpanel hidden space-y-5 text-xs mt-4";
  panel.innerHTML = `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-bold text-sm text-slate-900">🗂️ Sunday Service Archive Inquiry</h3>
          <p class="text-[11px] text-slate-500">Search, edit, or delete saved Sunday services in <code class="font-mono">sunday_services</code>.</p>
        </div>
        <span id="ssa-count-badge" class="text-xs font-semibold text-slate-500"></span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
        <input type="text" id="ssa-search-input" placeholder="Search date, sermon title, preacher, link..." class="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white" />
        <select id="ssa-status-filter" class="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
          <option value="ALL">All Status</option>
          <option value="PUBLISHED">Published Only</option>
          <option value="DRAFT">Draft Only</option>
        </select>
      </div>
      <div id="ssa-archive-list" class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1"></div>
    </div>

    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between gap-2">
        <h3 id="ssa-form-heading" class="font-bold text-sm text-slate-900">➕ Add Sunday Service Archive</h3>
        <button type="button" id="ssa-btn-reset" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs">New Entry</button>
      </div>
      <form id="ssa-archive-form" class="space-y-3">
        <input type="hidden" id="ssa-edit-id" value="" />
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="font-semibold text-slate-700">Service Date *</label>
            <input type="date" id="ssa-date" required class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" />
          </div>
          <div>
            <label class="font-semibold text-slate-700">Sermon Title *</label>
            <input type="text" id="ssa-title" required placeholder="Sermon title" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-semibold" />
          </div>
          <div>
            <label class="font-semibold text-slate-700">Preacher / Speaker *</label>
            <input type="text" id="ssa-speaker" required placeholder="Preacher / speaker name" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="font-semibold text-slate-700">YouTube Link</label>
            <input type="url" id="ssa-youtube" placeholder="https://www.youtube.com/..." class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" />
          </div>
          <div>
            <label class="font-semibold text-slate-700">Post Link</label>
            <input type="url" id="ssa-post" placeholder="https://ifgfpalmy.org/..." class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" />
          </div>
          <div>
            <label class="font-semibold text-slate-700">Poster Image Link *</label>
            <input type="url" id="ssa-poster" required placeholder="https://ifgfpalmy.org/wp-content/uploads/..." class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" />
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" id="ssa-published" checked class="rounded border-slate-300" />
            <span class="font-semibold text-slate-700">Published</span>
          </label>
          <div class="flex items-center gap-3">
            <span id="ssa-status-msg" class="text-xs font-semibold text-emerald-700"></span>
            <button type="submit" id="ssa-btn-save" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Archive</button>
          </div>
        </div>
      </form>
    </div>
  `;
  subtabBar.insertAdjacentElement("afterend", panel);
}

export function ensureSermonArchivesTabUI() {
  const subtabBar = findRealSubtabBar();
  const mediaPanel = document.getElementById("subpanel-media");
  if (!subtabBar || !mediaPanel || document.getElementById("subpanel-sermons")) return;

  const tabBtn = document.createElement("button");
  tabBtn.type = "button";
  tabBtn.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  tabBtn.dataset.subtab = "sermons";
  tabBtn.textContent = "🎙️ Sermon Archives";
  const editorsPanel = document.getElementById("subpanel-editors");
  safeInsertBefore(
    subtabBar,
    tabBtn,
    editorsPanel && editorsPanel.parentNode === subtabBar ? editorsPanel : null
  );

  const panel = document.createElement("div");
  panel.id = "subpanel-sermons";
  panel.className = "content-subpanel hidden grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs";
  panel.innerHTML = `
    <div class="lg:col-span-7 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-bold text-sm text-slate-900">🗂️ Sermon Archives</h3>
        <div class="flex flex-wrap items-center gap-2">
          <select id="sa-type-filter" class="px-2.5 py-1 border rounded-lg text-xs bg-white">
            <option value="ALL">All Tags</option>
            <option value="Sunday Service">Sunday Service</option>
            <option value="Worship Night">Worship Night</option>
            <option value="Prayer & Fasting">Prayer & Fasting</option>
            <option value="Special Service">Special Service</option>
            <option value="iCare / Fellowship">iCare / Fellowship</option>
          </select>
          <input type="text" id="sa-search-query" placeholder="Search date, title, preacher..." class="px-2.5 py-1 border rounded-lg text-xs bg-white" />
          <span id="sa-count-badge" class="text-xs text-slate-500"></span>
        </div>
      </div>
      <div id="list-sermon-archives" class="space-y-2.5"></div>
    </div>

    <div class="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 h-fit">
      <div class="flex items-center justify-between gap-2">
        <h3 id="sa-form-title" class="font-bold text-sm text-slate-900">🎙️ Add / Edit Sermon Archive</h3>
        <button type="button" id="btn-reset-sermon-archive" class="text-[11px] text-slate-500 hover:underline">New</button>
      </div>
      <form id="form-sermon-archive" class="space-y-2.5">
        <input type="hidden" id="sa-edit-id" value="" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label class="font-semibold text-slate-600">Date *</label>
            <input type="date" id="sa-date" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-600">Service Tag *</label>
            <select id="sa-type" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 bg-white">
              <option value="Sunday Service">Sunday Service</option>
              <option value="Worship Night">Worship Night</option>
              <option value="Prayer & Fasting">Prayer & Fasting</option>
              <option value="Special Service">Special Service</option>
              <option value="iCare / Fellowship">iCare / Fellowship</option>
            </select>
          </div>
        </div>
        <div>
          <label class="font-semibold text-slate-600">Sermon Title *</label>
          <input type="text" id="sa-title" required placeholder="Sermon title" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 font-semibold" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label class="font-semibold text-slate-600">Preacher / Speaker *</label>
            <input type="text" id="sa-speaker" required placeholder="Preacher name" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-600">Time (optional)</label>
            <input type="time" id="sa-time" value="10:30" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
          </div>
        </div>
        <div>
          <label class="font-semibold text-slate-600">YouTube URL (optional)</label>
          <input type="url" id="sa-youtube" placeholder="https://www.youtube.com/..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Poster Image URL (optional)</label>
          <input type="url" id="sa-poster" placeholder="https://.../poster.jpg" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Post URL (optional)</label>
          <input type="url" id="sa-post" placeholder="https://ifgfpalmy.org/..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Notes (optional)</label>
          <textarea id="sa-notes" rows="2" placeholder="Optional notes..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea>
        </div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Sermon Archive</button>
          <span id="sa-status-msg" class="text-[11px] font-semibold text-emerald-700"></span>
        </div>
      </form>
    </div>
  `;
  mediaPanel.parentElement?.appendChild(panel);
}
