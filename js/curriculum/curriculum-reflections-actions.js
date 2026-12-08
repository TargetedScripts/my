/*
Nama Script: js/curriculum/curriculum-reflections-actions.js
File Terkoneksi / Dipakai: ../db-content.js, ./curriculum-data.js, ./curriculum-reflections-events.js
Tujuan Script: Menangani parsing bulk input, penyimpanan tunggal/bulk, serta aksi edit dan hapus pada daftar Daily Reflection.
*/

import { saveDailyReflection, saveBulkDailyReflections, deleteDailyReflection } from "../db-content.js";
import { formatDateDDMMYYYY } from "./curriculum-data.js";
import { setReflectionStatus, resetReflectionForm } from "./curriculum-reflections-events.js";

const setVal = (id, v) => {
  const el = document.getElementById(id);
  if (el) el.value = v ?? "";
};

export function parseBulkReflectionsInput(rawText) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error("Bulk JSON must be an array [...]");
    return parsed
      .map((item) => ({
        date: String(item.reflection_date || item.devotion_date || item.date || item.id || "").trim(),
        title: String(item.title || "").trim(),
        scripture: String(item.scripture || item.verse || "").trim(),
        reflection: String(item.reflection || item.body || "").trim(),
        prayer: String(item.prayer || "").trim()
      }))
      .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date) && (x.title || x.reflection));
  }
  const entries = [];
  let cur = null;
  for (const line of trimmed.split(/\r?\n/)) {
    const m = line.trim().match(/^(\d{4}-\d{2}-\d{2})(?:\s*\|\s*(.*))?$/);
    if (m) {
      if (cur) entries.push(cur);
      cur = { date: m[1], title: (m[2] || "").trim(), scripture: "", reflection: "", prayer: "" };
      continue;
    }
    if (!cur) continue;
    if (/^(ayat|verse)\s*:/i.test(line.trim())) {
      cur.scripture = line.trim().replace(/^(ayat|verse)\s*:\s*/i, "").trim();
    } else if (/^(doa|prayer)\s*:/i.test(line.trim())) {
      cur.prayer = line.trim().replace(/^(doa|prayer)\s*:\s*/i, "").trim();
    } else {
      cur.reflection = cur.reflection ? `${cur.reflection}\n${line}` : line;
    }
  }
  if (cur) entries.push(cur);
  return entries
    .map((e) => ({
      ...e,
      title: e.title || `Reflection ${formatDateDDMMYYYY(e.date)}`,
      reflection: e.reflection.trim()
    }))
    .filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.reflection);
}

export async function handleBulkSave(refreshFn) {
  try {
    const entries = parseBulkReflectionsInput(document.getElementById("curr-ref-bulk-input")?.value || "");
    if (!entries.length) return setReflectionStatus("No valid entries found.", true);
    setReflectionStatus(`Saving ${entries.length} reflections...`);
    const count = await saveBulkDailyReflections(entries);
    await refreshFn();
    setReflectionStatus(`Saved ${count} daily reflections!`);
  } catch (err) {
    console.error("[curriculum-reflections-actions] Bulk save failed:", err);
    setReflectionStatus("Bulk save failed: " + (err?.message || err), true);
  }
}

export async function handleSingleSave(e, refreshFn) {
  e.preventDefault();
  const refDate = document.getElementById("curr-ref-date")?.value.trim();
  if (!refDate) return;
  try {
    setReflectionStatus("Saving...");
    await saveDailyReflection(refDate, {
      reflection_date: refDate, devotion_date: refDate,
      title: document.getElementById("curr-ref-title")?.value.trim() || "",
      scripture: document.getElementById("curr-ref-verse")?.value.trim() || "",
      reflection: document.getElementById("curr-ref-body")?.value.trim() || "",
      prayer: document.getElementById("curr-ref-prayer")?.value.trim() || ""
    });
    resetReflectionForm();
    await refreshFn();
    setReflectionStatus(`Saved ${formatDateDDMMYYYY(refDate)}!`);
  } catch (err) {
    console.error("[curriculum-reflections-actions] Save failed:", err);
    setReflectionStatus("Save failed: " + (err?.message || err), true);
  }
}

export async function handleListAction(e, currState, rerenderFn) {
  const btn = e.target.closest("button[data-curr-action]");
  if (!btn) return;
  const key = btn.dataset.currKey || "";
  const item = currState.dailyReflections.find((x) => x.id === key || x.dateKey === key);
  const dispDate = formatDateDDMMYYYY(item?.dateKey || key);
  if (btn.dataset.currAction === "edit-reflection" && item) {
    const formTitle = document.getElementById("curr-ref-form-title");
    if (formTitle) formTitle.textContent = `✏️ Edit Reflection (${dispDate})`;
    setVal("curr-ref-date", item.dateKey || "");
    setVal("curr-ref-verse", item.scripture || "");
    setVal("curr-ref-title", item.title || "");
    setVal("curr-ref-body", item.reflection || "");
    setVal("curr-ref-prayer", item.prayer || "");
    setReflectionStatus(`Editing ${dispDate}`);
  } else if (btn.dataset.currAction === "delete-reflection" && key && confirm(`Delete daily reflection ${dispDate}?`)) {
    btn.disabled = true;
    try {
      await deleteDailyReflection(key);
      currState.dailyReflections = currState.dailyReflections.filter((x) => x.id !== key && x.dateKey !== key);
      rerenderFn();
      setReflectionStatus(`Deleted ${dispDate}`);
    } catch (err) {
      btn.disabled = false;
      console.error("[curriculum-reflections-actions] Delete failed:", err);
      setReflectionStatus("Delete failed: " + (err?.message || err), true);
    }
  }
}
