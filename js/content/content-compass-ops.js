/*
Nama Script: js/content/content-compass-ops.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-dom-builders.js, js/db-content.js
Tujuan Script: Mengelola rendering, draf kurikulum, edit, dan penyimpanan Monthly Compass.
*/

import { saveMonthlyTheme, deleteMonthlyTheme, buildCompassDraftFromCurriculum } from "../db-content.js";
import { esc } from "./content-dom-builders.js";

export function setMonthlyStatus(msg, isError = false) {
  const el = document.getElementById("mt-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

function getYearlyTheme(state) {
  return state.months.find(m => m.yearly_theme)?.yearly_theme || "ALIGN IN PURPOSE — Exodus";
}

function setCompassFields(values) {
  Object.entries(values).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val ?? "";
  });
}

export function renderMonthlyCompassList(state) {
  const container = document.getElementById("list-monthly-themes");
  const badge = document.getElementById("mt-count-badge");
  if (!container) return;
  if (badge) badge.textContent = `${state.months.length} months`;
  if (!state.months.length) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-slate-500 col-span-full">No Monthly Compass entries yet.</div>`;
    return;
  }
  container.innerHTML = state.months.map(m => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex items-center justify-between"><span class="font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">${esc(m.month_key)}</span><span class="text-[11px] font-semibold text-amber-700">${esc(m.phase || "")}</span></div>
      <h3 class="font-bold text-slate-900 text-base">${esc(m.title || "")}</h3>
      <p class="text-xs text-slate-600">📖 <strong>${esc(m.scripture || "-")}</strong></p>
      <div class="flex justify-end gap-3 pt-1 border-t border-slate-100"><button type="button" onclick="window.editMonthlyThemeItem('${esc(m.month_key || m.id)}')" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" onclick="window.removeMonthlyThemeItem('${esc(m.month_key || m.id)}')" class="text-red-600 hover:underline font-semibold">Delete</button></div>
    </div>
  `).join("");
}

export function applyCompassDraftToForm(state, monthKey) {
  const mObj = state.months.find(m => m.month_key === monthKey || m.id === monthKey) || { month_key: monthKey, yearly_theme: getYearlyTheme(state) };
  const draft = buildCompassDraftFromCurriculum(mObj, state.weeks.filter(w => w.month_key === (mObj.month_key || monthKey)));
  setCompassFields({ "mt-key": draft.month_key, "mt-phase": draft.phase, "mt-title": draft.title, "mt-subtitle": draft.subtitle, "mt-scripture": draft.scripture, "mt-pillar": draft.pillar, "mt-narrative": draft.narrative, "mt-reflection": draft.reflection, "mt-closing": draft.closing });
  setMonthlyStatus(`Monthly Compass draft pulled from ${draft.month_key}.`);
}

export function resetMonthlyThemeForm() {
  setCompassFields({ "mt-key": "2027-01", "mt-phase": "", "mt-title": "", "mt-subtitle": "", "mt-scripture": "", "mt-pillar": "", "mt-narrative": "", "mt-reflection": "", "mt-closing": "God bless you." });
  setMonthlyStatus("");
}

export async function handleMonthlyThemeSubmit(e, state, onDone) {
  e.preventDefault();
  const monthKey = document.getElementById("mt-key").value.trim();
  if (!monthKey) return;
  const existing = state.months.find(m => m.month_key === monthKey || m.id === monthKey);
  try {
    setMonthlyStatus("Saving...");
    await saveMonthlyTheme(monthKey, {
      month_key: monthKey, phase: document.getElementById("mt-phase").value.trim(), title: document.getElementById("mt-title").value.trim(),
      subtitle: document.getElementById("mt-subtitle").value.trim(), scripture: document.getElementById("mt-scripture").value.trim(),
      pillar: document.getElementById("mt-pillar").value.trim(), narrative: document.getElementById("mt-narrative").value.trim(),
      reflection: document.getElementById("mt-reflection").value.trim(), closing: document.getElementById("mt-closing").value.trim(),
      yearly_theme: existing?.yearly_theme || getYearlyTheme(state), banner_url: existing?.banner_url || "", status: "Published"
    });
    await onDone();
    setMonthlyStatus(`Saved (${monthKey})`);
  } catch (err) {
    console.error("[content-compass-ops] Save failed:", err);
    setMonthlyStatus("Failed to save: " + (err?.message || err), true);
  }
}

export function editMonthlyThemeItem(state, monthKey) {
  const m = state.months.find(x => x.month_key === monthKey || x.id === monthKey);
  if (!m) return;
  setCompassFields({ "mt-key": m.month_key || m.id, "mt-phase": m.phase, "mt-title": m.title, "mt-subtitle": m.subtitle, "mt-scripture": m.scripture, "mt-pillar": m.pillar, "mt-narrative": m.narrative, "mt-reflection": m.reflection, "mt-closing": m.closing || "God bless you." });
  setMonthlyStatus(`Editing ${m.month_key}`);
}

export async function removeMonthlyThemeItem(monthKey, onDone) {
  if (!confirm(`Delete Monthly Compass entry ${monthKey}?`)) return;
  await deleteMonthlyTheme(monthKey);
  await onDone();
}
