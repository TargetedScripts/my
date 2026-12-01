/*
Nama Script: js/content/content-compass-editor.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-helpers.js, js/db-content.js
Tujuan Script: Mengelola rendering, penyusunan draf kurikulum, parsing pratinjau, serta penyimpanan/penghapusan Monthly Compass dan Editor's Insight.
*/

import {
  saveMonthlyTheme,
  deleteMonthlyTheme,
  buildCompassDraftFromCurriculum,
  buildEditorInsightDraftFromCurriculum,
  saveEditorsInsight,
  deleteEditorsInsight,
  parseEditorInsightRawText
} from "../db-content.js";
import { esc, formatDisplayDate, computeEditorDateLabels } from "./content-helpers.js";

export function setMonthlyStatus(msg, isError = false) {
  const el = document.getElementById("mt-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

export function setEditorStatus(msg, isError = false) {
  const el = document.getElementById("ei-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

function getYearlyThemeFromState(state) {
  return state.months.find(m => m.yearly_theme)?.yearly_theme || "ALIGN IN PURPOSE — Exodus";
}

export function renderMonthlyCompassList(state) {
  const container = document.getElementById("list-monthly-themes");
  const badge = document.getElementById("mt-count-badge");
  if (!container) return;
  if (badge) badge.textContent = `${state.months.length} months`;

  if (state.months.length === 0) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-slate-500 col-span-full">No Monthly Compass entries yet. Click "Pull from Curriculum" or fill the form below.</div>`;
    return;
  }

  container.innerHTML = state.months.map(m => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">${esc(m.month_key)}</span>
        <span class="text-[11px] font-semibold text-amber-700">${esc(m.phase || "")}</span>
      </div>
      <h3 class="font-bold text-slate-900 text-base">${esc(m.title || "")}</h3>
      ${m.subtitle ? `<p class="text-[11px] text-slate-600">${esc(m.subtitle)}</p>` : ""}
      <p class="text-xs text-slate-600">📖 <strong>${esc(m.scripture || "-")}</strong></p>
      ${m.narrative ? `<p class="text-[11px] text-slate-600 line-clamp-3 bg-slate-50 p-2 rounded">${esc(m.narrative)}</p>` : ""}
      <div class="flex justify-end gap-3 pt-1 border-t border-slate-100">
        <button type="button" onclick="window.editMonthlyThemeItem('${esc(m.month_key || m.id)}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
        <button type="button" onclick="window.removeMonthlyThemeItem('${esc(m.month_key || m.id)}')" class="text-red-600 hover:underline font-semibold">Delete</button>
      </div>
    </div>
  `).join("");
}

export function applyCompassDraftToForm(state, monthKey) {
  const mObj = state.months.find(m => m.month_key === monthKey || m.id === monthKey) || {
    month_key: monthKey, title: "", scripture: "", narrative: "", reflection: "", yearly_theme: getYearlyThemeFromState(state)
  };
  const weeksInMonth = state.weeks.filter(w => w.month_key === (mObj.month_key || monthKey));
  const draft = buildCompassDraftFromCurriculum(mObj, weeksInMonth);

  const fields = {
    "mt-key": draft.month_key, "mt-phase": draft.phase, "mt-title": draft.title,
    "mt-subtitle": draft.subtitle, "mt-scripture": draft.scripture, "mt-pillar": draft.pillar,
    "mt-narrative": draft.narrative, "mt-reflection": draft.reflection, "mt-closing": draft.closing
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
  setMonthlyStatus(`Monthly Compass draft pulled from curriculum ${draft.month_key}.`);
}

export function resetMonthlyThemeForm() {
  const defaults = {
    "mt-key": "2027-01", "mt-phase": "", "mt-title": "", "mt-subtitle": "",
    "mt-scripture": "", "mt-pillar": "", "mt-narrative": "", "mt-reflection": "", "mt-closing": "God bless you."
  };
  Object.entries(defaults).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
  setMonthlyStatus("");
}

export async function handleMonthlyThemeSubmit(e, state, onDone) {
  e.preventDefault();
  const monthKey = document.getElementById("mt-key").value.trim();
  if (!monthKey) return;

  const existing = state.months.find(m => m.month_key === monthKey || m.id === monthKey);
  const payload = {
    month_key: monthKey,
    phase: document.getElementById("mt-phase").value.trim(),
    title: document.getElementById("mt-title").value.trim(),
    subtitle: document.getElementById("mt-subtitle").value.trim(),
    scripture: document.getElementById("mt-scripture").value.trim(),
    pillar: document.getElementById("mt-pillar").value.trim(),
    narrative: document.getElementById("mt-narrative").value.trim(),
    reflection: document.getElementById("mt-reflection").value.trim(),
    closing: document.getElementById("mt-closing").value.trim(),
    yearly_theme: existing?.yearly_theme || getYearlyThemeFromState(state),
    banner_url: existing?.banner_url || "",
    status: "Published"
  };

  try {
    setMonthlyStatus("Saving...");
    await saveMonthlyTheme(monthKey, payload);
    await onDone();
    setMonthlyStatus(`Saved (${monthKey} — ${payload.title})`);
  } catch (err) {
    console.error("[content-compass-editor] Failed to save monthly theme:", err);
    setMonthlyStatus("Failed to save: " + (err?.message || err), true);
  }
}

export function editMonthlyThemeItem(state, monthKey) {
  const m = state.months.find(x => x.month_key === monthKey || x.id === monthKey);
  if (!m) return;
  const heading = document.getElementById("mt-form-title");
  if (heading) heading.textContent = `🧭 Edit Monthly Compass (${m.month_key})`;
  const map = {
    "mt-key": m.month_key || m.id || "", "mt-phase": m.phase || "", "mt-title": m.title || "",
    "mt-subtitle": m.subtitle || "", "mt-scripture": m.scripture || "", "mt-pillar": m.pillar || "",
    "mt-narrative": m.narrative || "", "mt-reflection": m.reflection || "", "mt-closing": m.closing || "God bless you."
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
  setMonthlyStatus(`Editing ${m.month_key}`);
}

export async function removeMonthlyThemeItem(monthKey, onDone) {
  if (!confirm(`Delete Monthly Compass entry ${monthKey}?`)) return;
  await deleteMonthlyTheme(monthKey);
  await onDone();
}

function renderParsedPreview(parsed) {
  const box = document.getElementById("ei-parsed-preview");
  if (!box || !parsed) return;
  box.classList.remove("hidden");
  box.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-200 pb-1.5">
      <span class="font-bold text-emerald-700">✅ Parsed Preview (${esc(formatDisplayDate(parsed.start_date))} • ${esc(parsed.edition_no || "-")})</span>
      <span class="text-slate-500">${parsed.paragraphs.length} paragraphs • ${parsed.takeaways.length} takeaways</span>
    </div>
    <div><strong>Title:</strong> ${esc(parsed.title || "-")}</div>
    <div><strong>Scripture:</strong> ${esc(parsed.scripture || "-")}</div>
    <div class="p-2 bg-amber-50 border border-amber-200 rounded text-amber-950"><strong>Sticky Hook:</strong> "${esc(parsed.sticky_hook || "-")}"</div>
    <div class="space-y-1"><strong>Paragraphs:</strong>${parsed.paragraphs.map((p, i) => `<p class="p-1.5 bg-white rounded border border-slate-200"><strong>P${i + 1}:</strong> ${esc(p)}</p>`).join("")}</div>
    <div class="space-y-1"><strong>Takeaways:</strong>${parsed.takeaways.map(t => `<p class="p-1.5 bg-white rounded border border-slate-200"><strong>${esc(t.title)}:</strong> ${esc(t.desc)}</p>`).join("")}</div>
  `;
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

  if (state.editorsInsights.length === 0) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-xs text-slate-500 col-span-full">No Editor's Insight editions yet. Click "Pull from Weekly Curriculum" or fill the form below.</div>`;
    return;
  }

  container.innerHTML = state.editorsInsights.map(item => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="px-2 py-0.5 bg-slate-900 text-amber-400 font-bold rounded text-[10px]">${esc(item.edition_no || "EDITION")}</span>
          <span class="font-mono text-slate-500 ml-1.5">${esc(formatDisplayDate(item.start_date))} • ${esc(item.date_label || "")}</span>
          <h4 class="font-bold text-sm text-slate-900 mt-1">${esc(item.title || "")}</h4>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" onclick="window.editEditorInsightItem('${esc(item.id)}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
          <button type="button" onclick="window.removeEditorInsightItem('${esc(item.id)}')" class="text-red-600 hover:underline font-semibold">Delete</button>
        </div>
      </div>
      <p class="text-[11px] italic text-slate-600">${esc(item.scripture || "")}</p>
      ${item.sticky_hook ? `<p class="p-2 bg-amber-50 border-l-2 border-amber-500 font-semibold text-slate-800">"${esc(item.sticky_hook)}"</p>` : ""}
      <p class="text-[11px] text-slate-500">${(item.paragraphs || []).length} paragraphs • ${(item.takeaways || []).length} takeaways</p>
    </div>
  `).join("");
}

export function applyEditorDraftToForm(state, weekDate) {
  const wObj = state.weeks.find(w => w.service_date === weekDate);
  if (!wObj) {
    setEditorStatus("Please select a weekly curriculum item first.", true);
    return;
  }
  const mObj = state.months.find(m => m.month_key === wObj.month_key) || {};
  const draft = buildEditorInsightDraftFromCurriculum(wObj, mObj);
  const labels = computeEditorDateLabels(wObj.service_date);

  if (document.getElementById("ei-edit-id")) document.getElementById("ei-edit-id").value = wObj.service_date;
  if (document.getElementById("ei-start-date")) document.getElementById("ei-start-date").value = wObj.service_date;
  if (document.getElementById("ei-edition-no")) document.getElementById("ei-edition-no").value = draft.edition_no;
  if (document.getElementById("ei-date-label")) document.getElementById("ei-date-label").value = labels.date_label || wObj.service_date;
  if (document.getElementById("ei-header-date")) document.getElementById("ei-header-date").value = labels.header_date || wObj.service_date;

  const paras = [...draft.paragraphs];
  if (paras.length > 0 && draft.sticky_hook) paras[0] = `${paras[0]} **${draft.sticky_hook}**`;
  const rawEl = document.getElementById("ei-raw-text");
  if (rawEl) {
    rawEl.value = [`**${draft.title}**`, draft.scripture, "Shalom,", ...paras, "God Bless You."].filter(Boolean).join("\n\n");
  }
  runEditorInsightParse(state);
  setEditorStatus(`Editor's Insight draft generated from week ${formatDisplayDate(wObj.service_date)}.`);
}

export async function saveEditorInsightFromForm(e, state, onDone) {
  const btn = e.currentTarget;
  const parsed = runEditorInsightParse(state);
  if (!parsed || !parsed.start_date || !parsed.title) {
    setEditorStatus("Please ensure Start Date and content are provided.", true);
    alert("Please ensure Start Date and content are provided.");
    return;
  }

  btn.disabled = true;
  const prevText = btn.textContent;
  btn.textContent = "Saving...";
  setEditorStatus("Saving to Firestore...");
  try {
    const editId = document.getElementById("ei-edit-id")?.value.trim() || parsed.start_date;
    await saveEditorsInsight(editId, parsed);
    await onDone();
    setEditorStatus(`Saved (${formatDisplayDate(parsed.start_date)} • ${parsed.edition_no || ""})`);
    alert(`Saved Editor's Insight (${formatDisplayDate(parsed.start_date)} — ${parsed.title}) to Firestore!`);
  } catch (err) {
    console.error("[content-compass-editor] Failed to save editors_insights:", err);
    setEditorStatus("Failed to save: " + (err?.message || err), true);
    alert("Failed to save to Firestore: " + (err?.message || err));
  } finally {
    btn.disabled = false;
    btn.textContent = prevText;
  }
}

export function editEditorInsightItem(state, id) {
  const item = state.editorsInsights.find(x => x.id === id);
  if (!item) return;
  const map = {
    "ei-edit-id": item.id, "ei-start-date": item.start_date || "", "ei-edition-no": item.edition_no || "",
    "ei-date-label": item.date_label || "", "ei-header-date": item.header_date || ""
  };
  Object.entries(map).forEach(([k, v]) => {
    const el = document.getElementById(k);
    if (el) el.value = v;
  });

  const paras = [...(item.paragraphs || [])];
  if (paras.length > 0 && item.sticky_hook) paras[0] = `${paras[0]} **${item.sticky_hook}**`;
  const rawEl = document.getElementById("ei-raw-text");
  if (rawEl) {
    rawEl.value = [`**${item.title || ""}**`, item.scripture || "", "Shalom,", ...paras, "God Bless You."].filter(Boolean).join("\n\n");
  }
  runEditorInsightParse(state);
}

export async function removeEditorInsightItem(id, onDone) {
  if (!confirm("Delete this Editor's Insight edition?")) return;
  await deleteEditorsInsight(id);
  await onDone();
  setEditorStatus("Edition deleted.");
}
