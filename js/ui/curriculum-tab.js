/**
 * Nama Script: js/ui/curriculum-tab.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai ../data/curriculum-defaults.js, ../services/curriculum-service.js, ./curriculum-dj-view.js, dan ../utils/format-helpers.js
 * Tujuan Script: Koordinator UI untuk sub-tab Monthly Themes, Weekly Themes, Daily Reflection, dan DJ Class di bawah batas 200 baris aktif.
 */

import { MONTHLY_THEMES_2026, MONTHS_2027, WEEKLY_THEMES_GUIDELINES } from "../data/curriculum-defaults.js";
import {
  fetchAllCurriculumData,
  saveMonthlyThemeDoc,
  deleteMonthlyThemeDoc,
  saveWeeklyGuidelineDoc,
  deleteWeeklyGuidelineDoc,
  saveDailyReflection,
  saveBulkDailyReflections,
  deleteDailyReflection,
  seedNov20toDec31Reflections,
  seed2026MonthlyThemesBatch,
  seedNovDec2026WeeklyBatch,
  seed2027CurriculumBatch,
  seedDefaultDJClassesBatch
} from "../services/curriculum-service.js";
import { bindDjClassEvents, renderDJClasses, resetDjChapterForm } from "./curriculum-dj-view.js";
import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";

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
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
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
  return Array.from(map.values()).sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
}

function renderMonthlyThemes() {
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl) return;
  const yr = document.getElementById("curr-year-filter")?.value || currState.yearFilter || "ALL";
  currState.yearFilter = yr;
  const items = getMonthlyPool()
    .filter((i) => yr === "ALL" || String(i.month_key || i.id || "").startsWith(`${yr}-`))
    .sort((a, b) => String(a.month_key || "").localeCompare(String(b.month_key || "")));

  listEl.innerHTML = items.length
    ? items.map((item) => {
        const key = item.month_key || item.id || "";
        return `<div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(key)}</span>
            <div class="flex gap-2">
              <button type="button" data-curr-action="edit-monthly" data-curr-key="${escapeHtml(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button>
              <button type="button" data-curr-action="delete-monthly" data-curr-key="${escapeHtml(key)}" class="text-red-600 hover:underline font-semibold">Delete</button>
            </div>
          </div>
          <h4 class="font-bold text-sm text-slate-900">${escapeHtml(item.title || "")}</h4>
          <p class="text-slate-600">${escapeHtml(item.synopsis || item.subtitle || "")}</p>
        </div>`;
      }).join("")
    : `<div class="p-6 bg-white rounded-xl border border-dashed text-center text-xs text-slate-500 col-span-full">No monthly themes found.</div>`;
}

function renderWeeklyThemes() {
  const listEl = document.getElementById("curr-weekly-list");
  if (!listEl) return;
  const mf = document.getElementById("curr-weekly-month-filter")?.value || currState.weeklyMonthFilter || "ALL";
  currState.weeklyMonthFilter = mf;
  const items = getWeeklyPool().filter((w) => mf === "ALL" || String(w.month_key || "") === mf);

  listEl.innerHTML = items.length
    ? items.map((w) => {
        const key = w.service_date || "";
        return `<div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(formatDateAuckland(key))}</span>
            <div class="flex gap-2">
              <button type="button" data-curr-action="edit-weekly" data-curr-key="${escapeHtml(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button>
              <button type="button" data-curr-action="delete-weekly" data-curr-key="${escapeHtml(key)}" class="text-red-600 hover:underline font-semibold">Delete</button>
            </div>
          </div>
          <h4 class="font-bold text-sm text-slate-900">${escapeHtml(w.title || "")}</h4>
          <p class="text-slate-600">${escapeHtml(w.winning_point || w.connection_to_monthly || "")}</p>
        </div>`;
      }).join("")
    : `<div class="p-6 bg-white rounded-xl border border-dashed text-center text-xs text-slate-500">No weekly guidelines found.</div>`;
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
    .filter((item) => (mf === "ALL" || String(item.dateKey || "").startsWith(mf)) &&
      (!q || [item.dateKey, item.title, item.scripture, item.reflection].some((v) => String(v || "").toLowerCase().includes(q))));

  listEl.innerHTML = items.length
    ? items.map((item) => {
        const key = item.id || item.dateKey || "";
        return `<div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(formatDateAuckland(item.dateKey || item.id))}</span>
              <h5 class="font-bold text-sm text-slate-900 mt-1">${escapeHtml(item.title || "")}</h5>
            </div>
            <div class="flex gap-2">
              <button type="button" data-curr-action="edit-reflection" data-curr-key="${escapeHtml(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button>
              <button type="button" data-curr-action="delete-reflection" data-curr-key="${escapeHtml(key)}" class="text-red-600 hover:underline font-semibold">Delete</button>
            </div>
          </div>
          <p class="text-slate-700 whitespace-pre-line">${escapeHtml(item.reflection || "")}</p>
        </div>`;
      }).join("")
    : `<div class="p-6 bg-slate-50 rounded-xl border border-dashed text-center text-xs text-slate-500 col-span-full">No reflections found.</div>`;
}

