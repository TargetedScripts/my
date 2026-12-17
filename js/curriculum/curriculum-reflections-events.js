/**
 * Nama Script: js/curriculum/curriculum-reflections-events.js
 * File Terkoneksi / Dipakai: ../db-content.js, ./curriculum-reflections.js, ./curriculum-reflections-actions.js, ./curriculum-reflections-range.js
 * Tujuan Script: Menghubungkan event listener UI pada sub-tab Daily Reflection (termasuk preset Senin-Minggu 7 hari dan rentang tanggal custom) secara langsung dan idempoten.
 */

import { seedNov20toDec31Reflections } from "../db-content.js";
import { renderDailyReflectionsList, requestScrollToTodayReflection } from "./curriculum-reflections.js";
import { handleBulkSave, handleSingleSave, handleListAction } from "./curriculum-reflections-actions.js";
import { getNextWeekMonToSunRange } from "./curriculum-reflections-range.js";

const SAMPLE_BULK = JSON.stringify(
  [{
    date: "2026-12-31", title: "Finish with Thanksgiving",
    scripture: "Genesis 50:24", reflection: "Finish the year with thanksgiving.", prayer: "Amen."
  }],
  null,
  2
);

let isReflectionEventsBound = false;

export function setReflectionStatus(msg, isError = false) {
  const el = document.getElementById("curr-ref-status");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

export function resetReflectionForm() {
  const titleEl = document.getElementById("curr-ref-form-title");
  if (titleEl) titleEl.textContent = "➕ Single Entry / Edit Reflection";
  ["curr-ref-date", "curr-ref-verse", "curr-ref-title", "curr-ref-body", "curr-ref-prayer"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

function syncFilterSelectToCustomRange() {
  const selectEl = document.getElementById("curr-ref-month-filter");
  if (!selectEl) return;
  if (!Array.from(selectEl.options).some((o) => o.value === "CUSTOM_RANGE")) {
    const opt = document.createElement("option");
    opt.value = "CUSTOM_RANGE";
    opt.textContent = "Custom Date Range";
    selectEl.insertBefore(opt, selectEl.children[1] || null);
  }
  selectEl.value = "CUSTOM_RANGE";
}

export function bindReflectionEvents(currState, refreshFn) {
  if (isReflectionEventsBound) return;
  isReflectionEventsBound = true;

  document.querySelectorAll('[data-curr-subtab="reflections"], [data-curr-tab="reflections"]').forEach((el) => {
    el.addEventListener("click", () => {
      requestScrollToTodayReflection();
      renderDailyReflectionsList(currState);
    });
  });

  document.getElementById("curr-ref-month-filter")?.addEventListener("change", (e) => {
    const val = e.target.value;
    if (val !== "CUSTOM_RANGE") {
      currState.reflectionRangeStart = "";
      currState.reflectionRangeEnd = "";
    }
    currState.reflectionMonthFilter = val;
    renderDailyReflectionsList(currState);
  });

  document.getElementById("curr-ref-next-week-btn")?.addEventListener("click", () => {
    const { startIso, endIso } = getNextWeekMonToSunRange();
    currState.reflectionRangeStart = startIso;
    currState.reflectionRangeEnd = endIso;
    currState.reflectionMonthFilter = "CUSTOM_RANGE";
    const fromEl = document.getElementById("curr-ref-date-from");
    const toEl = document.getElementById("curr-ref-date-to");
    if (fromEl) fromEl.value = startIso;
    if (toEl) toEl.value = endIso;
    syncFilterSelectToCustomRange();
    renderDailyReflectionsList(currState);
  });

  const applyCustomDateInputs = () => {
    const startVal = document.getElementById("curr-ref-date-from")?.value || "";
    const endVal = document.getElementById("curr-ref-date-to")?.value || "";
    currState.reflectionRangeStart = startVal;
    currState.reflectionRangeEnd = endVal;
    const hasRange = Boolean(startVal || endVal);
    currState.reflectionMonthFilter = hasRange ? "CUSTOM_RANGE" : "NEXT_4_DAYS";
    if (hasRange) syncFilterSelectToCustomRange();
    renderDailyReflectionsList(currState);
  };

  document.getElementById("curr-ref-date-from")?.addEventListener("change", applyCustomDateInputs);
  document.getElementById("curr-ref-date-to")?.addEventListener("change", applyCustomDateInputs);

  document.getElementById("curr-ref-clear-range-btn")?.addEventListener("click", () => {
    currState.reflectionRangeStart = "";
    currState.reflectionRangeEnd = "";
    currState.reflectionMonthFilter = "NEXT_4_DAYS";
    const fromEl = document.getElementById("curr-ref-date-from");
    const toEl = document.getElementById("curr-ref-date-to");
    const selectEl = document.getElementById("curr-ref-month-filter");
    if (fromEl) fromEl.value = "";
    if (toEl) toEl.value = "";
    if (selectEl) selectEl.value = "NEXT_4_DAYS";
    renderDailyReflectionsList(currState);
  });

  document.getElementById("curr-ref-search")?.addEventListener("input", () => renderDailyReflectionsList(currState));

  document.getElementById("curr-ref-refresh-btn")?.addEventListener("click", async () => {
    setReflectionStatus("Refreshing...");
    await refreshFn();
    setReflectionStatus(`Loaded ${currState.dailyReflections.length} entries`);
  });

  document.getElementById("curr-ref-seed-novdec-btn")?.addEventListener("click", async () => {
    try {
      setReflectionStatus("Seeding Nov 20 – Dec 31, 2026...");
      const count = await seedNov20toDec31Reflections();
      await refreshFn();
      setReflectionStatus(`Seeded ${count} reflections!`);
    } catch (err) {
      console.error("[curriculum-reflections-events] Seed failed:", err);
      setReflectionStatus("Seed failed: " + (err?.message || err), true);
    }
  });

  document.getElementById("curr-ref-reset-btn")?.addEventListener("click", () => {
    resetReflectionForm();
    setReflectionStatus("");
  });
  document.getElementById("curr-ref-bulk-clear-btn")?.addEventListener("click", () => {
    const a = document.getElementById("curr-ref-bulk-input");
    if (a) a.value = "";
    setReflectionStatus("");
  });
  document.getElementById("curr-ref-sample-btn")?.addEventListener("click", () => {
    const a = document.getElementById("curr-ref-bulk-input");
    if (a) a.value = SAMPLE_BULK;
  });
  document.getElementById("curr-ref-bulk-save-btn")?.addEventListener("click", () => handleBulkSave(refreshFn));
  document.getElementById("form-curr-reflection")?.addEventListener("submit", (e) => handleSingleSave(e, refreshFn));
  document.getElementById("curr-ref-list")?.addEventListener("click", (e) =>
    handleListAction(e, currState, () => renderDailyReflectionsList(currState))
  );
}
