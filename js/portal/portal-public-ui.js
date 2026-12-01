/*
Nama Script: js/portal/portal-public-ui.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-helpers.js, js/db-dj-class.js
Tujuan Script: Merender Church Portal, Announcement Board, dan daftar kelas Discipleship Journey (DJ) publik.
*/

import { DJ_LEVEL_ORDER, normalizeDjKey, getAucklandTodayISO, isDjOfferingDisabled, isDjOfferingHidden, isRegistrationOpen } from "../db-dj-class.js";
import { esc, formatDisplayDate, canManageChurchPortal, getPrereqLabelForLevel, getFacilitatorDisplayName } from "./portal-helpers.js";

function getAnnouncementCategoryBadge(cat) {
  const c = String(cat || "General").toLowerCase();
  if (c.includes("roster")) return "bg-blue-50 text-blue-800 border-blue-200";
  if (c.includes("service")) return "bg-amber-50 text-amber-900 border-amber-200";
  if (c.includes("urgent")) return "bg-red-50 text-red-800 border-red-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export function getVisibleDjOfferings(state) {
  return state.djOfferings.filter(o => !isDjOfferingHidden(o) && !isDjOfferingDisabled(o));
}

export function renderAnnouncementBoard(state) {
  const listEl = document.getElementById("church-announcements-list");
  if (!listEl) return;
  if (!state.announcements.length) {
    listEl.innerHTML = `<div class="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">No internal announcements posted yet.</div>`;
    return;
  }
  listEl.innerHTML = state.announcements.map(a => `
    <div class="p-3.5 rounded-xl border ${a.pinned ? "border-amber-300 bg-amber-50/40" : "border-slate-200 bg-white"} space-y-1.5 text-xs">
      <div class="flex items-start justify-between gap-2"><div class="flex items-center gap-1.5 flex-wrap">${a.pinned ? `<span class="px-2 py-0.5 bg-amber-400 text-slate-950 font-extrabold rounded text-[10px]">PINNED</span>` : ""}<span class="px-2 py-0.5 border rounded font-semibold text-[10px] ${getAnnouncementCategoryBadge(a.category)}">${esc(a.category || "General")}</span><span class="font-mono text-[11px] text-slate-500">${esc(formatDisplayDate(a.announcement_date || ""))}</span></div></div>
      <h4 class="font-bold text-sm text-slate-900">${esc(a.title)}</h4>
      <p class="text-slate-700 whitespace-pre-line leading-relaxed">${esc(a.body)}</p>
      ${a.author_name ? `<p class="text-[11px] text-slate-400">Posted by ${esc(a.author_name)}</p>` : ""}
    </div>
  `).join("");
}

export function renderPublicDjClasses(state) {
  const container = document.getElementById("public-dj-classes-section");
  if (!container) return;
  const todayISO = getAucklandTodayISO();
  const discipleDoc = state.profile?.discipleDoc;
  const isMember = Boolean(discipleDoc?.id) && !discipleDoc?._isAdminFallback;
  const visibleOfferings = getVisibleDjOfferings(state).sort((a, b) => ((isRegistrationOpen(a, todayISO) ? 0 : 1) - (isRegistrationOpen(b, todayISO) ? 0 : 1)) || String(b.created_at_iso || b.registration_open_date || "").localeCompare(String(a.created_at_iso || a.registration_open_date || "")));
  const levelBadge = key => ({ lead: "bg-purple-100 text-purple-900 border-purple-200", serve: "bg-blue-100 text-blue-900 border-blue-200", grow: "bg-emerald-100 text-emerald-900 border-emerald-200" }[normalizeDjKey(key)] || "bg-amber-100 text-amber-900 border-amber-200");

  const cardsHtml = visibleOfferings.length ? visibleOfferings.map(o => {
    const isOpen = isRegistrationOpen(o, todayISO);
    const isDone = String(o.status || "").toLowerCase() === "completed";
    const chapters = Array.isArray(o.chapters) ? o.chapters : [];
    const enrolledCount = state.allDjEnrollments.filter(e => e.offering_id === o.id).length;
    const levelKey = normalizeDjKey(o.class_key || o.class_name || "come");
    const levelLabel = o.class_name || (levelKey.charAt(0).toUpperCase() + levelKey.slice(1));
    const alreadyEnrolled = isMember && state.allDjEnrollments.some(e => e.offering_id === o.id && e.disciple_id === discipleDoc.id);
    const actionHtml = alreadyEnrolled ? `<span class="text-[11px] text-blue-700 font-semibold">✅ Enrolled in this class</span>` : isOpen ? `<button type="button" data-enroll-dj="${esc(o.id)}" class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px]">Enroll Class</button>` : `<span class="text-[11px] text-slate-400 font-medium">${isDone ? "Class finished" : "Registration closed"}</span>`;

    return `<div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs"><div class="flex items-center justify-between gap-2 flex-wrap"><span class="px-2 py-0.5 rounded-full border font-bold text-[10px] ${levelBadge(levelKey)}">DJ: ${esc(levelLabel)}</span><span class="px-2 py-0.5 rounded-full font-extrabold text-[10px] ${isDone ? "bg-slate-200 text-slate-700" : isOpen ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}">${isDone ? "COMPLETED" : isOpen ? "OPEN" : "CLOSED"}</span></div><h4 class="font-bold text-sm text-slate-900">${esc(o.class_title || `${levelLabel} Class`)}</h4><p class="text-[11px] text-slate-700">Facilitator: <strong>${esc(getFacilitatorDisplayName(o, state.allDisciples))}</strong></p><p class="text-[11px] text-slate-600">Prereq: <strong>${esc(getPrereqLabelForLevel(levelKey))}</strong> • Chapters: <strong>${chapters.filter(c => c.completed === true).length}/${chapters.length}</strong> • Enrolled: <strong>${enrolledCount}</strong></p>${(o.registration_open_date || o.registration_close_date) ? `<p class="text-[10px] font-mono text-slate-500">Reg: ${esc(formatDisplayDate(o.registration_open_date || ""))} → ${esc(formatDisplayDate(o.registration_close_date || ""))}</p>` : ""}<div class="pt-1 flex items-center justify-between gap-2">${actionHtml}</div></div>`;
  }).join("") : `<p class="text-xs text-slate-500 col-span-full">No visible DJ classes currently published.</p>`;

  container.innerHTML = `<div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="font-bold text-sm text-slate-900">🎓 Discipleship Journey (DJ) Classes</h3><p class="text-[11px] text-slate-500">Sequential path: ${DJ_LEVEL_ORDER.map(k => k.toUpperCase()).join(" → ")}</p></div><span class="text-[11px] font-semibold text-slate-500">${visibleOfferings.length} visible</span></div><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${cardsHtml}</div></div>`;
}

