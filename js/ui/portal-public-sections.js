/**
 * Nama Script: js/ui/portal-public-sections.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js; memakai ./portal-public-dj.js dan ../utils/format-helpers.js
 * Tujuan Script: Merender bagian publik Church Portal (banner bersih, pengumuman, jadwal ibadah, Today's Reflection dengan tanggal & nama hari sistem Pacific/Auckland dd/mm/yyyy, dan snapshot hub).
 */

import { escapeHtml, formatDateAuckland, toIsoDateAuckland } from "../utils/format-helpers.js";
import { renderPublicDjClasses } from "./portal-public-dj.js";

function getAnnouncementBadgeClass(category) {
  const c = String(category || "General").toLowerCase();
  if (c.includes("roster")) return "bg-blue-50 text-blue-800 border-blue-200";
  if (c.includes("service")) return "bg-amber-50 text-amber-900 border-amber-200";
  if (c.includes("urgent")) return "bg-red-50 text-red-800 border-red-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function getSystemAucklandTodayISO() {
  return toIsoDateAuckland(new Date()) || new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Auckland" });
}

function formatSystemWeekdayDateLabel(todayISO) {
  const formatted = formatDateAuckland(todayISO, todayISO);
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(todayISO || ""));
  if (!parts) return formatted;
  const noonUtc = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), 12, 0, 0));
  const weekday = new Intl.DateTimeFormat("en-NZ", { weekday: "short", timeZone: "Pacific/Auckland" }).format(noonUtc);
  return `${weekday}, ${formatted}`;
}

function extractReflectionDateISO(item) {
  const raw = item?.reflection_date || item?.devotion_date || item?.date || item?.id || "";
  const isoFromHelper = toIsoDateAuckland(raw);
  if (isoFromHelper) return isoFromHelper;
  const match = String(raw).match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : "";
}

export function renderAnnouncementBoard(announcements, errorMessage = "") {
  const el = document.getElementById("church-announcements-list");
  if (!el) return;
  if (errorMessage) {
    el.innerHTML = `<div class="p-4 bg-red-50 rounded-xl border border-red-200 text-xs text-red-700">Error: ${escapeHtml(errorMessage)}</div>`;
    return;
  }
  if (!announcements?.length) {
    el.innerHTML = `<div class="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">No internal announcements posted yet.</div>`;
    return;
  }
  el.innerHTML = announcements.map(a => {
    const dateLabel = formatDateAuckland(a.announcement_date || a.created_at_iso, "-");
    return `
      <div class="p-3.5 rounded-xl border ${a.pinned ? "border-amber-300 bg-amber-50/40" : "border-slate-200 bg-white"} space-y-1.5 text-xs">
        <div class="flex items-center gap-1.5 flex-wrap">
          ${a.pinned ? `<span class="px-2 py-0.5 bg-amber-400 text-slate-950 font-extrabold rounded text-[10px]">PINNED</span>` : ""}
          <span class="px-2 py-0.5 border rounded font-semibold text-[10px] ${getAnnouncementBadgeClass(a.category)}">${escapeHtml(a.category || "General")}</span>
          <span class="font-mono text-[11px] text-slate-500">${escapeHtml(dateLabel)}</span>
        </div>
        <h4 class="font-bold text-sm text-slate-900">${escapeHtml(a.title || "")}</h4>
        <p class="text-slate-700 whitespace-pre-line leading-relaxed">${escapeHtml(a.body || "")}</p>
        ${a.author_name ? `<p class="text-[11px] text-slate-400">Posted by ${escapeHtml(a.author_name)}</p>` : ""}
      </div>
    `;
  }).join("");
}

