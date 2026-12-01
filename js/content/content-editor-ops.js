/*
Nama Script: js/content/content-editor-ops.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-dom-builders.js, js/db-content.js
Tujuan Script: Mengelola rendering, draf mingguan, parsing pratinjau, edit, dan penyimpanan Editor's Insight.
*/

import { buildEditorInsightDraftFromCurriculum, saveEditorsInsight, deleteEditorsInsight, parseEditorInsightRawText } from "../db-content.js";
import { esc, formatDisplayDate, computeEditorDateLabels } from "./content-dom-builders.js";

export function setEditorStatus(msg, isError = false) {
  const el = document.getElementById("ei-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

function renderParsedPreview(parsed) {
  const box = document.getElementById("ei-parsed-preview");
  if (!box || !parsed) return;
  box.classList.remove("hidden");
  box.innerHTML = `<div class="font-bold text-emerald-700">✅ Parsed (${esc(formatDisplayDate(parsed.start_date))} • ${esc(parsed.edition_no || "-")})</div><div><strong>Title:</strong> ${esc(parsed.title || "-")}</div><div><strong>Scripture:</strong> ${esc(parsed.scripture || "-")}</div><div class="p-2 bg-amber-50 border border-amber-200 rounded"><strong>Sticky Hook:</strong> "${esc(parsed.sticky_hook || "-")}"</div>`;
}

export function runEditorInsightParse(state) {
  const rawText = document.getElementById("ei-raw-text")?.value || "";
  if (!rawText.trim()) return null;
  const parsed = parseEditorInsightRawText(rawText, {
    start_date: document.getElementById("ei-start-date")?.value || "",
    edition_no: document.getElementById("ei-edition-no")?.value || "",
    date_label: document.getElementById("ei-date-label")?.value || "",
    header_date: document.getElementById("ei-header-date")?.value || ""
  });
  state.parsedDraft = parsed;
  renderParsedPreview(parsed);
  return parsed;
}

export function renderEditorsInsightsList(state) {
  const container = document.getElementById("list-editors-insights");
  const badge = document.getElementById("ei-count-badge");
  if (!container) return;
  if (badge) badge.textContent = `${state.editorsInsights.length} editions`;
  if (!state.editorsInsights.length) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-xs text-slate-500 col-span-full">No Editor's Insight editions yet.</div>`;
    return;
  }
  container.innerHTML = state.editorsInsights.map(item => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex items-start justify-between gap-2"><div><span class="px-2 py-0.5 bg-slate-900 text-amber-400 font-bold rounded text-[10px]">${esc(item.edition_no || "EDITION")}</span><span class="font-mono text-slate-500 ml-1.5">${esc(formatDisplayDate(item.start_date))} • ${esc(item.date_label || "")}</span><h4 class="font-bold text-sm text-slate-900 mt-1">${esc(item.title || "")}</h4></div><div class="flex items-center gap-2 shrink-0"><button type="button" onclick="window.editEditorInsightItem('${esc(item.id)}')" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" onclick="window.removeEditorInsightItem('${esc(item.id)}')" class="text-red-600 hover:underline font-semibold">Delete</button></div></div>
      <p class="text-[11px] italic text-slate-600">${esc(item.scripture || "")}</p>
    </div>
  `).join("");
}

export function applyEditorDraftToForm(state, weekDate) {
  const wObj = state.weeks.find(w => w.service_date === weekDate);
  if (!wObj) return setEditorStatus("Please select a weekly curriculum item first.", true);
  const draft = buildEditorInsightDraftFromCurriculum(wObj, state.months.find(m => m.month_key === wObj.month_key) || {});
  const labels = computeEditorDateLabels(wObj.service_date);
  document.getElementById("ei-edit-id").value = wObj.service_date;
  document.getElementById("ei-start-date").value = wObj.service_date;
  document.getElementById("ei-edition-no").value = draft.edition_no;
  document.getElementById("ei-date-label").value = labels.date_label || wObj.service_date;
  document.getElementById("ei-header-date").value = labels.header_date || wObj.service_date;
  const paras = [...draft.paragraphs];
  if (paras.length && draft.sticky_hook) paras[0] = `${paras[0]} **${draft.sticky_hook}**`;
  document.getElementById("ei-raw-text").value = [`**${draft.title}**`, draft.scripture, "Shalom,", ...paras, "God Bless You."].filter(Boolean).join("\n\n");
  runEditorInsightParse(state);
  setEditorStatus(`Draft generated from ${formatDisplayDate(wObj.service_date)}.`);
}

export async function saveEditorInsightFromForm(e, state, onDone) {
  const btn = e.currentTarget;
  const parsed = runEditorInsightParse(state);
  if (!parsed || !parsed.start_date || !parsed.title) return alert("Please ensure Start Date and content are provided.");
  btn.disabled = true;
  try {
    await saveEditorsInsight(document.getElementById("ei-edit-id")?.value.trim() || parsed.start_date, parsed);
    await onDone();
    setEditorStatus(`Saved (${formatDisplayDate(parsed.start_date)})`);
  } catch (err) {
    console.error("[content-editor-ops] Save failed:", err);
    setEditorStatus("Failed to save: " + (err?.message || err), true);
  } finally {
    btn.disabled = false;
  }
}

export function editEditorInsightItem(state, id) {
  const item = state.editorsInsights.find(x => x.id === id);
  if (!item) return;
  document.getElementById("ei-edit-id").value = item.id;
  document.getElementById("ei-start-date").value = item.start_date || "";
  document.getElementById("ei-edition-no").value = item.edition_no || "";
  document.getElementById("ei-date-label").value = item.date_label || "";
  document.getElementById("ei-header-date").value = item.header_date || "";
  document.getElementById("ei-raw-text").value = [`**${item.title || ""}**`, item.scripture || "", "Shalom,", ...(item.paragraphs || []), "God Bless You."].filter(Boolean).join("\n\n");
  runEditorInsightParse(state);
}

export async function removeEditorInsightItem(id, onDone) {
  if (!confirm("Delete this Editor's Insight edition?")) return;
  await deleteEditorsInsight(id);
  await onDone();
  setEditorStatus("Edition deleted.");
}
