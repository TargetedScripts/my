/**
 * Nama Script: js/ui/curriculum-lists-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-tab.js; memakai ../utils/format-helpers.js
 * Tujuan Script: Merender daftar Weekly Guidelines dan Daily Reflections agar jumlah baris aktif di curriculum-tab.js tetap ringkas.
 */

import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";

export function renderWeeklyThemesList(listEl, items) {
  if (!listEl) return;
  listEl.innerHTML = items.length
    ? items.map((w) => {
        const key = w.service_date || "";
        return `<div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(formatDateAuckland(key))}</span>
            <div class="flex gap-2">
              <button type="button" data-curr-action="edit-weekly" data-curr-key="${escapeHtml(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button>
              <button type="button" data-curr-action="delete-weekly" data-curr-key="${escapeHtml(key)}" class="text-red-600 hover:underline font-semibold">Delete</button>
            </div>
          </div>
          <h4 class="font-bold text-sm text-slate-900">${escapeHtml(w.title || "")}</h4>
          <p class="text-slate-600">${escapeHtml(w.winning_point || w.connection_to_monthly || "")}</p>
        </div>`;
      }).join("")
    : `<div class="p-6 bg-white rounded-xl border border-dashed text-center text-xs text-slate-500">No weekly guidelines found.</div>`;
}

export function renderReflectionsListView(listEl, items) {
  if (!listEl) return;
  listEl.innerHTML = items.length
    ? items.map((item) => {
        const key = item.id || item.dateKey || "";
        return `<div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(formatDateAuckland(item.dateKey || item.id))}</span>
              <h5 class="font-bold text-sm text-slate-900 mt-1">${escapeHtml(item.title || "")}</h5>
            </div>
            <div class="flex gap-2">
              <button type="button" data-curr-action="edit-reflection" data-curr-key="${escapeHtml(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button>
              <button type="button" data-curr-action="delete-reflection" data-curr-key="${escapeHtml(key)}" class="text-red-600 hover:underline font-semibold">Delete</button>
            </div>
          </div>
          <p class="text-slate-700 whitespace-pre-line">${escapeHtml(item.reflection || "")}</p>
        </div>`;
      }).join("")
    : `<div class="p-6 bg-slate-50 rounded-xl border border-dashed text-center text-xs text-slate-500 col-span-full">No reflections found.</div>`;
}
