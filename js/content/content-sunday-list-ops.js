/*
Nama Script: js/content/content-sunday-list-ops.js
File Terkoneksi / Dipakai: js/content/content-sunday-ops.js, js/content/content-dom-builders.js, js/db-content.js
Tujuan Script: Mengelola rendering daftar, form, dan CRUD untuk subtab Sunday Services (ss-*).
*/

import { saveSundayService, deleteSundayService } from "../db-content.js";
import { esc, formatDisplayDate } from "./content-dom-builders.js";
import { renderPosterThumb, setSundayServiceStatus } from "./content-sunday-ops.js";

export function renderSundayServicesList(state) {
  const container = document.getElementById("list-sunday-services");
  const badge = document.getElementById("ss-count-badge");
  if (!container) return;

  const q = (document.getElementById("ss-filter-query")?.value || "").trim().toLowerCase();
  const list = q
    ? state.sundayServices.filter(i =>
        [i.service_date, i.title, i.speaker].filter(Boolean).some(v => String(v).toLowerCase().includes(q))
      )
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
    console.error("[content-sunday-list-ops] Sunday service save failed:", err);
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
