/*
Nama Script: js/content/content-sermons-reflections-ops.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-dom-builders.js, js/db-content.js
Tujuan Script: Mengelola Sermon Archives, Daily Reflections, Media Galleries, dan form/modal Weekly Insights.
*/

import {
  buildDailyReflectionDraftFromCurriculum,
  saveDailyReflection,
  saveMediaGallery,
  deleteContentItem,
  saveSermonArchive,
  deleteSermonArchive,
  saveWeeklyInsight,
  deleteWeeklyInsight
} from "../db-content.js";
import { esc, formatDisplayDate } from "./content-dom-builders.js";

export function setSermonArchiveStatus(msg, isError = false) {
  const el = document.getElementById("sa-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

export function renderSermonArchivesList(state) {
  const container = document.getElementById("list-sermon-archives");
  const badge = document.getElementById("sa-count-badge");
  if (!container) return;

  const typeFilter = document.getElementById("sa-type-filter")?.value || "ALL";
  const q = (document.getElementById("sa-search-query")?.value || "").trim().toLowerCase();
  const filtered = state.sermonArchives.filter(item => {
    if (typeFilter !== "ALL" && (item.service_type || "Sunday Service") !== typeFilter) return false;
    if (!q) return true;
    return [item.title, item.speaker, item.service_date, item.service_type, item.notes]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(q));
  });

  if (badge) badge.textContent = `${filtered.length} / ${state.sermonArchives.length} archives`;
  if (!filtered.length) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-xs text-slate-500">No sermon archives found.</div>`;
    return;
  }

  container.innerHTML = filtered.map(item => `
    <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between gap-3 text-xs">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(formatDisplayDate(item.service_date))}</span>
          <span class="px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded font-semibold text-[10px]">${esc(item.service_type || "Sunday Service")}</span>
          ${item.speaker ? `<span class="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold text-[10px]">🎙️ ${esc(item.speaker)}</span>` : ""}
        </div>
        <h4 class="font-bold text-sm text-slate-900">${esc(item.title || "")}</h4>
        ${item.notes ? `<p class="text-[11px] text-slate-600">${esc(item.notes)}</p>` : ""}
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" onclick="window.editSermonArchiveItem('${esc(item.id)}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
        <button type="button" onclick="window.removeSermonArchiveItem('${esc(item.id)}')" class="text-red-600 hover:underline font-semibold">Delete</button>
      </div>
    </div>
  `).join("");
}

