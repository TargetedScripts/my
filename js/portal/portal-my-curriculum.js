/*
Nama Script: js/portal/portal-my-curriculum.js
File Terkoneksi / Dipakai: ./portal-member-ui.js, ./portal-member-events.js, ../db-portal.js, ../db-content.js, ../curriculum/curriculum-data.js, ../curriculum/curriculum-reflections.js
Tujuan Script: Merender sub-tab Curriculum di dalam My Portal (Monthly Themes, Weekly Themes Guideline, dan Daily Reflection) dengan data dari Firestore.
*/

import * as dbPortal from "../db-portal.js";
import { getDailyReflections, seedNov20toDec31Reflections } from "../db-content.js";
import { getMergedMonthlyThemes, formatDateDDMMYYYY } from "../curriculum/curriculum-data.js";
import { renderDailyReflectionsList, bindReflectionEvents } from "../curriculum/curriculum-reflections.js";

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const currPanelState = {
  monthlyItems: [],
  weeklyItems: [],
  dailyReflections: [],
  activeSubtab: "monthly",
  yearFilter: "ALL",
  weeklyMonthFilter: "ALL",
  reflectionMonthFilter: "2026-12",
  reflectionSearch: "",
  bound: false
};

async function fetchReflectionsForCurriculum() {
  if (typeof dbPortal.getPublicDailyReflections === "function") {
    const items = await dbPortal.getPublicDailyReflections().catch(() => []);
    if (Array.isArray(items) && items.length > 0) return items;
  }
  if (typeof dbPortal.getPublicDailyDevotions === "function") {
    const items = await dbPortal.getPublicDailyDevotions().catch(() => []);
    if (Array.isArray(items) && items.length > 0) return items;
  }
  return await getDailyReflections().catch(() => []);
}

function normalizeReflectionItem(item = {}) {
  const dateKey = String(item.reflection_date || item.devotion_date || item.dateKey || item.id || "").trim();
  return {
    ...item,
    id: item.id || dateKey,
    dateKey
  };
}

function renderMonthlySubtab(state) {
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl) return;
  const yearFilter = document.getElementById("curr-year-filter")?.value || state.yearFilter || "ALL";
  state.yearFilter = yearFilter;

  const items = getMergedMonthlyThemes(state.monthlyItems).filter(item => {
    if (yearFilter === "ALL") return true;
    return String(item.month_key || "").startsWith(yearFilter);
  });

  if (!items.length) {
    listEl.innerHTML = `<div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 col-span-full text-center">No Monthly Themes found for ${esc(yearFilter)}.</div>`;
    return;
  }

  listEl.innerHTML = items.map(m => `
    <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(m.month_key || "")}</span>
        <span class="text-[11px] font-semibold text-slate-500">${esc(m.month_name || "")}</span>
      </div>
      <h5 class="font-bold text-sm text-slate-900">${esc(m.title || "")}</h5>
      ${m.subtitle ? `<p class="text-amber-800 font-medium">${esc(m.subtitle)}</p>` : ""}
      ${m.scripture ? `<p class="text-[11px] text-slate-600">📖 ${esc(m.scripture)}</p>` : ""}
      ${m.synopsis ? `<p class="text-slate-600 leading-relaxed">${esc(m.synopsis)}</p>` : ""}
      ${m.preacher_guideline ? `<p class="text-[11px] text-slate-700 pt-1 border-t border-slate-100">🎤 ${esc(m.preacher_guideline)}</p>` : ""}
    </div>
  `).join("");
}

