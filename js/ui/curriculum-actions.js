/*
Nama Script: js/ui/curriculum-actions.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-tab.js; memakai ../services/curriculum-service.js dan ./curriculum-monthly-form.js
Tujuan Script: Menangani binding aksi seed, edit/delete kartu Monthly Themes, dan hapus item Weekly/Reflection agar curriculum-tab.js tetap ringkas.
*/

import {
  deleteMonthlyThemeDoc,
  deleteWeeklyGuidelineDoc,
  deleteDailyReflection,
  seedNov20toDec31Reflections,
  seed2026MonthlyThemesBatch,
  seedNovDec2026WeeklyBatch,
  seed2027CurriculumBatch,
  seedDefaultDJClassesBatch
} from "../services/curriculum-service.js";
import { ensureMonthlyFormUI, fillMonthlyThemeForm } from "./curriculum-monthly-form.js";

export function bindSeedActions({ setStatus, refreshCurriculumData }) {
  const seeds = [
    ["curr-seed-2026-btn", "curr-status", "Seeding 2026 monthly themes...", () => seed2026MonthlyThemesBatch(), (c) => `Seeded ${c} monthly themes for 2026.`],
    ["curr-seed-nov-dec-btn", "curr-weekly-status", "Seeding Nov & Dec 2026 guidelines...", () => seedNovDec2026WeeklyBatch(), (c) => `Seeded ${c} weekly guidelines.`],
    ["curr-seed-2027-btn", "curr-status", "Seeding 2027 curriculum...", () => seed2027CurriculumBatch(), (r) => `Seeded ${r.months} months and ${r.weeks} Sundays for 2027.`],
    ["curr-dj-seed-btn", "curr-dj-status", "Seeding default DJ classes...", () => seedDefaultDJClassesBatch(), (c) => `Seeded ${c} DJ classes.`],
    ["curr-ref-seed-novdec-btn", "curr-ref-status", "Seeding reflections...", () => seedNov20toDec31Reflections(), (c) => `Seeded ${c} reflections.`]
  ];
  seeds.forEach(([btnId, statusId, startMsg, fn, doneMsg]) => {
    const btn = document.getElementById(btnId);
    if (!btn || btn.dataset.seedBound === "1") return;
    btn.dataset.seedBound = "1";
    btn.addEventListener("click", async () => {
      try {
        setStatus(statusId, startMsg);
        const res = await fn();
        await refreshCurriculumData();
        setStatus(statusId, doneMsg(res));
      } catch (err) {
        console.error(`[curriculum-actions] Seed action failed for ${btnId}:`, err);
        setStatus(statusId, `Action failed: ${err?.message || err}`, true);
      }
    });
  });
}

export function bindMonthlyCardActions({ getMonthlyPool, setStatus, refreshCurriculumData }) {
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl || listEl.dataset.monthlyActionsBound === "1") return;
  listEl.dataset.monthlyActionsBound = "1";

  listEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-curr-action]");
    if (!btn) return;
    const key = btn.dataset.currKey || "";
    if (!key) return;

    if (btn.dataset.currAction === "edit-monthly") {
      ensureMonthlyFormUI();
      const item = getMonthlyPool().find((x) => (x.month_key || x.id) === key);
      if (item) {
        fillMonthlyThemeForm(item, key);
        setStatus("curr-status", `Editing ${key}.`);
      } else {
        console.warn(`[curriculum-actions] Monthly theme ${key} not found in pool.`);
        setStatus("curr-status", `Item ${key} not found.`, true);
      }
      return;
    }

    if (btn.dataset.currAction === "delete-monthly") {
      if (!window.confirm(`Delete monthly theme ${key}?`)) return;
      try {
        await deleteMonthlyThemeDoc(key);
        await refreshCurriculumData();
        setStatus("curr-status", `Deleted ${key}.`);
      } catch (err) {
        console.error(`[curriculum-actions] Failed to delete monthly theme ${key}:`, err);
        setStatus("curr-status", `Delete failed: ${err?.message || err}`, true);
      }
    }
  });
}

export function bindListDeleteActions({ setStatus, refreshCurriculumData }) {
  const deletes = [
    ["curr-weekly-list", "delete-weekly", "curr-weekly-status", "Delete weekly guideline", (k) => deleteWeeklyGuidelineDoc(k)],
    ["curr-ref-list", "delete-reflection", "curr-ref-status", "Delete reflection", (k) => deleteDailyReflection(k)]
  ];
  deletes.forEach(([listId, action, statusId, label, fn]) => {
    const listEl = document.getElementById(listId);
    if (!listEl || listEl.dataset.deleteBound === "1") return;
    listEl.dataset.deleteBound = "1";
    listEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-curr-action]");
      if (!btn || btn.dataset.currAction !== action) return;
      const key = btn.dataset.currKey || "";
      if (!key || !window.confirm(`${label} ${key}?`)) return;
      try {
        await fn(key);
        await refreshCurriculumData();
        setStatus(statusId, `Deleted ${key}.`);
      } catch (err) {
        console.error(`[curriculum-actions] Failed to delete ${key}:`, err);
        setStatus(statusId, `Delete failed: ${err?.message || err}`, true);
      }
    });
  });
}