export function resetSermonArchiveForm() {
  const titleEl = document.getElementById("sa-form-title");
  if (titleEl) titleEl.textContent = "🎙️ Add / Edit Sermon Archive";
  ["sa-edit-id", "sa-date", "sa-title", "sa-speaker", "sa-youtube", "sa-poster", "sa-post", "sa-notes"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  if (document.getElementById("sa-type")) document.getElementById("sa-type").value = "Sunday Service";
  if (document.getElementById("sa-time")) document.getElementById("sa-time").value = "10:30";
}

export async function handleSermonArchiveSubmit(e, onDone) {
  e.preventDefault();
  const payload = {
    service_date: document.getElementById("sa-date").value.trim(),
    service_type: document.getElementById("sa-type").value,
    title: document.getElementById("sa-title").value.trim(),
    speaker: document.getElementById("sa-speaker").value.trim(),
    service_time: document.getElementById("sa-time").value.trim(),
    youtube_url: document.getElementById("sa-youtube").value.trim(),
    poster_url: document.getElementById("sa-poster").value.trim(),
    post_url: document.getElementById("sa-post").value.trim(),
    notes: document.getElementById("sa-notes").value.trim()
  };
  const editId = document.getElementById("sa-edit-id").value.trim();
  try {
    setSermonArchiveStatus("Saving sermon archive...");
    await saveSermonArchive(editId || null, payload);
    resetSermonArchiveForm();
    await onDone();
    setSermonArchiveStatus(`Saved (${formatDisplayDate(payload.service_date)} • ${payload.title})`);
  } catch (err) {
    console.error("[content-sermons-reflections-ops] Sermon save failed:", err);
    setSermonArchiveStatus("Failed to save archive: " + (err?.message || err), true);
  }
}

export function editSermonArchiveItem(state, id) {
  const item = state.sermonArchives.find(x => x.id === id);
  if (!item) return;
  document.getElementById("sa-form-title").textContent = "✏️ Edit Sermon Archive";
  document.getElementById("sa-edit-id").value = item.id;
  document.getElementById("sa-date").value = item.service_date || "";
  document.getElementById("sa-type").value = item.service_type || "Sunday Service";
  document.getElementById("sa-title").value = item.title || "";
  document.getElementById("sa-speaker").value = item.speaker || "";
  document.getElementById("sa-time").value = item.service_time || "10:30";
  document.getElementById("sa-youtube").value = item.youtube_url || "";
  document.getElementById("sa-poster").value = item.poster_url || "";
  document.getElementById("sa-post").value = item.post_url || "";
  document.getElementById("sa-notes").value = item.notes || "";
  setSermonArchiveStatus(`Editing: ${item.title || formatDisplayDate(item.service_date)}`);
}

export function renderReflections(state) {
  const container = document.getElementById("list-devotions");
  if (!container) return;
  if (!state.reflections.length) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-slate-500">No daily reflections published yet.</div>`;
    return;
  }
  container.innerHTML = state.reflections.map(d => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5">
      <div class="flex justify-between items-start">
        <div>
          <span class="text-xs font-mono text-slate-500">${esc(formatDisplayDate(d.reflection_date || d.devotion_date || d.id))} • ${esc(d.scripture || "")}</span>
          <h4 class="font-bold text-slate-900">${esc(d.title || "")}</h4>
        </div>
        <button onclick="window.removeReflection('${esc(d.id)}')" class="text-xs text-red-600 hover:underline">Delete</button>
      </div>
      <p class="text-xs text-slate-700 whitespace-pre-line">${esc(d.reflection || "")}</p>
    </div>
  `).join("");
}

export function renderMedia(state) {
  const container = document.getElementById("list-media");
  if (!container) return;
  if (!state.media.length) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-slate-500">No media galleries added yet.</div>`;
    return;
  }
  container.innerHTML = state.media.map(m => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-3">
      <div>
        <span class="text-[11px] px-2 py-0.5 bg-purple-50 text-purple-700 rounded font-semibold">${esc(m.category || "")}</span>
        <span class="text-xs text-slate-500 ml-1">${esc(formatDisplayDate(m.event_date))}</span>
        <h4 class="font-bold text-slate-900 mt-1">${esc(m.title || "")}</h4>
      </div>
      <button onclick="window.removeMedia('${esc(m.id)}')" class="text-xs text-red-600 hover:underline shrink-0">Delete</button>
    </div>
  `).join("");
}

export function applyReflectionDraftToForm(state, weekDate) {
  const wObj = state.weeks.find(w => w.service_date === weekDate);
  if (!wObj) return;
  const currentDateVal = document.getElementById("dev-date")?.value || wObj.service_date;
  const draft = buildDailyReflectionDraftFromCurriculum(wObj, state.months.find(m => m.month_key === wObj.month_key) || {}, currentDateVal);
  const map = { "dev-date": draft.reflection_date, "dev-title": draft.title, "dev-verse": draft.scripture, "dev-body": draft.reflection, "dev-prayer": draft.prayer };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
}

export function openWeeklyModalItem(state, serviceDate = null) {
  const w = serviceDate ? state.weeks.find(x => x.service_date === serviceDate) : null;
  const dateInput = document.getElementById("wk-date");
  if (dateInput) {
    dateInput.readOnly = Boolean(w);
    dateInput.classList.toggle("bg-slate-100", Boolean(w));
    dateInput.value = w ? w.service_date : "2027-01-03";
  }
  const fields = {
    "wk-label": w?.week_label || "Week 1", "wk-title": w?.title || "", "wk-verse": w?.key_verse || "",
    "wk-reading": w?.scripture_reading || "", "wk-speaker": w?.speaker || "", "wk-poster": w?.poster_url || "",
    "wk-youtube": w?.youtube_url || "", "wk-focus": w?.weekly_focus || "", "wk-christ": w?.christ_connection || "",
    "wk-mission": w?.mission_application || "", "wk-diaspora": w?.diaspora_lens || "",
    "wk-summary": w?.sermon_summary || "", "wk-icare": w?.icare_questions || "",
    "wk-status": w?.status || (w ? "Scheduled" : "Published")
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
  document.getElementById("modal-weekly")?.classList.remove("hidden");
}

export async function handleWeeklySubmit(e, onDone) {
  e.preventDefault();
  const dateKey = document.getElementById("wk-date").value.trim();
  if (!dateKey) return;
  await saveWeeklyInsight(dateKey, {
    service_date: dateKey, month_key: dateKey.slice(0, 7),
    week_label: document.getElementById("wk-label").value.trim(), title: document.getElementById("wk-title").value.trim(),
    key_verse: document.getElementById("wk-verse").value.trim(), scripture_reading: document.getElementById("wk-reading").value.trim(),
    speaker: document.getElementById("wk-speaker")?.value.trim() || "", poster_url: document.getElementById("wk-poster")?.value.trim() || "",
    youtube_url: document.getElementById("wk-youtube")?.value.trim() || "", weekly_focus: document.getElementById("wk-focus").value.trim(),
    christ_connection: document.getElementById("wk-christ").value.trim(), mission_application: document.getElementById("wk-mission").value.trim(),
    diaspora_lens: document.getElementById("wk-diaspora").value.trim(), sermon_summary: document.getElementById("wk-summary").value.trim(),
    icare_questions: document.getElementById("wk-icare").value.trim(), status: document.getElementById("wk-status").value
  });
  document.getElementById("modal-weekly")?.classList.add("hidden");
  await onDone();
}

export async function handleReflectionSubmit(e, onDone) {
  e.preventDefault();
  const refDate = document.getElementById("dev-date").value;
  await saveDailyReflection(refDate || null, {
    reflection_date: refDate, title: document.getElementById("dev-title").value.trim(),
    scripture: document.getElementById("dev-verse").value.trim(), reflection: document.getElementById("dev-body").value.trim(),
    prayer: document.getElementById("dev-prayer").value.trim()
  });
  e.target.reset();
  await onDone();
}

export async function handleMediaSubmit(e, onDone) {
  e.preventDefault();
  await saveMediaGallery(null, {
    event_date: document.getElementById("med-date").value, title: document.getElementById("med-title").value.trim(),
    category: document.getElementById("med-cat").value, media_url: document.getElementById("med-url").value.trim(),
    cover_url: document.getElementById("med-cover").value.trim()
  });
  e.target.reset();
  await onDone();
}

export { deleteSermonArchive, deleteWeeklyInsight, deleteContentItem };