export function renderPublicFeed(state) {
  const panel = document.getElementById("panel-public");
  if (!panel) return;
  const isEditorOpen = Boolean(document.getElementById("church-profile-editor")) && !document.getElementById("church-profile-editor")?.classList.contains("hidden");
  const todayISO = getAucklandTodayISO();
  const currentMonthKey = todayISO.slice(0, 7);
  const cp = state.churchProfile;
  const isManager = canManageChurchPortal(state.profile);
  const activeMonth = state.months.find(m => m.month_key === currentMonthKey) || state.months.find(m => m.month_key >= currentMonthKey) || state.months[0];
  const sortedWeeks = [...state.weeks].sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
  const nextService = sortedWeeks.find(w => (w.service_date || "") >= todayISO) || sortedWeeks[sortedWeeks.length - 1] || null;
  const normalizedRef = state.reflections.map(d => ({ ...d, _date: d.reflection_date || d.devotion_date || d.id || "" })).sort((a, b) => a._date.localeCompare(b._date));
  const todayRef = normalizedRef.find(d => d._date === todayISO) || normalizedRef.find(d => d._date >= todayISO) || normalizedRef[normalizedRef.length - 1] || null;
  const snap = state.snapshot;

  panel.innerHTML = `
    <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-5 rounded-2xl shadow-md space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4"><div class="space-y-1.5"><div class="flex flex-wrap items-center gap-2"><span class="inline-block text-[10px] uppercase tracking-widest px-2.5 py-1 bg-amber-500 text-slate-950 font-extrabold rounded-full">${esc(cp.name)}</span><span class="text-[11px] font-mono text-slate-300 bg-white/10 px-2.5 py-0.5 rounded-full">${esc(cp.service_day)} • ${esc(cp.service_time)}</span></div><h2 class="text-xl sm:text-2xl font-extrabold tracking-tight">Church Portal & Internal Hub</h2><p class="text-xs text-slate-300">📍 ${esc(cp.address)}</p></div><div class="flex flex-wrap items-center gap-2 shrink-0"><a href="${esc(cp.website_url || "https://ifgfpalmy.org")}" target="_blank" rel="noopener" class="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl text-xs font-semibold transition">🌐 Public Website (ifgfpalmy.org) ↗</a>${isManager ? `<button type="button" id="btn-toggle-church-profile" class="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition">⚙️ Church Info</button>` : ""}</div></div>
      ${isManager ? `<div id="church-profile-editor" class="${isEditorOpen ? "" : "hidden"} bg-slate-950/70 border border-white/15 rounded-xl p-4 text-xs"><form id="form-church-profile" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end"><div><label class="text-slate-300 font-semibold">Church Name</label><input type="text" id="cp-name" value="${esc(cp.name)}" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white mt-1" /></div><div><label class="text-slate-300 font-semibold">Service Day</label><input type="text" id="cp-day" value="${esc(cp.service_day)}" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white mt-1" /></div><div><label class="text-slate-300 font-semibold">Service Time</label><input type="text" id="cp-time" value="${esc(cp.service_time)}" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white mt-1" /></div><div><label class="text-slate-300 font-semibold">Address</label><input type="text" id="cp-address" value="${esc(cp.address)}" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white mt-1" /></div><div class="flex gap-2"><div class="flex-1"><label class="text-slate-300 font-semibold">Website URL</label><input type="url" id="cp-website" value="${esc(cp.website_url)}" class="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white mt-1" /></div><button type="submit" class="self-end px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg">Save</button></div></form></div>` : ""}
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="lg:col-span-2 space-y-4"><div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3"><div class="flex items-center justify-between gap-2"><div><h3 class="font-bold text-sm text-slate-900">📢 Announcement Board</h3><p class="text-[11px] text-slate-500">Internal updates, roster reminders & church notices</p></div><span class="text-[11px] font-semibold text-slate-500">${state.announcements.length} active</span></div><div id="church-announcements-list" class="space-y-2.5"></div></div><div id="public-dj-classes-section"></div><div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5"><div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">🗓️ Next Sunday Service</h3>${activeMonth ? `<span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">${esc(activeMonth.month_key)} • ${esc(activeMonth.title)}</span>` : ""}</div>${nextService ? `<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"><div class="flex flex-wrap items-center justify-between gap-2"><div class="flex items-center gap-2"><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded">${esc(formatDisplayDate(nextService.service_date))}</span><span class="font-semibold text-slate-700">${esc(cp.service_time)}</span></div>${nextService.speaker ? `<span class="font-bold px-2.5 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-full">🎙️ ${esc(nextService.speaker)}</span>` : ""}</div><h4 class="font-bold text-base text-slate-900">${esc(nextService.title)}</h4>${(nextService.scripture_reading || nextService.key_verse) ? `<p class="text-slate-600">📖 ${esc(nextService.scripture_reading || "")}${nextService.key_verse ? ` • ${esc(nextService.key_verse)}` : ""}</p>` : ""}</div>` : `<p class="text-xs text-slate-500">No upcoming Sunday service scheduled yet.</p>`}</div></div>
      <div class="space-y-4"><div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5"><div class="flex items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">✨ Today's Reflection</h3><span class="text-[10px] font-extrabold px-2 py-0.5 bg-amber-400 text-slate-950 rounded-full">${esc(formatDisplayDate(todayRef?._date || todayISO))}</span></div>${todayRef ? `<div class="space-y-1.5 text-xs">${todayRef.scripture ? `<p class="font-bold text-amber-800">${esc(todayRef.scripture)}</p>` : ""}<h4 class="font-bold text-sm text-slate-900">${esc(todayRef.title)}</h4><p class="text-slate-700 line-clamp-5 leading-relaxed">${esc(todayRef.reflection)}</p><div class="pt-1 flex items-center justify-between text-[11px]"><a href="${esc(cp.website_url || "https://ifgfpalmy.org")}" target="_blank" rel="noopener" class="font-semibold text-blue-700 hover:underline">Read full on website ↗</a>${isManager ? `<button type="button" data-jump-tab="curriculum" class="font-semibold text-slate-700 hover:underline">Manage →</button>` : ""}</div></div>` : `<p class="text-xs text-slate-500">Daily reflection will be published soon.</p>`}</div><div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3"><h3 class="font-bold text-sm text-slate-900">📊 Ministry Hub Snapshot</h3><div class="grid grid-cols-3 gap-2 text-center"><div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200"><p class="text-lg font-extrabold text-slate-900">${snap.activeDisciples}</p><p class="text-[10px] font-semibold text-slate-500 uppercase">Active Disciples</p></div><div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200"><p class="text-lg font-extrabold text-slate-900">${snap.departmentsCount}</p><p class="text-[10px] font-semibold text-slate-500 uppercase">Departments</p></div><div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200"><p class="text-lg font-extrabold text-slate-900">${snap.rolesCount}</p><p class="text-[10px] font-semibold text-slate-500 uppercase">Ministry Roles</p></div></div>${isManager ? `<div class="grid grid-cols-2 gap-2 pt-1 text-xs"><button type="button" data-jump-tab="roster" class="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-center">📅 Sunday Roster</button><button type="button" data-jump-tab="disciples" class="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-center">Disciples (360°)</button></div>` : ""}</div></div>
    </div>
  `;
  renderAnnouncementBoard(state);
  renderPublicDjClasses(state);
}
