/*
Nama Script: js/content/content-dom-builders.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-compass-editor.js, js/content/content-services-media.js
Tujuan Script: Menyediakan helper aman DOM, konversi tanggal dd/mm/yyyy untuk tampilan, perpindahan subtab, dan injeksi form/tab konten.
*/

const MONTHS_UPPER = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

export function esc(str = "") {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Konversi YYYY-MM-DD ke dd/mm/yyyy untuk tampilan tanpa mengubah kunci penyimpanan.
export function formatDisplayDate(dateStr = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || "").trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (String(dateStr || "").trim() || "-");
}

export function safeInsertBefore(parent, newNode, refNode) {
  if (!parent || !newNode) return;
  if (refNode && refNode.parentNode === parent) parent.insertBefore(newNode, refNode);
  else parent.appendChild(newNode);
}

export function computeEditorDateLabels(startDateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateStr || "")) return { date_label: "", header_date: "" };
  const [y, m, d] = startDateStr.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(y, m - 1, d + 6));
  const sDay = start.getUTCDate(), sMonth = MONTHS_UPPER[start.getUTCMonth()], sYear = start.getUTCFullYear();
  const eDay = end.getUTCDate(), eMonth = MONTHS_UPPER[end.getUTCMonth()], eYear = end.getUTCFullYear();
  const date_label = sYear !== eYear ? `${sDay} ${sMonth} ${sYear} – ${eDay} ${eMonth} ${eYear}` : sMonth !== eMonth ? `${sDay} ${sMonth} – ${eDay} ${eMonth} ${eYear}` : `${sDay} – ${eDay} ${sMonth} ${sYear}`;
  return { date_label, header_date: `${sDay} ${sMonth} ${sYear}` };
}

export function findRealSubtabBar() {
  return document.querySelector(".content-subtab[data-subtab='weekly'], .content-subtab[data-subtab='monthly'], .content-subtab")?.parentElement || null;
}

export function switchToSubtab(subtabName) {
  document.querySelectorAll(".content-subtab").forEach(b => {
    const active = b.dataset.subtab === subtabName;
    b.classList.toggle("bg-slate-900", active);
    b.classList.toggle("text-white", active);
    b.classList.toggle("bg-slate-100", !active);
    b.classList.toggle("text-slate-700", !active);
  });
  document.querySelectorAll(".content-subpanel").forEach(p => p.classList.toggle("hidden", p.id !== `subpanel-${subtabName}`));
}

export function ensureWeeklyPosterFields() {
  const form = document.getElementById("form-weekly");
  if (!form || document.getElementById("wk-speaker")) return;
  const focusField = document.getElementById("wk-focus")?.parentElement;
  const row = document.createElement("div");
  row.className = "grid grid-cols-1 sm:grid-cols-3 gap-2";
  row.innerHTML = `
    <div><label class="font-semibold text-slate-600">Preacher</label><input type="text" id="wk-speaker" placeholder="Preacher name" class="w-full px-3 py-2 border rounded-lg" /></div>
    <div><label class="font-semibold text-slate-600">Poster Image URL</label><input type="url" id="wk-poster" placeholder="https://.../poster.jpg" class="w-full px-3 py-2 border rounded-lg" /></div>
    <div><label class="font-semibold text-slate-600">YouTube URL</label><input type="url" id="wk-youtube" placeholder="https://youtube.com/watch?v=..." class="w-full px-3 py-2 border rounded-lg" /></div>
  `;
  safeInsertBefore(focusField?.parentElement || form, row, focusField);
  const h3 = form.parentElement?.querySelector("h3");
  if (h3 && !h3.id) h3.id = "modal-weekly-title";
}

