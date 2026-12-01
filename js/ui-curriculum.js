/**
 * Nama Script: js/ui-curriculum.js
 * File Terkoneksi / Dipakai: Diimpor oleh modul portal/admin; memakai ./firebase-config.js, ./db-content.js, ./curriculum/curriculum-data.js, ./curriculum/curriculum-reflections.js, dan ./curriculum/curriculum-dj-classes.js
 * Tujuan Script: Mengkoordinasikan subtab Curriculum (Monthly Themes, Weekly Guideline, Daily Reflection, DJ Class) secara modular di bawah 200 baris aktif.
 */

import { db } from "./firebase-config.js";
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getDailyReflections } from "./db-content.js";
import { COLLECTION_MONTHLY, COLLECTION_WEEKLY, COLLECTION_DJ_CLASSES, MONTHLY_THEMES_2026, MONTHS_2027, WEEKLY_THEMES_GUIDELINES, seed2027Curriculum, seedNovDec2026WeeklyGuidelines } from "./curriculum/curriculum-data.js";
import { renderDailyReflectionsList, bindReflectionEvents } from "./curriculum/curriculum-reflections.js";
import { renderDJClasses, bindDjClassEvents } from "./curriculum/curriculum-dj-classes.js";

const currState = {
  monthlyItems: [], weeklyItems: [], dailyReflections: [], djClasses: [],
  activeSubtab: "monthly", activeDjClass: "come", editingChapterIdx: null,
  yearFilter: "ALL", weeklyMonthFilter: "ALL", reflectionMonthFilter: "2026-12", reflectionSearch: "", bound: false
};

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
const setStatus = (id, msg, err = false) => { const el = document.getElementById(id); if (el) { el.textContent = msg; el.className = err ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700"; } };

function ensureCurriculumPanelUI() {
  let panel = document.getElementById("panel-curriculum");
  if (!panel) {
    const host = document.getElementById("my-subpanel-embedded-module") || document.getElementById("panel-myportal") || document.body;
    panel = document.createElement("div");
    panel.id = "panel-curriculum";
    panel.className = "space-y-3";
    host.appendChild(panel);
  }
  if (!document.getElementById("curr-monthly-list")) {
    panel.innerHTML = `
      <div class="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
        <button type="button" data-curr-subtab="monthly" class="curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">Monthly Themes</button>
        <button type="button" data-curr-subtab="weekly" class="curr-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold">Weekly Guideline</button>
        <button type="button" data-curr-subtab="daily-reflection" class="curr-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold">📖 Daily Reflection</button>
        <button type="button" data-curr-subtab="dj-class" class="curr-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold">🎓 DJ Class</button>
        <span id="curr-status" class="text-[11px] font-semibold text-emerald-700 ml-auto"></span>
      </div>
      <div id="curr-subpanel-monthly" class="curr-subpanel space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-slate-200 text-xs">
          <div class="flex items-center gap-2"><select id="curr-year-filter" class="px-2.5 py-1.5 border rounded-lg bg-white font-semibold"><option value="ALL">All Years</option><option value="2026">2026</option><option value="2027">2027</option></select><button type="button" id="curr-seed-2026-btn" class="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold">Seed 2026</button><button type="button" id="curr-seed-2027-btn" class="px-3 py-1.5 bg-amber-500 text-slate-950 rounded-lg font-bold">Seed 2027</button><button type="button" id="curr-reset-btn" class="px-2.5 py-1.5 border rounded-lg">Reset</button></div>
        </div>
        <form id="form-curr-monthly" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white p-4 rounded-xl border border-slate-200 text-xs">
          <div class="sm:col-span-3"><h4 id="curr-form-title" class="font-bold text-slate-900">➕ Add / Edit Monthly Theme</h4></div>
          <input id="curr-month-key" required placeholder="YYYY-MM (e.g. 2026-12)" class="px-2.5 py-1.5 border rounded-lg" /><input id="curr-month-name" placeholder="Month Name" class="px-2.5 py-1.5 border rounded-lg" /><input id="curr-phase" placeholder="Phase" class="px-2.5 py-1.5 border rounded-lg" />
          <input id="curr-title" required placeholder="Theme Title" class="sm:col-span-2 px-2.5 py-1.5 border rounded-lg" /><input id="curr-subtitle" placeholder="Subtitle" class="px-2.5 py-1.5 border rounded-lg" />
          <input id="curr-passages" placeholder="Passages" class="px-2.5 py-1.5 border rounded-lg" /><input id="curr-scripture" placeholder="Key Scripture" class="px-2.5 py-1.5 border rounded-lg" /><input id="curr-topic" placeholder="Topic / Pillar" class="px-2.5 py-1.5 border rounded-lg" />
          <input id="curr-keyword" placeholder="Keyword" class="px-2.5 py-1.5 border rounded-lg" /><input id="curr-events" placeholder="Notable Events" class="px-2.5 py-1.5 border rounded-lg" /><input id="curr-preacher-guide" placeholder="Preacher Guide" class="px-2.5 py-1.5 border rounded-lg" />
          <textarea id="curr-synopsis" rows="2" placeholder="Synopsis" class="sm:col-span-3 px-2.5 py-1.5 border rounded-lg"></textarea>
          <div class="sm:col-span-3"><button type="submit" class="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold">💾 Save Monthly Theme</button></div>
        </form>
        <div id="curr-monthly-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
      </div>
      <div id="curr-subpanel-weekly" class="curr-subpanel hidden space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-slate-200 text-xs">
          <div class="flex items-center gap-2"><select id="curr-weekly-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white font-semibold"><option value="ALL">All Months</option><option value="2026-11">2026-11</option><option value="2026-12">2026-12</option><option value="2027-01">2027-01</option></select><button type="button" id="curr-seed-nov-dec-btn" class="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold">Seed Dec 2026</button><button type="button" id="curr-weekly-reset-btn" class="px-2.5 py-1.5 border rounded-lg">Reset</button></div>
          <span id="curr-weekly-status" class="text-[11px] font-semibold text-emerald-700"></span>
        </div>
        <form id="form-curr-weekly" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white p-4 rounded-xl border border-slate-200 text-xs">
          <div class="sm:col-span-3"><h4 id="curr-weekly-form-title" class="font-bold text-slate-900">➕ Add / Edit Weekly Theme Guideline</h4></div>
          <input type="date" id="wk-guide-date" required class="px-2.5 py-1.5 border rounded-lg" /><input id="wk-guide-month" placeholder="YYYY-MM" class="px-2.5 py-1.5 border rounded-lg" /><input id="wk-guide-label" placeholder="Week Label" class="px-2.5 py-1.5 border rounded-lg" />
          <input id="wk-guide-speaker" placeholder="Speaker Guideline" class="px-2.5 py-1.5 border rounded-lg" /><input id="wk-guide-monthly-focus" placeholder="Monthly Focus" class="px-2.5 py-1.5 border rounded-lg" /><input id="wk-guide-flow" placeholder="Flow Position" class="px-2.5 py-1.5 border rounded-lg" />
          <input id="wk-guide-title" required placeholder="Weekly Title" class="px-2.5 py-1.5 border rounded-lg" /><input id="wk-guide-verse" placeholder="Key Verse" class="px-2.5 py-1.5 border rounded-lg" /><input id="wk-guide-reading" placeholder="Scripture Reading" class="px-2.5 py-1.5 border rounded-lg" />
          <input id="wk-guide-connection" placeholder="Connection to Monthly" class="sm:col-span-3 px-2.5 py-1.5 border rounded-lg" />
          <textarea id="wk-guide-winning" rows="2" placeholder="Winning Point" class="sm:col-span-3 px-2.5 py-1.5 border rounded-lg"></textarea>
          <div class="sm:col-span-3"><button type="submit" class="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold">💾 Save Weekly Guideline</button></div>
        </form>
        <div id="curr-weekly-list" class="space-y-3"></div>
      </div>
      <div id="curr-subpanel-daily-reflection" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">📖 Daily Reflection Manager</h3><div class="flex items-center gap-2"><button type="button" id="curr-ref-seed-novdec-btn" class="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold">⚡ Seed Nov 20–Dec 31, 2026</button><span id="curr-ref-status" class="text-[11px] font-semibold text-emerald-700"></span></div></div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <form id="form-curr-reflection" class="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div class="flex justify-between"><h4 id="curr-ref-form-title" class="font-bold">➕ Single Entry / Edit Reflection</h4><button type="button" id="curr-ref-reset-btn" class="text-[11px] underline">Reset</button></div>
              <div class="grid grid-cols-2 gap-2"><input type="date" id="curr-ref-date" required class="px-2.5 py-1.5 border rounded-lg bg-white" /><input id="curr-ref-verse" placeholder="Scripture / Verse" class="px-2.5 py-1.5 border rounded-lg bg-white" /></div>
              <input id="curr-ref-title" required placeholder="Title" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
              <textarea id="curr-ref-body" rows="4" required placeholder="Reflection Text" class="w-full px-2.5 py-1.5 border rounded-lg bg-white"></textarea>
              <input id="curr-ref-prayer" placeholder="Prayer (Optional)" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
              <button type="submit" class="px-3.5 py-2 bg-slate-900 text-white rounded-lg font-semibold">💾 Save Daily Reflection</button>
            </form>
            <div class="space-y-2 bg-amber-50/50 p-3.5 rounded-xl border border-amber-200 text-xs">
              <div class="flex justify-between"><h4 class="font-bold">⚡ Bulk Import / Batch Update</h4><button type="button" id="curr-ref-sample-btn" class="text-[11px] font-semibold underline">Isi Contoh</button></div>
              <textarea id="curr-ref-bulk-input" rows="7" placeholder='[{"date":"2026-12-31","title":"...","scripture":"...","reflection":"...","prayer":"..."}]' class="w-full px-2.5 py-2 border border-amber-300 rounded-lg font-mono text-[11px] bg-white"></textarea>
              <div class="flex gap-2"><button type="button" id="curr-ref-bulk-save-btn" class="px-3.5 py-2 bg-amber-500 text-slate-950 font-bold rounded-lg">🚀 Save Bulk</button><button type="button" id="curr-ref-bulk-clear-btn" class="px-3 py-2 bg-white border rounded-lg">Clear</button></div>
            </div>
          </div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2"><h4 class="font-bold text-sm">🔎 Query & Daftar Daily Reflections</h4><div class="flex flex-wrap gap-2 text-xs"><select id="curr-ref-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white font-semibold"><option value="ALL">All</option><option value="2026-11">2026-11</option><option value="2026-12" selected>2026-12</option><option value="2027-01">2027-01</option></select><input type="search" id="curr-ref-search" placeholder="Search..." class="px-2.5 py-1.5 border rounded-lg bg-white w-44" /><button type="button" id="curr-ref-refresh-btn" class="px-3 py-1.5 bg-slate-100 rounded-lg font-semibold">↻ Refresh</button></div></div>
          <div id="curr-ref-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        </div>
      </div>
      <div id="curr-subpanel-dj-class" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="font-bold text-sm">🎓 Discipleship Journey (DJ) Classes</h3><p class="text-[11px] text-slate-500">Come, Grow, Serve, Lead</p></div><div class="flex items-center gap-2"><button type="button" id="curr-dj-seed-btn" class="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">⚡ Seed Default 4 DJ Classes</button><span id="curr-dj-status" class="text-[11px] font-semibold text-emerald-700"></span></div></div>
          <div id="curr-dj-class-tabs" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5"></div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="lg:col-span-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3"><div class="border-b border-slate-100 pb-2"><span id="curr-dj-active-badge" class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">CLASS</span><span id="curr-dj-chapter-count" class="ml-2 text-[11px] text-slate-500"></span><h4 id="curr-dj-active-title" class="font-bold text-base mt-1"></h4><p id="curr-dj-active-tagline" class="text-xs text-amber-800"></p><p id="curr-dj-active-desc" class="text-xs text-slate-600"></p></div><div id="curr-dj-chapters-list" class="space-y-2"></div></div>
          <form id="form-curr-dj-chapter" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs h-fit"><div class="flex justify-between"><h4 id="curr-dj-form-title" class="font-bold">➕ Add / Edit Chapter</h4><button type="button" id="curr-dj-chapter-reset-btn" class="text-[11px] underline">Reset</button></div><div class="grid grid-cols-2 gap-2"><input type="number" min="1" id="curr-dj-chap-no" required placeholder="Bab No." class="px-2.5 py-1.5 border rounded-lg" /><input id="curr-dj-chap-page" placeholder="Hal." class="px-2.5 py-1.5 border rounded-lg" /></div><input id="curr-dj-chap-title" required placeholder="Chapter Name" class="w-full px-2.5 py-1.5 border rounded-lg" /><textarea id="curr-dj-chap-summary" rows="2" placeholder="Summary" class="w-full px-2.5 py-1.5 border rounded-lg"></textarea><input id="curr-dj-chap-notes" placeholder="Notes / Verse" class="w-full px-2.5 py-1.5 border rounded-lg" /><button type="submit" class="w-full px-3.5 py-2 bg-slate-900 text-white rounded-lg font-semibold">💾 Save Chapter</button></form>
        </div>
      </div>`;
  }
}

function switchCurrSubtab(subtab) {
  ensureCurriculumPanelUI();
  const target = subtab || "monthly";
  currState.activeSubtab = target;
  document.querySelectorAll(".curr-subtab").forEach(btn => {
    const active = btn.dataset.currSubtab === target;
    btn.className = active ? "curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold" : "curr-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  });
  document.querySelectorAll(".curr-subpanel").forEach(p => p.classList.toggle("hidden", p.id !== `curr-subpanel-${target}`));
}

const getMonthlyPool = () => {
  const map = new Map([...MONTHLY_THEMES_2026, ...MONTHS_2027].map(i => [i.month_key, { ...i }]));
  currState.monthlyItems.forEach(i => { const k = i.month_key || i.id; if (k) map.set(k, { ...map.get(k), ...i, month_key: k }); });
  return Array.from(map.values());
};

const getWeeklyPool = () => {
  const map = new Map(WEEKLY_THEMES_GUIDELINES.map(w => [w.service_date, { ...w }]));
  currState.weeklyItems.forEach(w => { const k = w.service_date || w.id; if (k) map.set(k, { ...map.get(k), ...w, service_date: k }); });
  return Array.from(map.values()).sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
};

function renderMonthlyThemes() {
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl) return;
  const yr = document.getElementById("curr-year-filter")?.value || currState.yearFilter || "ALL";
  currState.yearFilter = yr;
  const items = getMonthlyPool().filter(i => yr === "ALL" || String(i.month_key || i.id || "").startsWith(`${yr}-`)).sort((a, b) => String(a.month_key || "").localeCompare(String(b.month_key || "")));
  listEl.innerHTML = items.length ? items.map(item => {
    const k = item.month_key || item.id || "";
    return `<div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-1.5 flex-wrap"><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(k)}</span>${item.phase ? `<span class="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">${esc(item.phase)}</span>` : ""}</div><div class="flex gap-2"><button type="button" data-curr-action="edit-monthly" data-curr-key="${esc(k)}" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" data-curr-action="delete-monthly" data-curr-key="${esc(k)}" class="text-red-600 hover:underline font-semibold">Delete</button></div></div><h4 class="font-bold text-sm text-slate-900">${esc(item.title || "")}</h4>${item.subtitle ? `<p class="text-[11px] font-medium text-slate-700">${esc(item.subtitle)}</p>` : ""}${item.passages || item.scripture ? `<p class="text-[11px] text-amber-800 font-semibold">📖 ${esc(item.passages || "")}${item.scripture && item.scripture !== item.passages ? ` • ${esc(item.scripture)}` : ""}</p>` : ""}${item.synopsis ? `<p class="text-slate-600 leading-relaxed">${esc(item.synopsis)}</p>` : ""}${item.preacher_guide ? `<p class="text-[11px] text-slate-700 bg-slate-50 border rounded-lg px-2.5 py-1.5"><strong>Guideline:</strong> ${esc(item.preacher_guide)}</p>` : ""}</div>`;
  }).join("") : `<p class="text-xs text-slate-500 col-span-full">Belum ada tema bulanan.</p>`;
}

function renderWeeklyThemes() {
  const listEl = document.getElementById("curr-weekly-list");
  if (!listEl) return;
  const mf = document.getElementById("curr-weekly-month-filter")?.value || currState.weeklyMonthFilter || "ALL";
  currState.weeklyMonthFilter = mf;
  const items = getWeeklyPool().filter(w => mf === "ALL" || String(w.month_key || "") === mf);
  listEl.innerHTML = items.length ? items.map(w => {
    const k = w.service_date || "";
    const sp = w.speaker_guideline || w.speaker || "";
    return `<div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2 flex-wrap"><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(k)}</span><span class="font-bold text-slate-800">${esc(w.week_label || "")}</span>${sp ? `<span class="px-2 py-0.5 bg-blue-50 text-blue-800 rounded text-[10px] font-semibold">🎙️ ${esc(sp)}</span>` : ""}</div><div class="flex gap-2"><button type="button" data-curr-action="edit-weekly" data-curr-key="${esc(k)}" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" data-curr-action="delete-weekly" data-curr-key="${esc(k)}" class="text-red-600 hover:underline font-semibold">Delete</button></div></div><h4 class="font-bold text-sm text-slate-900">${esc(w.title || "")}</h4>${w.scripture_reading ? `<p class="text-[11px] text-amber-800 font-semibold">📖 ${esc(w.scripture_reading)}</p>` : ""}${w.key_verse ? `<p class="text-[11px] italic text-slate-700">${esc(w.key_verse)}</p>` : ""}${w.winning_point ? `<div class="bg-slate-50 border rounded-lg p-2.5 text-[11px] text-slate-700">${esc(w.winning_point)}</div>` : ""}</div>`;
  }).join("") : `<p class="text-xs text-slate-500">Belum ada tema mingguan.</p>`;
}

export async function refreshCurriculumData() {
  ensureCurriculumPanelUI();
  try {
    const [mSnap, wSnap, refList, djSnap] = await Promise.all([
      getDocs(collection(db, COLLECTION_MONTHLY)).catch(() => null),
      getDocs(collection(db, COLLECTION_WEEKLY)).catch(() => null),
      getDailyReflections().catch(() => []),
      getDocs(collection(db, COLLECTION_DJ_CLASSES)).catch(() => null)
    ]);
    if (mSnap) currState.monthlyItems = mSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (wSnap) currState.weeklyItems = wSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (djSnap) currState.djClasses = djSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    currState.dailyReflections = refList.map(item => {
      const dateKey = String(item.reflection_date || item.devotion_date || item.id || "").slice(0, 10);
      return { id: item.id || dateKey, dateKey, title: item.title || "", scripture: item.scripture || item.verse || "", reflection: item.reflection || item.body || "", prayer: item.prayer || "" };
    });
  } catch (err) { console.warn("Using local curriculum fallback:", err); }
  renderMonthlyThemes(); renderWeeklyThemes(); renderDailyReflectionsList(currState); renderDJClasses(currState);
}

export async function initCurriculumTab() {
  ensureCurriculumPanelUI();
  switchCurrSubtab(currState.activeSubtab);
  if (!currState.bound) {
    currState.bound = true;
    document.getElementById("panel-curriculum")?.addEventListener("click", (e) => { const b = e.target.closest(".curr-subtab"); if (b?.dataset.currSubtab) switchCurrSubtab(b.dataset.currSubtab); });
    document.getElementById("curr-year-filter")?.addEventListener("change", renderMonthlyThemes);
    document.getElementById("curr-weekly-month-filter")?.addEventListener("change", renderWeeklyThemes);
    document.getElementById("curr-seed-2026-btn")?.addEventListener("click", async () => {
      const batch = writeBatch(db);
      MONTHLY_THEMES_2026.forEach(m => batch.set(doc(db, COLLECTION_MONTHLY, m.month_key), { ...m, updated_at: serverTimestamp() }, { merge: true }));
      await batch.commit(); await refreshCurriculumData(); setStatus("curr-status", "12 Monthly Themes 2026 tersimpan!");
    });
    document.getElementById("curr-seed-2027-btn")?.addEventListener("click", async () => { const r = await seed2027Curriculum(); await refreshCurriculumData(); setStatus("curr-status", `Seed 2027 sukses (${r.months} bln, ${r.weeks} mgg)!`); });
    document.getElementById("curr-seed-nov-dec-btn")?.addEventListener("click", async () => { const c = await seedNovDec2026WeeklyGuidelines(); await refreshCurriculumData(); setStatus("curr-weekly-status", `${c} guideline tersimpan!`); });
    document.getElementById("curr-reset-btn")?.addEventListener("click", () => ["curr-month-key", "curr-month-name", "curr-phase", "curr-title", "curr-subtitle", "curr-passages", "curr-scripture", "curr-synopsis", "curr-topic", "curr-keyword", "curr-events", "curr-preacher-guide"].forEach(id => setVal(id, "")));
    document.getElementById("curr-weekly-reset-btn")?.addEventListener("click", () => ["wk-guide-date", "wk-guide-month", "wk-guide-label", "wk-guide-speaker", "wk-guide-monthly-focus", "wk-guide-flow", "wk-guide-title", "wk-guide-verse", "wk-guide-reading", "wk-guide-connection", "wk-guide-winning"].forEach(id => setVal(id, "")));
    document.getElementById("curr-monthly-list")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-curr-action]"); const key = btn?.dataset.currKey || ""; if (!btn || !key) return;
      const item = getMonthlyPool().find(x => (x.month_key || x.id) === key);
      if (btn.dataset.currAction === "edit-monthly" && item) { setText("curr-form-title", `✏️ Edit (${key})`); setVal("curr-month-key", item.month_key || key); setVal("curr-month-name", item.month_name || ""); setVal("curr-phase", item.phase || ""); setVal("curr-title", item.title || ""); setVal("curr-subtitle", item.subtitle || ""); setVal("curr-passages", item.passages || ""); setVal("curr-scripture", item.scripture || ""); setVal("curr-synopsis", item.synopsis || ""); setVal("curr-topic", item.topic || item.pillar || ""); setVal("curr-keyword", item.keyword || ""); setVal("curr-events", item.notable_events || ""); setVal("curr-preacher-guide", item.preacher_guide || ""); }
      else if (btn.dataset.currAction === "delete-monthly" && confirm(`Hapus ${key}?`)) { await deleteDoc(doc(db, COLLECTION_MONTHLY, key)); currState.monthlyItems = currState.monthlyItems.filter(x => (x.month_key || x.id) !== key); renderMonthlyThemes(); }
    });
    document.getElementById("curr-weekly-list")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-curr-action]"); const key = btn?.dataset.currKey || ""; if (!btn || !key) return;
      const item = getWeeklyPool().find(x => (x.service_date || x.id) === key);
      if (btn.dataset.currAction === "edit-weekly" && item) { setText("curr-weekly-form-title", `✏️ Edit (${key})`); setVal("wk-guide-date", item.service_date || key); setVal("wk-guide-month", item.month_key || key.slice(0, 7)); setVal("wk-guide-label", item.week_label || ""); setVal("wk-guide-speaker", item.speaker_guideline || item.speaker || ""); setVal("wk-guide-monthly-focus", item.monthly_focus || ""); setVal("wk-guide-flow", item.flow_position || ""); setVal("wk-guide-title", item.title || ""); setVal("wk-guide-verse", item.key_verse || ""); setVal("wk-guide-reading", item.scripture_reading || ""); setVal("wk-guide-connection", item.connection_to_monthly || ""); setVal("wk-guide-winning", item.winning_point || ""); }
      else if (btn.dataset.currAction === "delete-weekly" && confirm(`Hapus ${key}?`)) { await deleteDoc(doc(db, COLLECTION_WEEKLY, key)); currState.weeklyItems = currState.weeklyItems.filter(x => (x.service_date || x.id) !== key); renderWeeklyThemes(); }
    });
    document.getElementById("form-curr-monthly")?.addEventListener("submit", async (e) => {
      e.preventDefault(); const k = document.getElementById("curr-month-key").value.trim(); if (!k) return; const is27 = k.startsWith("2027-");
      await setDoc(doc(db, COLLECTION_MONTHLY, k), { month_key: k, month_name: document.getElementById("curr-month-name").value.trim(), phase: document.getElementById("curr-phase").value.trim() || (is27 ? "2027 • ALIGN IN PURPOSE" : "2026 • GENESIS"), annual_theme: is27 ? "Align in Purpose" : "Align in Promise", book: is27 ? "Keluaran" : "Genesis", title: document.getElementById("curr-title").value.trim(), subtitle: document.getElementById("curr-subtitle").value.trim(), passages: document.getElementById("curr-passages").value.trim(), scripture: document.getElementById("curr-scripture").value.trim(), synopsis: document.getElementById("curr-synopsis").value.trim(), topic: document.getElementById("curr-topic").value.trim(), keyword: document.getElementById("curr-keyword").value.trim(), notable_events: document.getElementById("curr-events").value.trim(), preacher_guide: document.getElementById("curr-preacher-guide").value.trim(), status: "Published", updated_at: serverTimestamp() }, { merge: true });
      await refreshCurriculumData(); setStatus("curr-status", `Saved ${k}!`);
    });
    document.getElementById("form-curr-weekly")?.addEventListener("submit", async (e) => {
      e.preventDefault(); const d = document.getElementById("wk-guide-date").value.trim(); if (!d) return; const sp = document.getElementById("wk-guide-speaker").value.trim();
      await setDoc(doc(db, COLLECTION_WEEKLY, d), { service_date: d, month_key: document.getElementById("wk-guide-month").value.trim() || d.slice(0, 7), week_label: document.getElementById("wk-guide-label").value.trim(), speaker_guideline: sp, speaker: sp, monthly_focus: document.getElementById("wk-guide-monthly-focus").value.trim(), flow_position: document.getElementById("wk-guide-flow").value.trim(), title: document.getElementById("wk-guide-title").value.trim(), key_verse: document.getElementById("wk-guide-verse").value.trim(), scripture_reading: document.getElementById("wk-guide-reading").value.trim(), connection_to_monthly: document.getElementById("wk-guide-connection").value.trim(), winning_point: document.getElementById("wk-guide-winning").value.trim(), status: "Published", updated_at: serverTimestamp() }, { merge: true });
      await refreshCurriculumData(); setStatus("curr-weekly-status", `Saved ${d}!`);
    });
    bindReflectionEvents(currState, refreshCurriculumData);
    bindDjClassEvents(currState, refreshCurriculumData);
  }
  await refreshCurriculumData();
}
