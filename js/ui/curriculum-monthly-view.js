/*
Nama Script: js/ui/curriculum-monthly-view.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-tab.js; memakai ../utils/format-helpers.js
Tujuan Script: Merender kartu Monthly Themes secara lengkap (termasuk synopsis & Guideline Pembicara) dan tombol Edit/Delete.
*/

import { escapeHtml } from "../utils/format-helpers.js";

function buildVerseLine(item) {
  const parts = [];
  if (item.passages) parts.push(item.passages);
  if (item.scripture && item.scripture !== item.passages) {
    parts.push(`Ayat: ${item.scripture}`);
  }
  return parts.join(" • ");
}

function renderBadges(item) {
  const mainTopic = item.topic || item.main_topic || "";
  const badges = [
    item.annual_theme ? `Annual: ${item.annual_theme}` : "",
    mainTopic ? `Topic: ${mainTopic}` : "",
    item.keyword ? `Keyword: ${item.keyword}` : "",
    item.notable_events ? `Events: ${item.notable_events}` : ""
  ].filter(Boolean);
  if (!badges.length) return "";
  return `<div class="flex flex-wrap gap-1.5 pt-1">${badges
    .map((b) => `<span class="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">${escapeHtml(b)}</span>`)
    .join("")}</div>`;
}

function renderSingleCard(item) {
  const key = item.month_key || item.id || "";
  const verse = buildVerseLine(item);
  return `<div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 flex-wrap">
        <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(key)}</span>
        ${item.month_name ? `<span class="px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded text-[10px] font-semibold">${escapeHtml(item.month_name)}</span>` : ""}
        ${item.phase ? `<span class="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">${escapeHtml(item.phase)}</span>` : ""}
      </div>
      <div class="flex gap-2 shrink-0">
        <button type="button" data-curr-action="edit-monthly" data-curr-key="${escapeHtml(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button>
        <button type="button" data-curr-action="delete-monthly" data-curr-key="${escapeHtml(key)}" class="text-red-600 hover:underline font-semibold">Delete</button>
      </div>
    </div>
    <h4 class="font-bold text-sm text-slate-900">${escapeHtml(item.title || "")}</h4>
    ${item.subtitle ? `<p class="text-[11px] font-medium text-slate-700">${escapeHtml(item.subtitle)}</p>` : ""}
    ${verse ? `<p class="text-[11px] text-amber-800 font-semibold">📖 ${escapeHtml(verse)}</p>` : ""}
    ${item.synopsis ? `<p class="text-slate-600 leading-relaxed">${escapeHtml(item.synopsis)}</p>` : ""}
    ${item.preacher_guide ? `<p class="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5"><strong>Guideline Pembicara:</strong> ${escapeHtml(item.preacher_guide)}</p>` : ""}
    ${renderBadges(item)}
  </div>`;
}

export function renderMonthlyThemesView(listEl, items) {
  if (!listEl) return;
  listEl.innerHTML = items.length
    ? items.map(renderSingleCard).join("")
    : `<div class="p-6 bg-white rounded-xl border border-dashed text-center text-xs text-slate-500 col-span-full">No monthly themes found.</div>`;
}