function renderWeeklySubtab(state) {
  const listEl = document.getElementById("curr-weekly-list");
  if (!listEl) return;
  const monthFilter = document.getElementById("curr-weekly-month-filter")?.value || state.weeklyMonthFilter || "ALL";
  state.weeklyMonthFilter = monthFilter;

  const items = [...(state.weeklyItems || [])]
    .sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")))
    .filter(w => {
      if (monthFilter === "ALL") return true;
      return String(w.month_key || w.service_date || "").startsWith(monthFilter);
    });

  if (!items.length) {
    listEl.innerHTML = `<div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 text-center">No Weekly Themes Guidelines found for ${esc(monthFilter)}.</div>`;
    return;
  }

  listEl.innerHTML = items.map(w => `
    <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(formatDateDDMMYYYY(w.service_date || ""))}</span>
          ${w.speaker ? `<span class="text-[11px] font-semibold text-blue-800">🎙️ ${esc(w.speaker)}</span>` : ""}
        </div>
        <span class="text-[11px] text-slate-500">${esc(w.month_key || String(w.service_date || "").slice(0, 7))}</span>
      </div>
      <h5 class="font-bold text-sm text-slate-900">${esc(w.title || "")}</h5>
      ${w.scripture_reading || w.key_verse ? `<p class="text-[11px] font-medium text-amber-800">📖 ${esc(w.scripture_reading || "")}${w.key_verse ? ` • ${esc(w.key_verse)}` : ""}</p>` : ""}
    </div>
  `).join("");
}

