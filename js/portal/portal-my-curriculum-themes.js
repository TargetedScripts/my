/*
Nama Script: js/portal/portal-my-curriculum-themes.js
File Terkoneksi / Dipakai: ./portal-my-curriculum.js, ../curriculum/curriculum-data.js
Tujuan Script: Merender daftar Monthly Themes dan Weekly Themes Guideline pada sub-tab Curriculum di My Portal.
*/

import { getMergedMonthlyThemes, formatDateDDMMYYYY } from "../curriculum/curriculum-data.js";

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderMonthlySubtab(state) {
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl) return;
  const yearFilter = document.getElementById("curr-year-filter")?.value || state.yearFilter || "ALL";
  state.yearFilter = yearFilter;

  const items = getMergedMonthlyThemes(state.monthlyItems).filter(item => {
    if (yearFilter === "ALL") return true;
    return String(item.month_key || "").startsWith(yearFilter);
  });

  if (!items.length) {
    listEl.innerHTML = `<div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 col-span-full text-center">No Monthly Themes found for ${esc(yearFilter)}.</div>`;
    return;
  }

  listEl.innerHTML = items.map(m => `
    <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(m.month_key || "")}</span>
        <span class="text-[11px] font-semibold text-slate-500">${esc(m.month_name || "")}</span>
      </div>
      <h5 class="font-bold text-sm text-slate-900">${esc(m.title || "")}</h5>
      ${m.subtitle ? `<p class="text-amber-800 font-medium">${esc(m.subtitle)}</p>` : ""}
      ${m.scripture ? `<p class="text-[11px] text-slate-600">📖 ${esc(m.scripture)}</p>` : ""}
      ${m.synopsis ? `<p class="text-slate-600 leading-relaxed">${esc(m.synopsis)}</p>` : ""}
      ${m.preacher_guideline ? `<p class="text-[11px] text-slate-700 pt-1 border-t border-slate-100">🎤 ${esc(m.preacher_guideline)}</p>` : ""}
    </div>
  `).join("");
}

export function renderWeeklySubtab(state) {
  const listEl = document.getElementById("curr-weekly-list");
  if (!listEl) return;
  const monthFilter = document.getElementById("curr-weekly-month-filter")?.value || state.weeklyMonthFilter || "ALL";
  state.weeklyMonthFilter = monthFilter;

  const items = [...(state.weeklyItems || [])]
    .sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")))
    .filter(w => {
      if (monthFilter === "ALL") return true;
      return String(w.month_key || w.service_date || "").startsWith(monthFilter);
    });

  if (!items.length) {
    listEl.innerHTML = `<div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 text-center">No Weekly Themes Guidelines found for ${esc(monthFilter)}.</div>`;
    return;
  }

  listEl.innerHTML = items.map(w => `
    <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(formatDateDDMMYYYY(w.service_date || ""))}</span>
          ${w.speaker ? `<span class="text-[11px] font-semibold text-blue-800">🎙️ ${esc(w.speaker)}</span>` : ""}
        </div>
        <span class="text-[11px] text-slate-500">${esc(w.month_key || String(w.service_date || "").slice(0, 7))}</span>
      </div>
      <h5 class="font-bold text-sm text-slate-900">${esc(w.title || "")}</h5>
      ${w.scripture_reading || w.key_verse ? `<p class="text-[11px] font-medium text-amber-800">📖 ${esc(w.scripture_reading || "")}${w.key_verse ? ` • ${esc(w.key_verse)}` : ""}</p>` : ""}
    </div>
  `).join("");
}
