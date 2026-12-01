/*
Nama Script: js/content/content-services-media.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-helpers.js, js/db-content.js
Tujuan Script: Mengelola rendering, form, dan CRUD untuk Sunday Services, Sunday Service Archive, Sermon Archives, Daily Reflections, Media Galleries, dan Weekly modal.
*/

import {
  buildDailyReflectionDraftFromCurriculum,
  saveDailyReflection,
  saveMediaGallery,
  deleteContentItem,
  saveSundayService,
  deleteSundayService,
  saveSermonArchive,
  deleteSermonArchive,
  saveWeeklyInsight,
  deleteWeeklyInsight
} from "../db-content.js";
import { esc, formatDisplayDate } from "./content-helpers.js";

export function setArchiveStatus(msg, isError = false) {
  const el = document.getElementById("ssa-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-xs font-semibold text-red-600" : "text-xs font-semibold text-emerald-700";
}

export function setSundayServiceStatus(msg, isError = false) {
  const el = document.getElementById("ss-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

export function setSermonArchiveStatus(msg, isError = false) {
  const el = document.getElementById("sa-status-msg");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

function renderPosterThumb(url, title) {
  return url
    ? `<img src="${esc(url)}" alt="${esc(title || "")}" class="w-14 h-20 object-cover rounded-lg border border-slate-200 bg-white shrink-0" />`
    : `<div class="w-14 h-20 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-[10px] text-slate-400 shrink-0 text-center px-1">No Poster</div>`;
}

export function resetArchiveForm() {
  const heading = document.getElementById("ssa-form-heading");
  if (heading) heading.textContent = "➕ Add Sunday Service Archive";
  const editId = document.getElementById("ssa-edit-id");
  if (editId) editId.value = "";
  const dateEl = document.getElementById("ssa-date");
  if (dateEl) {
    dateEl.removeAttribute("readonly");
    dateEl.classList.remove("bg-slate-100");
    dateEl.value = "";
  }
  ["ssa-title", "ssa-speaker", "ssa-youtube", "ssa-post", "ssa-poster"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const pubEl = document.getElementById("ssa-published");
  if (pubEl) pubEl.checked = true;
}

export function renderSundayServiceArchive(state) {
  const listEl = document.getElementById("ssa-archive-list");
  const badgeEl = document.getElementById("ssa-count-badge");
  if (!listEl) return;

  const queryText = (document.getElementById("ssa-search-input")?.value || "").trim().toLowerCase();
  const statusFilter = document.getElementById("ssa-status-filter")?.value || "ALL";

  const filtered = state.sundayServices.filter(item => {
    const isPub = item.published !== false;
    if (statusFilter === "PUBLISHED" && !isPub) return false;
    if (statusFilter === "DRAFT" && isPub) return false;
    if (!queryText) return true;
    return [item.service_date, item.title, item.speaker, item.youtube_url, item.post_url, item.poster_url]
      .filter(Boolean).some(v => String(v).toLowerCase().includes(queryText));
  });

  if (badgeEl) badgeEl.textContent = `${filtered.length} of ${state.sundayServices.length} archive(s)`;
  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 col-span-full">No Sunday Service archive records found. Add one using the form below.</div>`;
    return;
  }

  listEl.innerHTML = filtered.map(item => {
    const isPub = item.published !== false;
    return `
      <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          ${renderPosterThumb(item.poster_url, item.title)}
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(formatDisplayDate(item.service_date || item.id))}</span>
              <span class="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded font-semibold text-[10px]">🎙️ ${esc(item.speaker || "-")}</span>
              <span class="px-2 py-0.5 ${isPub ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-200 text-slate-600"} rounded font-semibold text-[10px]">${isPub ? "Published" : "Draft"}</span>
            </div>
            <h4 class="font-bold text-sm text-slate-900 break-words">${esc(item.title || "Sunday Service")}</h4>
            <div class="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
              ${item.youtube_url ? `<a href="${esc(item.youtube_url)}" target="_blank" rel="noopener" class="text-red-600 hover:underline font-medium">▶️ YouTube</a>` : `<span class="text-slate-400">YouTube: -</span>`}
              ${item.post_url ? `<a href="${esc(item.post_url)}" target="_blank" rel="noopener" class="text-emerald-700 hover:underline font-medium">🔗 Post</a>` : `<span class="text-slate-400">Post: -</span>`}
              ${item.poster_url ? `<a href="${esc(item.poster_url)}" target="_blank" rel="noopener" class="text-blue-600 hover:underline font-medium">🖼️ Poster</a>` : `<span class="text-slate-400">Poster: -</span>`}
            </div>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
          <button type="button" onclick="window.editSundayArchiveItem('${esc(item.id)}')" class="text-xs font-semibold text-blue-600 hover:underline">Edit</button>
          <button type="button" onclick="window.removeSundayArchiveItem('${esc(item.id)}')" class="text-xs font-semibold text-red-600 hover:underline">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

export async function handleArchiveFormSubmit(e, onDone) {
  e.preventDefault();
  const editId = document.getElementById("ssa-edit-id").value.trim();
  const serviceDate = document.getElementById("ssa-date").value.trim();
  const payload = {
    service_date: serviceDate,
    title: document.getElementById("ssa-title").value.trim(),
    speaker: document.getElementById("ssa-speaker").value.trim(),
    youtube_url: document.getElementById("ssa-youtube").value.trim(),
    post_url: document.getElementById("ssa-post").value.trim(),
    poster_url: document.getElementById("ssa-poster").value.trim(),
    published: document.getElementById("ssa-published").checked
  };
  try {
    setArchiveStatus("Saving...");
    await saveSundayService(editId || serviceDate, payload);
    resetArchiveForm();
    await onDone();
    setArchiveStatus(`Saved (${formatDisplayDate(serviceDate)} — ${payload.title})`);
  } catch (err) {
    console.error("[content-services-media] Error saving archive:", err);
    setArchiveStatus("Failed to save: " + (err?.message || err), true);
    alert("Failed to save Sunday Service archive: " + (err?.message || err));
  }
}

export function editSundayArchiveItem(state, id) {
  const item = state.sundayServices.find(x => x.id === id);
  if (!item) return;
  const heading = document.getElementById("ssa-form-heading");
  if (heading) heading.textContent = `✏️ Edit Sunday Service Archive (${formatDisplayDate(item.service_date || item.id)})`;
  document.getElementById("ssa-edit-id").value = item.id;
  const dateEl = document.getElementById("ssa-date");
  if (dateEl) {
    dateEl.value = item.service_date || item.id || "";
    dateEl.setAttribute("readonly", "readonly");
    dateEl.classList.add("bg-slate-100");
  }
  document.getElementById("ssa-title").value = item.title || "";
  document.getElementById("ssa-speaker").value = item.speaker || "";
  document.getElementById("ssa-youtube").value = item.youtube_url || "";
  document.getElementById("ssa-post").value = item.post_url || "";
  document.getElementById("ssa-poster").value = item.poster_url || "";
  document.getElementById("ssa-published").checked = item.published !== false;
  setArchiveStatus(`Editing ${formatDisplayDate(item.service_date || item.id)}`);
  document.getElementById("ssa-archive-form")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

export async function removeSundayArchiveItem(id, onDone) {
  if (!confirm("Delete this Sunday Service archive from Firestore?")) return;
  await deleteSundayService(id);
  await onDone();
  setArchiveStatus("Archive deleted.");
}

export function renderSundayServicesList(state) {
  const container = document.getElementById("list-sunday-services");
  const badge = document.getElementById("ss-count-badge");
  if (!container) return;

  const queryText = (document.getElementById("ss-filter-query")?.value || "").trim().toLowerCase();
  const list = queryText
    ? state.sundayServices.filter(i => [i.service_date, i.title, i.speaker].filter(Boolean).some(v => String(v).toLowerCase().includes(queryText)))
    : state.sundayServices;

  if (badge) badge.textContent = `${list.length} items`;
  if (list.length === 0) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-xs text-slate-500 col-span-full">No entries in <code class="font-mono">sunday_services</code> yet. Add one using the form below.</div>`;
    return;
  }

  container.innerHTML = list.map(item => `
    <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between gap-3 text-xs">
      <div class="flex items-start gap-3 min-w-0">
        ${renderPosterThumb(item.poster_url, item.title)}
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(formatDisplayDate(item.service_date || item.id))}</span>
            ${item.speaker ? `<span class="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold text-[10px]">🎙️ ${esc(item.speaker)}</span>` : ""}
            <span class="px-2 py-0.5 ${item.published !== false ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"} rounded font-semibold text-[10px]">${item.published !== false ? "Published" : "Draft"}</span>
          </div>
          <h4 class="font-bold text-sm text-slate-900 truncate">${esc(item.title || "Sunday Service")}</h4>
          <div class="flex flex-wrap gap-2 text-[11px]">
            ${item.poster_url ? `<a href="${esc(item.poster_url)}" target="_blank" rel="noopener" class="text-blue-600 hover:underline">Poster</a>` : ""}
            ${item.youtube_url ? `<a href="${esc(item.youtube_url)}" target="_blank" rel="noopener" class="text-red-600 hover:underline">YouTube</a>` : `<span class="text-slate-400">No YouTube</span>`}
            ${item.post_url ? `<a href="${esc(item.post_url)}" target="_blank" rel="noopener" class="text-emerald-700 hover:underline">Post</a>` : `<span class="text-slate-400">No Post</span>`}
          </div>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" onclick="window.editSundayServiceItem('${esc(item.id)}')" class="text-blue-600 hover:underline font-semibold">Edit</button>
        <button type="button" onclick="window.removeSundayServiceItem('${esc(item.id)}')" class="text-red-600 hover:underline font-semibold">Delete</button>
      </div>
    </div>
  `).join("");
}

export function resetSundayServiceForm() {
  ["ss-edit-id", "ss-date", "ss-speaker", "ss-title", "ss-poster", "ss-youtube", "ss-post"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const pubEl = document.getElementById("ss-published");
  if (pubEl) pubEl.checked = true;
}

export async function handleSundayServiceSubmit(e, onDone) {
  e.preventDefault();
  const editId = document.getElementById("ss-edit-id").value.trim();
  const serviceDate = document.getElementById("ss-date").value.trim();
  const payload = {
    service_date: serviceDate,
    title: document.getElementById("ss-title").value.trim(),
    speaker: document.getElementById("ss-speaker").value.trim(),
    poster_url: document.getElementById("ss-poster").value.trim(),
    youtube_url: document.getElementById("ss-youtube").value.trim(),
    post_url: document.getElementById("ss-post").value.trim(),
    published: document.getElementById("ss-published").checked
  };
  try {
    setSundayServiceStatus("Saving...");
    await saveSundayService(editId || serviceDate, payload);
    resetSundayServiceForm();
    await onDone();
    setSundayServiceStatus(`Saved (${formatDisplayDate(serviceDate)} — ${payload.title})`);
  } catch (err) {
    console.error("[content-services-media] Error saving sunday service:", err);
    setSundayServiceStatus("Failed to save: " + (err?.message || err), true);
    alert("Failed to save Sunday Service: " + (err?.message || err));
  }
}

export function editSundayServiceItem(state, id) {
  const item = state.sundayServices.find(x => x.id === id);
  if (!item) return;
  document.getElementById("ss-edit-id").value = item.id;
  document.getElementById("ss-date").value = item.service_date || item.id || "";
  document.getElementById("ss-speaker").value = item.speaker || "";
  document.getElementById("ss-title").value = item.title || "";
  document.getElementById("ss-poster").value = item.poster_url || "";
  document.getElementById("ss-youtube").value = item.youtube_url || "";
  document.getElementById("ss-post").value = item.post_url || "";
  document.getElementById("ss-published").checked = item.published !== false;
  setSundayServiceStatus(`Editing ${formatDisplayDate(item.service_date || item.id)}`);
}

export function renderSermonArchivesList(state) {
  const container = document.getElementById("list-sermon-archives");
  const badge = document.getElementById("sa-count-badge");
  if (!container) return;

  const typeFilter = document.getElementById("sa-type-filter")?.value || "ALL";
  const queryText = (document.getElementById("sa-search-query")?.value || "").trim().toLowerCase();
  const filtered = state.sermonArchives.filter(item => {
    if (typeFilter !== "ALL" && (item.service_type || "Sunday Service") !== typeFilter) return false;
    if (!queryText) return true;
    return [item.title, item.speaker, item.service_date, item.service_type, item.notes].filter(Boolean).some(v => String(v).toLowerCase().includes(queryText));
  });

  if (badge) badge.textContent = `${filtered.length} / ${state.sermonArchives.length} archives`;
  if (filtered.length === 0) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-xs text-slate-500">No sermon archives found. Add one using the form on the right.</div>`;
    return;
  }

  container.innerHTML = filtered.map(item => `
    <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between gap-3 text-xs">
      <div class="flex items-start gap-3 min-w-0">
        ${renderPosterThumb(item.poster_url, item.title)}
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(formatDisplayDate(item.service_date))}</span>
            <span class="px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded font-semibold text-[10px]">${esc(item.service_type || "Sunday Service")}</span>
            ${item.speaker ? `<span class="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-semibold text-[10px]">🎙️ ${esc(item.speaker)}</span>` : ""}
          </div>
          <h4 class="font-bold text-sm text-slate-900">${esc(item.title || "")}</h4>
          ${item.notes ? `<p class="text-[11px] text-slate-600">${esc(item.notes)}</p>` : ""}
        </div>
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
    console.error("[content-services-media] Failed to save sermon archive:", err);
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
  if (state.reflections.length === 0) {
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
      ${d.prayer ? `<p class="text-xs italic text-slate-600 pt-1 border-t border-slate-100">🙏 ${esc(d.prayer)}</p>` : ""}
    </div>
  `).join("");
}

export function renderMedia(state) {
  const container = document.getElementById("list-media");
  if (!container) return;
  if (state.media.length === 0) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-slate-500">No media galleries added yet.</div>`;
    return;
  }
  container.innerHTML = state.media.map(m => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between gap-3">
      <div>
        <span class="text-[11px] px-2 py-0.5 bg-purple-50 text-purple-700 rounded font-semibold">${esc(m.category || "")}</span>
        <span class="text-xs text-slate-500 ml-1">${esc(formatDisplayDate(m.event_date))}</span>
        <h4 class="font-bold text-slate-900 mt-1">${esc(m.title || "")}</h4>
        <a href="${esc(m.media_url || "#")}" target="_blank" rel="noopener" class="text-xs text-blue-600 hover:underline break-all">${esc(m.media_url || "")}</a>
      </div>
      <button onclick="window.removeMedia('${esc(m.id)}')" class="text-xs text-red-600 hover:underline shrink-0">Delete</button>
    </div>
  `).join("");
}

export function applyReflectionDraftToForm(state, weekDate) {
  const wObj = state.weeks.find(w => w.service_date === weekDate);
  if (!wObj) return;
  const mObj = state.months.find(m => m.month_key === wObj.month_key) || {};
  const currentDateVal = document.getElementById("dev-date")?.value || wObj.service_date;
  const draft = buildDailyReflectionDraftFromCurriculum(wObj, mObj, currentDateVal);
  const map = {
    "dev-date": draft.reflection_date, "dev-title": draft.title,
    "dev-verse": draft.scripture, "dev-body": draft.reflection, "dev-prayer": draft.prayer
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
}

export function openWeeklyModalItem(state, serviceDate = null) {
  const w = serviceDate ? state.weeks.find(x => x.service_date === serviceDate) : null;
  const dateInput = document.getElementById("wk-date");
  if (dateInput) {
    if (w) {
      dateInput.setAttribute("readonly", "readonly");
      dateInput.classList.add("bg-slate-100");
      dateInput.value = w.service_date;
    } else {
      dateInput.removeAttribute("readonly");
      dateInput.classList.remove("bg-slate-100");
      dateInput.value = "2027-01-03";
    }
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
  const heading = document.getElementById("modal-weekly-title");
  if (heading) heading.textContent = w ? "Edit Week & Preacher" : "Add Week & Preacher";
  document.getElementById("modal-weekly")?.classList.remove("hidden");
}

export async function handleWeeklySubmit(e, onDone) {
  e.preventDefault();
  const dateKey = document.getElementById("wk-date").value.trim();
  if (!dateKey) return;
  await saveWeeklyInsight(dateKey, {
    service_date: dateKey, month_key: dateKey.slice(0, 7),
    week_label: document.getElementById("wk-label").value.trim(),
    title: document.getElementById("wk-title").value.trim(),
    key_verse: document.getElementById("wk-verse").value.trim(),
    scripture_reading: document.getElementById("wk-reading").value.trim(),
    speaker: document.getElementById("wk-speaker")?.value.trim() || "",
    poster_url: document.getElementById("wk-poster")?.value.trim() || "",
    youtube_url: document.getElementById("wk-youtube")?.value.trim() || "",
    weekly_focus: document.getElementById("wk-focus").value.trim(),
    christ_connection: document.getElementById("wk-christ").value.trim(),
    mission_application: document.getElementById("wk-mission").value.trim(),
    diaspora_lens: document.getElementById("wk-diaspora").value.trim(),
    sermon_summary: document.getElementById("wk-summary").value.trim(),
    icare_questions: document.getElementById("wk-icare").value.trim(),
    status: document.getElementById("wk-status").value
  });
  document.getElementById("modal-weekly")?.classList.add("hidden");
  await onDone();
}

export async function handleReflectionSubmit(e, onDone) {
  e.preventDefault();
  const refDate = document.getElementById("dev-date").value;
  await saveDailyReflection(refDate || null, {
    reflection_date: refDate,
    title: document.getElementById("dev-title").value.trim(),
    scripture: document.getElementById("dev-verse").value.trim(),
    reflection: document.getElementById("dev-body").value.trim(),
    prayer: document.getElementById("dev-prayer").value.trim()
  });
  e.target.reset();
  await onDone();
}

export async function handleMediaSubmit(e, onDone) {
  e.preventDefault();
  await saveMediaGallery(null, {
    event_date: document.getElementById("med-date").value,
    title: document.getElementById("med-title").value.trim(),
    category: document.getElementById("med-cat").value,
    media_url: document.getElementById("med-url").value.trim(),
    cover_url: document.getElementById("med-cover").value.trim()
  });
  e.target.reset();
  await onDone();
}

export { deleteSundayService, deleteSermonArchive, deleteWeeklyInsight, deleteContentItem };
