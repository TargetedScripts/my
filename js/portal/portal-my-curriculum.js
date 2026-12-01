/*
Nama Script: js/portal/portal-my-curriculum.js
File Terkoneksi / Dipakai: js/portal/portal-my-subtabs.js, js/portal/portal-helpers.js, js/db-dj-class.js
Tujuan Script: Merender panel subtab Curriculum di dalam My Portal (ringkasan Monthly Themes, Weekly Insights, dan Daily Reflections).
*/

import { getAucklandTodayISO } from "../db-dj-class.js";
import { canManageChurchPortal } from "./portal-helpers.js";

function escText(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderCurriculumSubtabPanel(portalState) {
  const months = Array.isArray(portalState.months) ? portalState.months : [];
  const weeks = Array.isArray(portalState.weeks) ? portalState.weeks : [];
  const reflections = Array.isArray(portalState.reflections) ? portalState.reflections : [];
  const todayISO = getAucklandTodayISO();
  const currentMonthKey = todayISO.slice(0, 7);
  const activeMonth = months.find(m => m.month_key === currentMonthKey) || months[0] || null;
  const upcomingWeeks = weeks.filter(w => String(w.service_date || "") >= todayISO).slice(0, 4);
  const recentRefs = [...reflections]
    .sort((a, b) => String(b.reflection_date || b.devotion_date || b.id || "").localeCompare(String(a.reflection_date || a.devotion_date || a.id || "")))
    .slice(0, 3);
  const canEdit = canManageChurchPortal(portalState.profile);

  const weeksHtml = upcomingWeeks.length ? upcomingWeeks.map(w => `
    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
      <div class="flex items-center justify-between gap-2 text-[11px]">
        <span class="font-mono font-bold text-slate-900">${escText(w.service_date || "-")}</span>
        ${w.speaker ? `<span class="font-semibold text-blue-800">${escText(w.speaker)}</span>` : ""}
      </div>
      <p class="font-bold text-xs text-slate-900">${escText(w.title || "Untitled Week")}</p>
      ${w.scripture_reading || w.key_verse ? `<p class="text-[11px] text-slate-600">${escText(w.scripture_reading || "")}${w.key_verse ? ` • ${escText(w.key_verse)}` : ""}</p>` : ""}
    </div>
  `).join("") : `<p class="text-xs text-slate-500">No upcoming weekly curriculum items available.</p>`;

  const refsHtml = recentRefs.length ? recentRefs.map(r => {
    const rDate = r.reflection_date || r.devotion_date || r.id || "-";
    return `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <span class="font-mono font-bold text-amber-900">${escText(rDate)}</span>
          ${r.scripture ? `<span class="font-semibold text-slate-600">${escText(r.scripture)}</span>` : ""}
        </div>
        <p class="font-bold text-xs text-slate-900">${escText(r.title || "Daily Reflection")}</p>
      </div>
    `;
  }).join("") : `<p class="text-xs text-slate-500">No reflections loaded yet.</p>`;

  return `
    <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-bold text-sm text-slate-900">Curriculum</h3>
          <p class="text-[11px] text-slate-500">Monthly themes, weekly teaching outlines &amp; daily reflections</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[11px] font-mono text-slate-500">${months.length} months • ${weeks.length} weeks • ${reflections.length} reflections</span>
          ${canEdit ? `<button type="button" data-jump-tab="curriculum" class="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px]">Open Content Tab →</button>` : ""}
        </div>
      </div>
      <div class="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1">
        <p class="text-[10px] font-extrabold uppercase tracking-wider text-amber-900">Current Monthly Theme</p>
        ${activeMonth ? `
          <p class="font-bold text-sm text-slate-900">${escText(activeMonth.month_key || "")} — ${escText(activeMonth.title || "Untitled Theme")}</p>
          ${activeMonth.description ? `<p class="text-slate-700 leading-relaxed">${escText(activeMonth.description)}</p>` : ""}
        ` : `<p class="text-slate-500">No monthly theme found.</p>`}
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="space-y-2">
          <h4 class="font-bold text-xs text-slate-900">Upcoming Weekly Outlines</h4>
          <div class="space-y-2">${weeksHtml}</div>
        </div>
        <div class="space-y-2">
          <h4 class="font-bold text-xs text-slate-900">Latest Daily Reflections</h4>
          <div class="space-y-2">${refsHtml}</div>
        </div>
      </div>
    </div>
  `;
}
