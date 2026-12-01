/*
Nama Script: js/content/content-sunday-ops.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-dom-builders.js, js/db-content.js
Tujuan Script: Mengelola rendering, form, dan CRUD untuk Sunday Services serta Sunday Service Archive.
*/

import { saveSundayService, deleteSundayService } from "../db-content.js";
import { esc, formatDisplayDate } from "./content-dom-builders.js";

function setStatusText(id, msg, isError = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.className = isError
    ? "text-xs font-semibold text-red-600"
    : "text-xs font-semibold text-emerald-700";
}

export function setArchiveStatus(msg, isError = false) {
  setStatusText("ssa-status-msg", msg, isError);
}

export function setSundayServiceStatus(msg, isError = false) {
  setStatusText("ss-status-msg", msg, isError);
}

function renderPosterThumb(url, title) {
  if (url) {
    return `<img src="${esc(url)}" alt="${esc(title || "")}" class="w-14 h-20 object-cover rounded-lg border border-slate-200 bg-white shrink-0" />`;
  }
  return `<div class="w-14 h-20 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-[10px] text-slate-400 shrink-0 text-center px-1">No Poster</div>`;
}

export function resetArchiveForm() {
  const heading = document.getElementById("ssa-form-heading");
  if (heading) heading.textContent = "➕ Add Sunday Service Archive";
  document.getElementById("ssa-edit-id").value = "";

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

  const q = (document.getElementById("ssa-search-input")?.value || "").trim().toLowerCase();
  const statusFilter = document.getElementById("ssa-status-filter")?.value || "ALL";
  const filtered = state.sundayServices.filter(item => {
    const isPub = item.published !== false;
    if (statusFilter === "PUBLISHED" && !isPub) return false;
    if (statusFilter === "DRAFT" && isPub) return false;
    if (!q) return true;
    return [item.service_date, item.title, item.speaker, item.youtube_url, item.post_url, item.poster_url]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(q));
  });

  if (badgeEl) badgeEl.textContent = `${filtered.length} of ${state.sundayServices.length} archive(s)`;
  if (!filtered.length) {
    listEl.innerHTML = `<div class="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 col-span-full">No Sunday Service archive records found.</div>`;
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
    console.error("[content-sunday-ops] Archive save failed:", err);
    setArchiveStatus("Failed to save: " + (err?.message || err), true);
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
}

export function renderSundayServicesList(state) {
  const container = document.getElementById("list-sunday-services");
  const badge = document.getElementById("ss-count-badge");
  if (!container) return;

  const q = (document.getElementById("ss-filter-query")?.value || "").trim().toLowerCase();
  const list = q
    ? state.sundayServices.filter(i => [i.service_date, i.title, i.speaker].filter(Boolean).some(v => String(v).toLowerCase().includes(q)))
    : state.sundayServices;

  if (badge) badge.textContent = `${list.length} items`;
  if (!list.length) {
    container.innerHTML = `<div class="p-6 bg-white rounded-xl border text-center text-xs text-slate-500 col-span-full">No entries in sunday_services yet.</div>`;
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
    console.error("[content-sunday-ops] Sunday service save failed:", err);
    setSundayServiceStatus("Failed to save: " + (err?.message || err), true);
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

export { deleteSundayService };