export function ensureMonthlyCompassTabUI() {
  const panel = document.getElementById("subpanel-monthly");
  if (!panel || document.getElementById("form-monthly-theme")) return;
  panel.className = "content-subpanel hidden space-y-4";
  panel.innerHTML = `
    <div class="space-y-2.5"><div class="flex items-center justify-between"><h3 class="font-bold text-sm text-slate-900">📚 The Monthly Compass</h3><span id="mt-count-badge" class="text-xs text-slate-500"></span></div><div id="list-monthly-themes" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"></div></div>
    <form id="form-monthly-theme" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2"><h3 id="mt-form-title" class="font-bold text-sm text-slate-900">🧭 Add / Edit Monthly Compass</h3><div class="flex items-center gap-2"><button type="button" id="btn-gen-compass-from-curr" class="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded-lg text-[11px]">✨ Pull from Curriculum</button><button type="button" id="btn-reset-monthly-theme" class="text-[11px] text-slate-500 hover:underline">Reset</button></div></div>
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <div><label class="font-semibold text-slate-600">Month Key *</label><input type="month" id="mt-key" value="2027-01" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">Phase</label><input type="text" id="mt-phase" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">Scripture</label><input type="text" id="mt-scripture" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">Pillar</label><input type="text" id="mt-pillar" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div><label class="font-semibold text-slate-600">Theme Title *</label><input type="text" id="mt-title" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 font-semibold" /></div>
        <div><label class="font-semibold text-slate-600">Subtitle</label><input type="text" id="mt-subtitle" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      </div>
      <div><label class="font-semibold text-slate-600">Monthly Compass Narrative</label><textarea id="mt-narrative" rows="4" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div><label class="font-semibold text-slate-600">Monthly Reflection</label><textarea id="mt-reflection" rows="2" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea></div>
        <div><label class="font-semibold text-slate-600">Closing</label><input type="text" id="mt-closing" value="God bless you." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      </div>
      <div class="flex items-center justify-between gap-2 pt-1"><button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Monthly Compass</button><span id="mt-status-msg" class="text-[11px] font-semibold text-emerald-700"></span></div>
    </form>
  `;
}

export function ensureEditorsInsightTabUI() {
  const bar = findRealSubtabBar();
  const mediaPanel = document.getElementById("subpanel-media");
  if (!bar || !mediaPanel || document.getElementById("subpanel-editors")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  btn.dataset.subtab = "editors";
  btn.textContent = "✍️ Editor's Insight";
  safeInsertBefore(bar, btn, mediaPanel.parentNode === bar ? mediaPanel : null);

  const panel = document.createElement("div");
  panel.id = "subpanel-editors";
  panel.className = "content-subpanel hidden space-y-4";
  panel.innerHTML = `
    <div class="space-y-2.5"><div class="flex items-center justify-between"><h3 class="font-bold text-sm text-slate-900">📚 Published Editor's Insights</h3><span id="ei-count-badge" class="text-xs text-slate-500"></span></div><div id="list-editors-insights" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div></div>
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">✍️ Add / Edit Editor's Insight</h3><div class="flex flex-wrap items-center gap-2"><select id="ei-source-week" class="px-2 py-1 border rounded-lg text-[11px] bg-slate-50 max-w-[240px]"></select><button type="button" id="btn-gen-editor-from-week" class="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded-lg text-[11px]">✨ Pull from Weekly Curriculum</button><button type="button" id="btn-reset-editor-insight" class="text-[11px] text-slate-500 hover:underline">Reset</button></div></div>
      <input type="hidden" id="ei-edit-id" value="" />
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div><label class="font-semibold text-slate-600">Start Date *</label><input type="date" id="ei-start-date" value="2027-01-03" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">Edition No *</label><input type="text" id="ei-edition-no" value="NO. II.45" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 uppercase" /></div>
        <div><label class="font-semibold text-slate-600">Date Label</label><input type="text" id="ei-date-label" value="3 – 9 JANUARY 2027" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 uppercase" /></div>
        <div><label class="font-semibold text-slate-600">Header Date</label><input type="text" id="ei-header-date" value="3 JANUARY 2027" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 uppercase" /></div>
      </div>
      <div><label class="font-semibold text-slate-600">Weekly Insight Content *</label><textarea id="ei-raw-text" rows="8" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-0.5"></textarea></div>
      <div class="flex flex-wrap items-center gap-2"><button type="button" id="btn-parse-editor-insight" class="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg">⚡ Auto-Parse & Preview</button><button type="button" id="btn-save-editor-insight" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save to Firestore</button><span id="ei-status-msg" class="text-[11px] font-medium text-slate-600"></span></div>
      <div id="ei-parsed-preview" class="hidden p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-[11px]"></div>
    </div>
  `;
  mediaPanel.parentElement?.appendChild(panel);
}

export function ensureDailyReflectionGeneratorUI() {
  const form = document.getElementById("form-devotion");
  if (!form || document.getElementById("dev-source-week")) return;
  const bar = document.createElement("div");
  bar.className = "p-2.5 bg-amber-50/80 border border-amber-200 rounded-lg space-y-2 text-xs mb-2";
  bar.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><span class="font-bold text-amber-950">✨ Pull from Curriculum</span><select id="dev-source-week" class="px-2 py-1 border rounded-lg text-[11px] bg-white max-w-[230px]"></select></div><button type="button" id="btn-gen-reflection-from-week" class="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px]">⚡ Draft Daily Reflection from Curriculum</button>`;
  safeInsertBefore(form, bar, form.firstChild);
}