export function getOrCreateMyPortalCurriculumPanel(bodyEl) {
  if (!bodyEl) return null;
  let panel = document.getElementById("myportal-curriculum-subpanel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "myportal-curriculum-subpanel";
    panel.className = "hidden space-y-4";
    panel.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-sm text-slate-900">🎓 Curriculum Hub</h3>
            <p class="text-[11px] text-slate-500">Monthly Themes, Weekly Themes Guideline, and Daily Reflection.</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-curr-subtab="monthly" class="curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">📅 Monthly Themes</button>
            <button type="button" data-curr-subtab="weekly" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">🗓️ Weekly Themes Guideline</button>
            <button type="button" data-curr-subtab="daily-reflection" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">📖 Daily Reflection</button>
          </div>
        </div>
      </div>

      <div id="curr-subpanel-monthly" class="curr-subpanel space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-800">Monthly Themes</span>
          <select id="curr-year-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
            <option value="ALL">All Years</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>
        </div>
        <div id="curr-monthly-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
      </div>

      <div id="curr-subpanel-weekly" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-800">Weekly Themes Guideline</span>
          <select id="curr-weekly-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
            <option value="ALL">All Months</option>
            <option value="2026-11">2026-11</option>
            <option value="2026-12">2026-12</option>
            <option value="2027-01">2027-01</option>
          </select>
        </div>
        <div id="curr-weekly-list" class="space-y-3"></div>
      </div>

      <div id="curr-subpanel-daily-reflection" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="font-bold text-sm text-slate-900">📖 Daily Reflection Manager</h4>
              <p class="text-[11px] text-slate-500">Single entry, bulk import, search, and delete daily reflections.</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="curr-ref-seed-novdec-btn" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs">⚡ Seed Nov 20–Dec 31, 2026</button>
              <span id="curr-ref-status" class="text-[11px] font-semibold text-emerald-700"></span>
            </div>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <form id="form-curr-reflection" class="space-y-2.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div class="flex items-center justify-between">
                <h5 id="curr-ref-form-title" class="font-bold text-slate-900">➕ Single Entry / Edit Reflection</h5>
                <button type="button" id="curr-ref-reset-btn" class="text-[11px] text-slate-600 hover:underline">Reset</button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="date" id="curr-ref-date" required class="px-2.5 py-1.5 border rounded-lg bg-white" />
                <input type="text" id="curr-ref-verse" placeholder="Scripture / Verse" class="px-2.5 py-1.5 border rounded-lg bg-white" />
              </div>
              <input type="text" id="curr-ref-title" required placeholder="Reflection Title" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
              <textarea id="curr-ref-body" rows="4" required placeholder="Reflection text..." class="w-full px-2.5 py-1.5 border rounded-lg bg-white"></textarea>
              <input type="text" id="curr-ref-prayer" placeholder="Prayer (Optional)" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
              <button type="submit" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">💾 Save Daily Reflection</button>
            </form>
            <div class="space-y-2.5 bg-amber-50/50 p-3.5 rounded-xl border border-amber-200 text-xs">
              <div class="flex items-center justify-between gap-2">
                <h5 class="font-bold text-slate-900">⚡ Bulk Import / Batch Update</h5>
                <button type="button" id="curr-ref-sample-btn" class="text-[11px] font-semibold text-amber-900 hover:underline">Insert Sample</button>
              </div>
              <textarea id="curr-ref-bulk-input" rows="8" placeholder='[{"date":"2026-12-31","title":"...","scripture":"...","reflection":"...","prayer":"..."}]' class="w-full px-2.5 py-2 border border-amber-300 rounded-lg font-mono text-[11px] bg-white"></textarea>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" id="curr-ref-bulk-save-btn" class="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs">🚀 Save Bulk Reflections</button>
                <button type="button" id="curr-ref-bulk-clear-btn" class="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs">Clear</button>
              </div>
            </div>
          </div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h5 class="font-bold text-sm text-slate-900">🔎 Query &amp; Daily Reflections List</h5>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <select id="curr-ref-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
                <option value="ALL">All Periods</option>
                <option value="2026-11">November 2026</option>
                <option value="2026-12" selected>December 2026</option>
                <option value="2027-01">January 2027</option>
              </select>
              <input type="search" id="curr-ref-search" placeholder="Search date, title, verse..." class="px-2.5 py-1.5 border rounded-lg bg-white text-xs w-52" />
              <button type="button" id="curr-ref-refresh-btn" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs">↻ Refresh</button>
            </div>
          </div>
          <div id="curr-ref-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        </div>
      </div>
    `;
    bodyEl.appendChild(panel);
  }
  return panel;
}

function switchInternalCurrSubtab(subtab) {
  const target = subtab || "monthly";
  currPanelState.activeSubtab = target;
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subtab").forEach(btn => {
    const active = btn.dataset.currSubtab === target;
    btn.className = active
      ? "curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold"
      : "curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
  });
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subpanel").forEach(p => {
    p.classList.toggle("hidden", p.id !== `curr-subpanel-${target}`);
  });
}

async function reloadMyPortalCurriculumData() {
  let [months, weeks, reflections] = await Promise.all([
    typeof dbPortal.getPublicMonthlyThemes === "function" ? dbPortal.getPublicMonthlyThemes().catch(() => []) : Promise.resolve([]),
    typeof dbPortal.getPublicWeeklyInsights === "function" ? dbPortal.getPublicWeeklyInsights().catch(() => []) : Promise.resolve([]),
    fetchReflectionsForCurriculum()
  ]);

  if (!Array.isArray(reflections) || reflections.length === 0) {
    try {
      await seedNov20toDec31Reflections();
      reflections = await fetchReflectionsForCurriculum();
    } catch (err) {
      console.warn("[portal-my-curriculum] Auto-seed reflections skipped:", err);
    }
  }

  currPanelState.monthlyItems = Array.isArray(months) ? months : [];
  currPanelState.weeklyItems = Array.isArray(weeks) ? weeks : [];
  currPanelState.dailyReflections = (Array.isArray(reflections) ? reflections : []).map(normalizeReflectionItem);

  renderMonthlySubtab(currPanelState);
  renderWeeklySubtab(currPanelState);
  renderDailyReflectionsList(currPanelState);
}

export async function renderMyPortalCurriculumSubtab(bodyEl) {
  const panel = getOrCreateMyPortalCurriculumPanel(bodyEl);
  if (!panel) return;
  panel.classList.remove("hidden");
  switchInternalCurrSubtab(currPanelState.activeSubtab);

  if (!currPanelState.bound) {
    currPanelState.bound = true;
    panel.addEventListener("click", e => {
      const subBtn = e.target.closest(".curr-subtab");
      if (subBtn?.dataset.currSubtab) switchInternalCurrSubtab(subBtn.dataset.currSubtab);
    });
    document.getElementById("curr-year-filter")?.addEventListener("change", () => renderMonthlySubtab(currPanelState));
    document.getElementById("curr-weekly-month-filter")?.addEventListener("change", () => renderWeeklySubtab(currPanelState));
    bindReflectionEvents(currPanelState, reloadMyPortalCurriculumData);
  }

  await reloadMyPortalCurriculumData();
}

export function hideMyPortalCurriculumSubtab() {
  document.getElementById("myportal-curriculum-subpanel")?.classList.add("hidden");
}