export function renderPublicFeedSections({ state, isManager }) {
  const panel = document.getElementById("panel-public");
  if (!panel) return;
  const todayISO = getSystemAucklandTodayISO();
  const currentMonthKey = todayISO.slice(0, 7);
  const cp = state.churchProfile;
  const activeMonth = state.months.find(m => m.month_key === currentMonthKey) || state.months.find(m => m.month_key >= currentMonthKey) || state.months[0];
  const sortedWeeks = [...state.weeks].sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
  const nextService = sortedWeeks.find(w => (w.service_date || "") >= todayISO) || sortedWeeks[sortedWeeks.length - 1] || null;
  const normalizedRef = state.reflections.map(d => ({ ...d, _date: extractReflectionDateISO(d) })).sort((a, b) => a._date.localeCompare(b._date));
  const todayRef = normalizedRef.find(d => d._date === todayISO) || normalizedRef.find(d => d._date >= todayISO) || normalizedRef[normalizedRef.length - 1] || null;
  const snap = state.snapshot;
  const nextServiceDate = formatDateAuckland(nextService?.service_date, "-");
  const todayRefDate = formatSystemWeekdayDateLabel(todayISO);

  panel.innerHTML = `
    <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-5 rounded-2xl shadow-md space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-block text-[10px] uppercase tracking-widest px-2.5 py-1 bg-amber-500 text-slate-950 font-extrabold rounded-full">${escapeHtml(cp.name)}</span>
            <span class="text-[11px] font-mono text-slate-300 bg-white/10 px-2.5 py-0.5 rounded-full">${escapeHtml(cp.service_day)} • ${escapeHtml(cp.service_time)}</span>
          </div>
          <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight">Church Portal &amp; Internal Hub</h2>
          <p class="text-xs text-slate-300">${escapeHtml(cp.address)}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <a href="${escapeHtml(cp.website_url || "https://ifgfpalmy.org")}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl text-xs font-semibold transition">Public Website (ifgfpalmy.org) ↗</a>
        </div>
      </div>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="lg:col-span-2 space-y-4">
        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex items-center justify-between gap-2"><div><h3 class="font-bold text-sm text-slate-900">Announcement Board</h3><p class="text-[11px] text-slate-500">Internal updates, roster reminders &amp; church notices</p></div><span class="text-[11px] font-semibold text-slate-500">${state.announcements.length} active</span></div>
          <div id="church-announcements-list" class="space-y-2.5"></div>
        </div>
        <div id="public-dj-classes-section"></div>
        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">Next Sunday Service</h3>${activeMonth ? `<span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">${escapeHtml(activeMonth.month_key)} • ${escapeHtml(activeMonth.title)}</span>` : ""}</div>
          ${nextService ? `
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2"><div class="flex items-center gap-2"><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded">${escapeHtml(nextServiceDate)}</span><span class="font-semibold text-slate-700">${escapeHtml(cp.service_time)}</span></div>${nextService.speaker ? `<span class="font-bold px-2.5 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-full">${escapeHtml(nextService.speaker)}</span>` : ""}</div>
              <h4 class="font-bold text-base text-slate-900">${escapeHtml(nextService.title)}</h4>
              ${nextService.scripture_reading || nextService.key_verse ? `<p class="text-slate-600">${escapeHtml(nextService.scripture_reading || "")}${nextService.key_verse ? ` • ${escapeHtml(nextService.key_verse)}` : ""}</p>` : ""}
            </div>
          ` : `<p class="text-xs text-slate-500">No upcoming Sunday service scheduled yet.</p>`}
        </div>
      </div>
      <div class="space-y-4">
        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
          <div class="flex items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">Today's Reflection</h3><span class="text-[10px] font-extrabold px-2 py-0.5 bg-amber-400 text-slate-950 rounded-full">${escapeHtml(todayRefDate)}</span></div>
          ${todayRef ? `
            <div class="space-y-1.5 text-xs">
              ${todayRef.scripture ? `<p class="font-bold text-amber-800">${escapeHtml(todayRef.scripture)}</p>` : ""}
              <h4 class="font-bold text-sm text-slate-900">${escapeHtml(todayRef.title)}</h4>
              <p class="text-slate-700 line-clamp-5 leading-relaxed">${escapeHtml(todayRef.reflection)}</p>
              <div class="pt-1 flex items-center justify-between text-[11px]"><a href="${escapeHtml(cp.website_url || "https://ifgfpalmy.org")}" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-700 hover:underline">Read full on website ↗</a>${isManager ? `<button type="button" data-jump-tab="curriculum" class="font-semibold text-slate-700 hover:underline">Manage →</button>` : ""}</div>
            </div>
          ` : `<p class="text-xs text-slate-500">Daily reflection will be published soon.</p>`}
        </div>
        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <h3 class="font-bold text-sm text-slate-900">Ministry Hub Snapshot</h3>
          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200"><p class="text-lg font-extrabold text-slate-900">${snap.activeDisciples}</p><p class="text-[10px] font-semibold text-slate-500 uppercase">Active Disciples</p></div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200"><p class="text-lg font-extrabold text-slate-900">${snap.departmentsCount}</p><p class="text-[10px] font-semibold text-slate-500 uppercase">Departments</p></div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200"><p class="text-lg font-extrabold text-slate-900">${snap.rolesCount}</p><p class="text-[10px] font-semibold text-slate-500 uppercase">Ministry Roles</p></div>
          </div>
          ${isManager ? `<div class="grid grid-cols-2 gap-2 pt-1 text-xs"><button type="button" data-jump-tab="roster" class="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-center">Sunday Roster</button><button type="button" data-jump-tab="disciples" class="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-center">Disciples (360°)</button></div>` : ""}
        </div>
      </div>
    </div>
  `;
}

export { renderPublicDjClasses };
