/*
Nama Script: js/ui/curriculum-tab.js
File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai ../data/curriculum-defaults.js, ../services/curriculum-service.js, ./curriculum-monthly-view.js, ./curriculum-monthly-form.js, ./curriculum-lists-view.js, ./curriculum-actions.js, dan ./curriculum-dj-view.js
Tujuan Script: Koordinator UI untuk sub-tab Monthly Themes, Weekly Themes, Daily Reflection, dan DJ Class di bawah batas 200 baris aktif.
*/

import { MONTHLY_THEMES_2026, MONTHS_2027, WEEKLY_THEMES_GUIDELINES } from "../data/curriculum-defaults.js";
import {
  fetchAllCurriculumData,
  saveMonthlyThemeDoc,
  saveWeeklyGuidelineDoc,
  saveDailyReflection,
  saveBulkDailyReflections
} from "../services/curriculum-service.js";
import { renderMonthlyThemesView } from "./curriculum-monthly-view.js";
import {
  bindMonthlyThemeForm,
  ensureMonthlyFormUI,
  populateYearFilterUpTo2050
} from "./curriculum-monthly-form.js";
import { renderReflectionsListView, renderWeeklyThemesList } from "./curriculum-lists-view.js";
import {
  bindListDeleteActions,
  bindMonthlyCardActions,
  bindSeedActions
} from "./curriculum-actions.js";
import { bindDjClassEvents, renderDJClasses, resetDjChapterForm } from "./curriculum-dj-view.js";

const currState = {
  monthlyItems: [],
  weeklyItems: [],
  dailyReflections: [],
  djClasses: [],
  activeSubtab: "monthly",
  activeDjClass: "come",
  editingChapterIdx: null,
  yearFilter: "ALL",
  weeklyMonthFilter: "ALL",
  reflectionMonthFilter: "2026-12",
  reflectionSearch: "",
  bound: false
};

function setStatus(id, msg, isError = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className = isError
    ? "text-[11px] font-semibold text-red-600"
    : "text-[11px] font-semibold text-emerald-700";
}

function ensureFormReady() {
  // Re-ensure form and binding after DOM updates or subtab switches.
  ensureMonthlyFormUI();
  bindMonthlyThemeForm(refreshCurriculumData, (msg, err) => setStatus("curr-status", msg, err));
}

function switchSubtab(subtab) {
  const target = subtab || "monthly";
  currState.activeSubtab = target;
  document.querySelectorAll(".curr-subtab").forEach((btn) => {
    const active = btn.dataset.currSubtab === target;
    btn.className = active
      ? "curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold"
      : "curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
  });
  document.querySelectorAll(".curr-subpanel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `curr-subpanel-${target}`);
  });
  if (target === "monthly") ensureFormReady();
}

function getMonthlyPool() {
  const map = new Map([...MONTHLY_THEMES_2026, ...MONTHS_2027].map((m) => [m.month_key, { ...m }]));
  currState.monthlyItems.forEach((m) => {
    const k = m.month_key || m.id;
    if (k) map.set(k, { ...map.get(k), ...m, month_key: k });
  });
  return Array.from(map.values());
}

function getWeeklyPool() {
  const map = new Map(WEEKLY_THEMES_GUIDELINES.map((w) => [w.service_date || w.id, { ...w }]));
  currState.weeklyItems.forEach((w) => {
    const k = w.service_date || w.id;
    if (k) map.set(k, { ...map.get(k), ...w, service_date: k });
  });
  return Array.from(map.values()).sort((a, b) =>
    String(a.service_date || "").localeCompare(String(b.service_date || ""))
  );
}

function renderMonthlyThemes() {
  ensureFormReady();
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl) return;
  const yearSelect = document.getElementById("curr-year-filter");
  // Populate 2026–2050 once so future years can be filtered directly in the UI.
  if (yearSelect && yearSelect.dataset.yearsReady !== "1") {
    populateYearFilterUpTo2050(yearSelect, currState.yearFilter);
    yearSelect.dataset.yearsReady = "1";
  }
  const yr = yearSelect?.value || currState.yearFilter || "ALL";
  currState.yearFilter = yr;
  const items = getMonthlyPool()
    .filter((i) => yr === "ALL" || String(i.month_key || i.id || "").startsWith(`${yr}-`))
    .sort((a, b) => String(a.month_key || "").localeCompare(String(b.month_key || "")));
  renderMonthlyThemesView(listEl, items);
}

function renderWeeklyThemes() {
  const listEl = document.getElementById("curr-weekly-list");
  if (!listEl) return;
  const mf = document.getElementById("curr-weekly-month-filter")?.value || currState.weeklyMonthFilter || "ALL";
  currState.weeklyMonthFilter = mf;
  const items = getWeeklyPool().filter((w) => mf === "ALL" || String(w.month_key || "") === mf);
  renderWeeklyThemesList(listEl, items);
}

function renderDailyReflectionsList() {
  const listEl = document.getElementById("curr-ref-list");
  if (!listEl) return;
  const mf = document.getElementById("curr-ref-month-filter")?.value || currState.reflectionMonthFilter || "ALL";
  const q = (document.getElementById("curr-ref-search")?.value || currState.reflectionSearch || "").trim().toLowerCase();
  currState.reflectionMonthFilter = mf;
  currState.reflectionSearch = q;
  const items = [...currState.dailyReflections]
    .sort((a, b) => String(a.dateKey || "").localeCompare(String(b.dateKey || "")))
    .filter((item) => {
      const matchMonth = mf === "ALL" || String(item.dateKey || "").startsWith(mf);
      const matchQuery = !q || [item.dateKey, item.title, item.scripture, item.reflection]
        .some((v) => String(v || "").toLowerCase().includes(q));
      return matchMonth && matchQuery;
    });
  renderReflectionsListView(listEl, items);
}

export async function refreshCurriculumData() {
  try {
    const data = await fetchAllCurriculumData();
    Object.assign(currState, data);
    renderMonthlyThemes();
    renderWeeklyThemes();
    renderDailyReflectionsList();
    renderDJClasses(currState);
    if (currState.activeSubtab === "monthly") ensureFormReady();
  } catch (err) {
    console.error("[curriculum-tab] Failed to refresh curriculum data:", err);
  }
}

export async function initCurriculumTab() {
  ensureFormReady();
  switchSubtab(currState.activeSubtab);
  if (currState.bound) {
    await refreshCurriculumData();
    return;
  }
  currState.bound = true;
  document.getElementById("panel-curriculum")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".curr-subtab");
    if (btn?.dataset.currSubtab) switchSubtab(btn.dataset.currSubtab);
  });
  const actionDeps = { setStatus, refreshCurriculumData };
  bindSeedActions(actionDeps);
  bindMonthlyCardActions({ getMonthlyPool, ...actionDeps });
  bindListDeleteActions(actionDeps);
  document.getElementById("curr-year-filter")?.addEventListener("change", renderMonthlyThemes);
  document.getElementById("curr-weekly-month-filter")?.addEventListener("change", renderWeeklyThemes);
  document.getElementById("curr-ref-month-filter")?.addEventListener("change", renderDailyReflectionsList);
  document.getElementById("curr-ref-search")?.addEventListener("input", renderDailyReflectionsList);
  bindDjClassEvents(currState, refreshCurriculumData);
  resetDjChapterForm(currState);
  await refreshCurriculumData();
}

export { saveMonthlyThemeDoc, saveWeeklyGuidelineDoc, saveDailyReflection, saveBulkDailyReflections };