export async function refreshCurriculumData() {
  try {
    const data = await fetchAllCurriculumData();
    Object.assign(currState, data);
    renderMonthlyThemes();
    renderWeeklyThemes();
    renderDailyReflectionsList();
    renderDJClasses(currState);
  } catch (err) {
    console.error("[curriculum-tab] Failed to refresh curriculum data:", err);
  }
}

export async function initCurriculumTab() {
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

  document.getElementById("curr-seed-2026-btn")?.addEventListener("click", async () => {
    try {
      setStatus("curr-status", "Seeding 2026 monthly themes...");
      const count = await seed2026MonthlyThemesBatch();
      await refreshCurriculumData();
      setStatus("curr-status", `Seeded ${count} monthly themes for 2026.`);
    } catch (err) {
      setStatus("curr-status", `Seed 2026 failed: ${err?.message || err}`, true);
    }
  });

  document.getElementById("curr-seed-nov-dec-btn")?.addEventListener("click", async () => {
    try {
      setStatus("curr-weekly-status", "Seeding Nov & Dec 2026 guidelines...");
      const count = await seedNovDec2026WeeklyBatch();
      await refreshCurriculumData();
      setStatus("curr-weekly-status", `Seeded ${count} weekly guidelines.`);
    } catch (err) {
      setStatus("curr-weekly-status", `Seed failed: ${err?.message || err}`, true);
    }
  });

  document.getElementById("curr-seed-2027-btn")?.addEventListener("click", async () => {
    try {
      setStatus("curr-status", "Seeding 2027 curriculum...");
      const res = await seed2027CurriculumBatch();
      await refreshCurriculumData();
      setStatus("curr-status", `Seeded ${res.months} months and ${res.weeks} Sundays for 2027.`);
    } catch (err) {
      setStatus("curr-status", `Seed 2027 failed: ${err?.message || err}`, true);
    }
  });

  document.getElementById("curr-dj-seed-btn")?.addEventListener("click", async () => {
    try {
      setStatus("curr-dj-status", "Seeding default DJ classes...");
      const count = await seedDefaultDJClassesBatch();
      await refreshCurriculumData();
      setStatus("curr-dj-status", `Seeded ${count} DJ classes.`);
    } catch (err) {
      setStatus("curr-dj-status", `DJ seed failed: ${err?.message || err}`, true);
    }
  });

  document.getElementById("curr-ref-seed-novdec-btn")?.addEventListener("click", async () => {
    try {
      setStatus("curr-ref-status", "Seeding reflections...");
      const count = await seedNov20toDec31Reflections();
      await refreshCurriculumData();
      setStatus("curr-ref-status", `Seeded ${count} reflections.`);
    } catch (err) {
      setStatus("curr-ref-status", `Reflection seed failed: ${err?.message || err}`, true);
    }
  });

  document.getElementById("curr-year-filter")?.addEventListener("change", renderMonthlyThemes);
  document.getElementById("curr-weekly-month-filter")?.addEventListener("change", renderWeeklyThemes);
  document.getElementById("curr-ref-month-filter")?.addEventListener("change", renderDailyReflectionsList);
  document.getElementById("curr-ref-search")?.addEventListener("input", renderDailyReflectionsList);

  document.getElementById("curr-monthly-list")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-curr-action]");
    if (!btn || btn.dataset.currAction !== "delete-monthly") return;
    const key = btn.dataset.currKey || "";
    if (!key || !window.confirm(`Delete monthly theme ${key}?`)) return;
    try {
      await deleteMonthlyThemeDoc(key);
      await refreshCurriculumData();
      setStatus("curr-status", `Deleted ${key}.`);
    } catch (err) {
      setStatus("curr-status", `Delete failed: ${err?.message || err}`, true);
    }
  });

  document.getElementById("curr-weekly-list")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-curr-action]");
    if (!btn || btn.dataset.currAction !== "delete-weekly") return;
    const key = btn.dataset.currKey || "";
    if (!key || !window.confirm(`Delete weekly guideline ${key}?`)) return;
    try {
      await deleteWeeklyGuidelineDoc(key);
      await refreshCurriculumData();
      setStatus("curr-weekly-status", `Deleted ${key}.`);
    } catch (err) {
      setStatus("curr-weekly-status", `Delete failed: ${err?.message || err}`, true);
    }
  });

  document.getElementById("curr-ref-list")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-curr-action]");
    if (!btn || btn.dataset.currAction !== "delete-reflection") return;
    const key = btn.dataset.currKey || "";
    if (!key || !window.confirm(`Delete reflection ${key}?`)) return;
    try {
      await deleteDailyReflection(key);
      await refreshCurriculumData();
      setStatus("curr-ref-status", `Deleted ${key}.`);
    } catch (err) {
      setStatus("curr-ref-status", `Delete failed: ${err?.message || err}`, true);
    }
  });

  bindDjClassEvents(currState, refreshCurriculumData);
  resetDjChapterForm(currState);
  await refreshCurriculumData();
}

export { saveMonthlyThemeDoc, saveWeeklyGuidelineDoc, saveDailyReflection, saveBulkDailyReflections };
