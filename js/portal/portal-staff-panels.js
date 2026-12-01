/*
Nama Script: js/portal/portal-staff-panels.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-helpers.js, js/portal/portal-public-ui.js, js/portal/portal-member-ui.js, js/db-roster.js, js/db-dj-class.js
Tujuan Script: Merender dan mengurus panel Department Roster Manager, Announcement Manager, serta DJ Facilitator Teaching Panel di My Portal.
*/

import { getAssignmentsByDate, upsertAssignment, deleteAssignment } from "../db-roster.js";
import { DJ_LEVEL_ORDER, normalizeDjKey, getAucklandTodayISO, isDjOfferingDisabled, isDjOfferingHidden, getAllDjOfferings, getAllDjEnrollments, getEnrollmentsByOffering, updateDjClassOffering, setDjRegistrationClosed, setDjOfferingHidden, setDjOfferingDisabled, registerDiscipleToDjClass, removeDiscipleFromDjClass, updateDjChapterCompletion } from "../db-dj-class.js";
import { LEGACY_SINGER_NAMES, esc, formatDisplayDate, isUniversalSharedTask, buildRoleSlots, roleMatchesDept, isSystemAdminUser, canManageChurchPortal, canManageAnnouncements, canManageDjClasses, getFacilitatorDisplayName } from "./portal-helpers.js";
import { renderPublicDjClasses } from "./portal-public-ui.js";
import { applyMemberPortalLayoutOrder, renderMyProfileHeader, renderMyDuties, renderMyDjClassesSection } from "./portal-member-ui.js";

function findAssignmentForPortalSlot(state, role, slot) {
  const baseName = String(role?.role_name || role?.name || "").trim();
  const exact = state.dateAssignments.find(a => a.slot_key === slot.slotKey || a.role_id === slot.slotKey);
  if (exact) return exact;
  if (slot.slotIndex === 1) return state.dateAssignments.find(a => !a.slot_key && (a.role_id === role.id || a.role_name === baseName)) || null;
  return state.dateAssignments.filter(a => a.role_id === role.id || a.role_name === baseName || a.role_name === slot.displayLabel)[slot.slotIndex - 1] || null;
}

function isDiscipleUnavailableOnDate(state, discipleId, serviceDate) {
  return state.allUnavailability.find(u => u.disciple_id === discipleId && serviceDate >= (u.start_date || u.unavailable_date || "") && serviceDate <= (u.end_date || u.start_date || u.unavailable_date || ""));
}

function discipleMatchesRoleInterest(disciple, role) {
  if (isUniversalSharedTask(role)) return true;
  const target = String(role?.role_name || role?.name || "").trim().toLowerCase();
  return Boolean(target) && (Array.isArray(disciple?.ministry_interests) ? disciple.ministry_interests : []).some(i => {
    const val = String(i || "").trim().toLowerCase();
    return val === target || (target === "singer" && LEGACY_SINGER_NAMES.some(s => s.toLowerCase() === val));
  });
}

export function renderAnnouncementManagerInMyPortal(state) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  let container = document.getElementById("my-portal-announcement-manager");
  if (!container) { container = document.createElement("div"); container.id = "my-portal-announcement-manager"; bodyEl.appendChild(container); }
  if (!canManageAnnouncements(state.profile)) { container.innerHTML = ""; return; }

  const isSysAdmin = isSystemAdminUser(state.profile) || canManageChurchPortal(state.profile);
  const listHtml = state.announcements.length ? state.announcements.map(a => `<div class="p-3 rounded-xl border ${a.pinned ? "border-amber-300 bg-amber-50/40" : "border-slate-200 bg-slate-50/70"} flex items-start justify-between gap-3 text-xs"><div class="space-y-1 min-w-0"><div class="flex items-center gap-1.5 flex-wrap">${a.pinned ? `<span class="px-2 py-0.5 bg-amber-400 text-slate-950 font-extrabold rounded text-[10px]">PINNED</span>` : ""}<span class="px-2 py-0.5 border rounded font-semibold text-[10px] bg-slate-100 text-slate-700 border-slate-200">${esc(a.category || "General")}</span><span class="font-mono text-[11px] text-slate-500">${esc(formatDisplayDate(a.announcement_date || ""))}</span></div><h4 class="font-bold text-sm text-slate-900">${esc(a.title)}</h4><p class="text-slate-700 whitespace-pre-line leading-relaxed">${esc(a.body)}</p>${a.author_name ? `<p class="text-[10px] text-slate-400">Posted by ${esc(a.author_name)}</p>` : ""}</div><button type="button" data-delete-ann="${esc(a.id)}" class="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold text-[11px] shrink-0">Delete</button></div>`).join("") : `<p class="text-xs text-slate-500">No internal announcements posted yet.</p>`;

  container.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"><div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3"><div><span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-400">${isSysAdmin ? "🛡️ System Admin — Announcement Control" : "📢 Announcement Board Team"}</span><h3 class="font-bold text-base text-slate-900 mt-1">Manage Church Announcements</h3><p class="text-xs text-slate-500">Post or remove announcements displayed on the Church Portal</p></div><span class="text-xs font-bold text-slate-600">${state.announcements.length} active</span></div><form id="form-announcement" class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5 text-xs"><div class="grid grid-cols-1 sm:grid-cols-3 gap-2"><input type="text" id="ann-title" required placeholder="Announcement title..." class="sm:col-span-2 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold" /><select id="ann-category" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold"><option value="General">General</option><option value="Sunday Service">Sunday Service</option><option value="Ministry Roster">Ministry Roster</option><option value="Urgent">Urgent</option></select></div><textarea id="ann-body" rows="2" required placeholder="Write short internal notice..." class="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg"></textarea><div class="flex items-center justify-between gap-2"><label class="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"><input type="checkbox" id="ann-pinned" class="rounded border-slate-300" /> Pin to top</label><button type="submit" class="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-lg">+ Post Notice</button></div></form><div class="space-y-2">${listHtml}</div></div>`;
}

export function renderDepartmentRosterManagerInMyPortal(state) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  let container = document.getElementById("my-portal-dept-roster-manager");
  if (!container) { container = document.createElement("div"); container.id = "my-portal-dept-roster-manager"; bodyEl.appendChild(container); }
  if (!state.managedDepartments?.length) { container.innerHTML = ""; return; }

  const isSysAdmin = isSystemAdminUser(state.profile) || canManageChurchPortal(state.profile);
  const sortedWeeks = [...state.weeks].sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
  const dateOptions = sortedWeeks.map(w => `<option value="${esc(w.service_date)}" ${w.service_date === state.selectedRosterDate ? "selected" : ""}>${esc(formatDisplayDate(w.service_date))} — ${esc(w.title || "Sunday Celebration")}</option>`).join("");

  const deptCardsHtml = state.managedDepartments.map(dept => {
    const deptRoles = state.allRoles.filter(r => roleMatchesDept(r, dept));
    if (!deptRoles.length) return "";
    const expandedSlots = deptRoles.flatMap(role => buildRoleSlots(role).map(slot => ({ role, slot })));
    const filledCount = expandedSlots.filter(({ role, slot }) => Boolean(findAssignmentForPortalSlot(state, role, slot)?.disciple_id)).length;
    const rowsHtml = expandedSlots.map(({ role, slot }) => {
      const current = findAssignmentForPortalSlot(state, role, slot);
      const selectedId = current?.disciple_id || "";
      const universal = isUniversalSharedTask(role);
      const sortedDisciples = [...state.allDisciples].sort((a, b) => (!universal ? ((discipleMatchesRoleInterest(a, role) ? 0 : 1) - (discipleMatchesRoleInterest(b, role) ? 0 : 1)) : 0) || String(a.full_name || "").localeCompare(String(b.full_name || "")));
      const optionsHtml = sortedDisciples.map(d => {
        const flags = [!universal && discipleMatchesRoleInterest(d, role) ? "✨" : "", isDiscipleUnavailableOnDate(state, d.id, state.selectedRosterDate) ? "🚫 Unavail" : ""].filter(Boolean).join(" ");
        return `<option value="${esc(d.id)}" ${d.id === selectedId ? "selected" : ""}>${esc(d.full_name)}${flags ? ` (${flags})` : ""}</option>`;
      }).join("");
      const badge = selectedId ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${current?.status === "Confirmed" ? "bg-emerald-100 text-emerald-800" : current?.status === "Declined" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}">${esc(current?.status || "Assigned")}</span>` : `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">Open</span>`;
      return `<div class="py-2 border-b border-slate-100 last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"><div class="min-w-0"><p class="text-xs font-bold text-slate-900">${esc(slot.displayLabel)}</p><p class="text-[10px] text-slate-500">Min DJ: ${esc(role.min_dj_level || "Come")}</p></div><div class="flex items-center gap-2 shrink-0"><select onchange="window.assignMyPortalRosterSlot('${esc(role.id)}', '${esc(slot.slotKey)}', this.value)" class="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white max-w-[220px]"><option value="">— Unassigned —</option>${optionsHtml}</select>${badge}</div></div>`;
    }).join("");
    return `<div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2"><div class="flex items-center justify-between border-b border-slate-200 pb-1.5"><h4 class="font-bold text-xs uppercase tracking-wider text-slate-800">${esc(dept.name)}</h4><span class="text-[11px] font-bold text-slate-600">${filledCount}/${expandedSlots.length} filled</span></div><div>${rowsHtml}</div></div>`;
  }).filter(Boolean).join("");

  container.innerHTML = `<div class="bg-white p-5 rounded-2xl border-2 ${isSysAdmin ? "border-slate-900" : "border-blue-200"} shadow-sm space-y-4"><div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3"><div><span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${isSysAdmin ? "bg-slate-900 text-amber-400" : "bg-blue-100 text-blue-900"}">${isSysAdmin ? "🛡️ System Admin — Full Roster Control" : "👑 Head of Dept — Department Roster Control"}</span><h3 class="font-bold text-base text-slate-900 mt-1">${isSysAdmin ? "All Departments Sunday Roster" : `Manage Roster: ${esc(state.managedDepartments.map(d => d.name).join(", "))}`}</h3></div><div class="flex items-center gap-2 shrink-0"><label for="my-portal-roster-date" class="text-xs font-bold text-slate-700">Service Date:</label><select id="my-portal-roster-date" onchange="window.changeMyPortalRosterDate(this.value)" class="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white">${dateOptions || `<option value="">No service dates</option>`}</select></div></div><div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${deptCardsHtml || `<p class="text-xs text-slate-500 col-span-full">No active roles found for your department scope.</p>`}</div></div>`;
}

export function renderDjFacilitatorTeachingPanel(state) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  let container = document.getElementById("my-portal-dj-teaching-panel");
  if (!container) { container = document.createElement("div"); container.id = "my-portal-dj-teaching-panel"; bodyEl.appendChild(container); }
  if (!canManageDjClasses(state.profile)) { container.innerHTML = ""; return; }

  const todayISO = getAucklandTodayISO();
  const isSysAdmin = isSystemAdminUser(state.profile) || canManageChurchPortal(state.profile);
  const createFormHtml = `<form id="form-create-dj-offering" class="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200 space-y-2.5 text-xs"><p class="font-bold text-slate-900">➕ Open New DJ Class (Facilitator / System Admin)</p><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2"><div><label class="text-[10px] font-bold text-slate-600 uppercase">DJ Class Level</label><select id="dj-new-level" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold mt-0.5">${DJ_LEVEL_ORDER.map(k => `<option value="${k}">${k.charAt(0).toUpperCase() + k.slice(1)}</option>`).join("")}</select></div><div><label class="text-[10px] font-bold text-slate-600 uppercase">Batch / Title</label><input type="text" id="dj-new-title" placeholder="e.g. Come — Dec 2026" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div><div><label class="text-[10px] font-bold text-slate-600 uppercase">Registration Opens</label><input type="date" id="dj-new-open" value="${esc(todayISO)}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div><div><label class="text-[10px] font-bold text-slate-600 uppercase">Registration Closes</label><input type="date" id="dj-new-close" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div></div><div class="flex flex-wrap items-center justify-between gap-2 pt-1"><label class="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"><input type="checkbox" id="dj-new-hidden" class="rounded border-slate-300" /> Create as hidden (invisible on Church Portal until ready)</label><button type="submit" class="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-lg">🚀 Publish DJ Class</button></div></form>`;

  if (!state.djOfferings.length) {
    container.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-amber-300 shadow-sm space-y-4"><div class="border-b border-slate-200 pb-3"><span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">${isSysAdmin ? "🛡️ System Admin & Facilitator Class Maintenance" : "🎓 DJ Facilitator Teaching Panel"}</span><h3 class="font-bold text-base text-slate-900 mt-1">Discipleship Journey (DJ) Classes</h3></div>${createFormHtml}</div>`;
    return;
  }

  const offering = state.djOfferings.find(o => o.id === state.selectedDjOfferingId) || state.djOfferings[0];
  const chapters = Array.isArray(offering.chapters) ? offering.chapters : [];
  const isCompleted = String(offering.status || "").toLowerCase() === "completed";
  const isDisabled = isDjOfferingDisabled(offering);
  const isHidden = isDjOfferingHidden(offering);
  const isClosed = offering.registration_manually_closed === true;
  const facilitatorName = getFacilitatorDisplayName(offering, state.allDisciples);
  const currentLevelKey = normalizeDjKey(offering.class_key || offering.class_name || "come");
  const enrolledCount = state.selectedDjEnrollments.length;

  const offeringOptions = state.djOfferings.map(o => `<option value="${esc(o.id)}" ${o.id === offering.id ? "selected" : ""}>${esc(o.class_title || o.class_name || "DJ Class")} [${isDjOfferingDisabled(o) ? "DISABLED" : String(o.status || "OPEN").toUpperCase()} • ${state.allDjEnrollments.filter(e => e.offering_id === o.id).length} enrolled]</option>`).join("");
  const facilitatorOptions = state.allDisciples.map(d => `<option value="${esc(d.id)}" ${(offering.facilitator_id && d.id === offering.facilitator_id) || (offering.facilitator_email && String(d.email || "").trim().toLowerCase() === String(offering.facilitator_email || "").trim().toLowerCase()) ? "selected" : ""}>${esc(d.full_name)} (${esc(d.email || "no email")})</option>`).join("");
  const enrolledIds = new Set(state.selectedDjEnrollments.map(e => e.disciple_id));
  const addMemberOptions = [...state.allDisciples].filter(d => !enrolledIds.has(d.id)).sort((a, b) => String(a.full_name || "").localeCompare(String(b.full_name || ""))).map(d => `<option value="${esc(d.id)}">${esc(d.full_name)}</option>`).join("");

  const chaptersHtml = chapters.map((ch, idx) => `<div class="flex items-center justify-between gap-2 p-2.5 rounded-lg border ${ch.completed === true ? "bg-emerald-50/70 border-emerald-200" : "bg-white border-slate-200"} text-xs"><label class="flex items-center gap-2 cursor-pointer select-none min-w-0"><input type="checkbox" ${ch.completed === true ? "checked" : ""} onchange="window.toggleDjChapter('${esc(offering.id)}', ${idx}, this.checked)" class="rounded border-slate-300 text-emerald-700" /><span class="font-semibold text-slate-900 truncate">${esc(ch.title || ch.name || `Chapter ${ch.chapter_no || idx + 1}`)}</span></label><span class="text-[10px] font-mono ${ch.completed === true ? "text-emerald-700 font-bold" : "text-slate-400"} shrink-0">${ch.completed === true ? `Done (${esc(formatDisplayDate(ch.completed_date || todayISO))})` : "Pending"}</span></div>`).join("");
  const enrolledHtml = state.selectedDjEnrollments.length ? state.selectedDjEnrollments.map(en => `<div class="flex items-center justify-between gap-2 py-2 border-b border-slate-200/80 last:border-b-0 text-xs"><div class="min-w-0"><p class="font-bold text-slate-900 truncate">${esc(en.disciple_name || en.full_name || "Member")}</p><p class="text-[10px] text-slate-500">${esc(formatDisplayDate(en.enrolled_at_iso || ""))}</p></div><div class="flex items-center gap-1.5 shrink-0"><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${String(en.status || "").toLowerCase() === "completed" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}">${esc(en.status || "Enrolled")}</span><button type="button" onclick="window.removeDjEnrollment('${esc(en.id)}', '${esc(en.disciple_name || "Member")}')" class="px-2 py-0.5 rounded text-[10px] font-bold text-red-600 hover:bg-red-50 border border-red-200">✕</button></div></div>`).join("") : `<p class="text-xs text-slate-400 py-2">No enrolled participants yet.</p>`;

  container.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-amber-300 shadow-sm space-y-4"><div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3 border-b border-slate-200 pb-3"><div class="space-y-1"><div class="flex flex-wrap items-center gap-2"><span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">${isSysAdmin ? "🛡️ System Admin & Facilitator Class Maintenance" : "🎓 DJ Facilitator Teaching Panel"}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isDisabled ? "bg-slate-800 text-white" : isCompleted ? "bg-emerald-100 text-emerald-800" : isClosed ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"}">${isDisabled ? "⛔ DISABLED" : isCompleted ? "✅ COMPLETED" : isClosed ? "🔒 CLOSED" : "🟢 OPEN"}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isHidden ? "bg-purple-100 text-purple-900" : "bg-blue-50 text-blue-800"}">${isHidden ? "🙈 HIDDEN FROM PORTAL" : "👁️ VISIBLE ON PORTAL"}</span></div><div class="flex flex-wrap items-center gap-3 pt-1"><h3 class="font-bold text-base text-slate-900">${esc(offering.class_title || offering.class_name || "DJ Class")}</h3><span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-black shadow-sm"><span class="text-xl leading-none">${enrolledCount}</span><span class="text-[10px] uppercase tracking-wider">Enrolled</span></span></div><p class="text-xs text-slate-600">Facilitator: <strong>${esc(facilitatorName)}</strong> • Reg: <span class="font-mono">${esc(formatDisplayDate(offering.registration_open_date || ""))} → ${esc(formatDisplayDate(offering.registration_close_date || ""))}</span></p></div><div class="flex flex-wrap items-center gap-2 shrink-0"><select onchange="window.changeDjTeachingOffering(this.value)" class="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white max-w-[280px]">${offeringOptions}</select><button type="button" onclick="window.toggleDjEditForm()" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300">${state.djEditModeOpen ? "✖ Cancel Edit" : "✏️ Edit Class"}</button>${(!isCompleted && !isDisabled) ? `<button type="button" onclick="window.toggleDjRegistration('${esc(offering.id)}', ${!isClosed})" class="px-3 py-1.5 rounded-lg text-xs font-bold ${!isClosed ? "bg-amber-100 text-amber-900 hover:bg-amber-200" : "bg-emerald-600 text-white hover:bg-emerald-700"}">${!isClosed ? "Close Reg" : "Reopen Reg"}</button>` : ""}${isSysAdmin ? `<button type="button" onclick="window.toggleDjVisibility('${esc(offering.id)}', ${!isHidden})" class="px-3 py-1.5 rounded-lg text-xs font-bold ${isHidden ? "bg-purple-600 text-white hover:bg-purple-700" : "bg-purple-100 text-purple-900 hover:bg-purple-200"}">${isHidden ? "👁️ Show on Portal" : "🙈 Hide from Portal"}</button><button type="button" onclick="window.toggleDjDisabled('${esc(offering.id)}', ${!isDisabled})" class="px-3 py-1.5 rounded-lg text-xs font-bold ${isDisabled ? "bg-emerald-700 text-white hover:bg-emerald-800" : "bg-red-100 text-red-800 hover:bg-red-200"}">${isDisabled ? "✅ Enable Class" : "⛔ Disable Class"}</button>` : ""}</div></div>${createFormHtml}${state.djEditModeOpen ? `<form onsubmit="window.saveDjOfferingEdit(event, '${esc(offering.id)}')" class="bg-slate-50 p-4 rounded-xl border border-slate-300 space-y-3 text-xs"><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"><div><label class="text-[10px] font-bold text-slate-600 uppercase">DJ Class Level</label><select id="dj-edit-level" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold mt-0.5">${DJ_LEVEL_ORDER.map(k => `<option value="${k}" ${k === currentLevelKey ? "selected" : ""}>${k.charAt(0).toUpperCase() + k.slice(1)}</option>`).join("")}</select></div><div><label class="text-[10px] font-bold text-slate-600 uppercase">Batch / Title</label><input type="text" id="dj-edit-title" required value="${esc(offering.class_title || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div><div><label class="text-[10px] font-bold text-slate-600 uppercase">Facilitator</label><select id="dj-edit-facilitator" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5"><option value="">— Keep Current (${esc(facilitatorName)}) —</option>${facilitatorOptions}</select></div><div><label class="text-[10px] font-bold text-slate-600 uppercase">Registration Opens</label><input type="date" id="dj-edit-open" value="${esc(offering.registration_open_date || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div><div><label class="text-[10px] font-bold text-slate-600 uppercase">Registration Closes</label><input type="date" id="dj-edit-close" value="${esc(offering.registration_close_date || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div><div class="flex items-end pb-1"><label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" id="dj-edit-hidden" ${isHidden ? "checked" : ""} class="rounded border-slate-300" /> Invisible on Church Portal</label></div></div><div class="flex justify-end gap-2 pt-1"><button type="button" onclick="window.toggleDjEditForm()" class="px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold text-slate-700">Cancel</button><button type="submit" class="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-lg">💾 Save Class Changes</button></div></form>` : ""}<div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><div class="lg:col-span-2 space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-600">Chapters (${chapters.filter(c => c.completed === true).length}/${chapters.length})</h4><div class="space-y-1.5">${chaptersHtml || `<p class="text-xs text-slate-400">No chapters configured.</p>`}</div></div><div class="bg-amber-50/50 p-4 rounded-xl border-2 border-amber-300 space-y-3"><div class="flex items-center justify-between gap-2 border-b border-amber-200 pb-2"><span class="text-xs font-extrabold uppercase tracking-wider text-slate-900">Enrolled Participants</span><span class="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-2xl leading-none shadow-sm">${enrolledCount}</span></div><div class="flex items-center gap-1.5"><select id="dj-add-member-select" class="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium"><option value="">+ Select disciple to enroll...</option>${addMemberOptions}</select><button type="button" onclick="window.addMemberToDjClass('${esc(offering.id)}')" class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-lg text-xs shrink-0">Add</button></div><div>${enrolledHtml}</div></div></div></div>`;
}

export function registerStaffPanelWindowHandlers(state, refreshEnrollmentsFn, onDutyRefresh) {
  const syncAllDjViews = async () => {
    state.djOfferings = await getAllDjOfferings().catch(() => []);
    state.allDjEnrollments = await getAllDjEnrollments().catch(() => []);
    await refreshEnrollmentsFn();
    renderPublicDjClasses(state); renderMyDjClassesSection(state); renderDjFacilitatorTeachingPanel(state); applyMemberPortalLayoutOrder(state);
  };
  window.changeMyPortalRosterDate = async serviceDate => { if (!serviceDate) return; state.selectedRosterDate = serviceDate; state.dateAssignments = await getAssignmentsByDate(serviceDate).catch(() => []); renderDepartmentRosterManagerInMyPortal(state); applyMemberPortalLayoutOrder(state); };
  window.assignMyPortalRosterSlot = async (roleId, slotKey, discipleId) => {
    const role = state.allRoles.find(r => r.id === roleId);
    if (!role || !state.selectedRosterDate) return;
    const slot = buildRoleSlots(role).find(s => s.slotKey === slotKey) || buildRoleSlots(role)[0];
    const existing = findAssignmentForPortalSlot(state, role, slot);
    try {
      if (!discipleId) { if (existing?.id) await deleteAssignment(existing.id); }
      else {
        const disciple = state.allDisciples.find(d => d.id === discipleId);
        if (!disciple) return;
        const deptObj = state.allDepartments.find(d => d.id === (role.department_id || role.dept_id));
        await upsertAssignment(existing?.id || null, { service_date: state.selectedRosterDate, department_id: role.department_id || role.dept_id || "", dept_id: role.department_id || role.dept_id || "", dept_name: deptObj?.name || role.dept_name || "", role_id: role.id, slot_key: slot.slotKey, slot_index: slot.slotIndex, role_name: slot.displayLabel, disciple_id: disciple.id, disciple_name: disciple.full_name, disciple_phone: disciple.phone || "", status: "Assigned" });
      }
      state.dateAssignments = await getAssignmentsByDate(state.selectedRosterDate).catch(() => []);
      renderDepartmentRosterManagerInMyPortal(state);
      const curr = state.profile?.discipleDoc;
      if (curr?.id && !curr._isAdminFallback) {
        const { getMyAssignments } = await import("../db-portal.js");
        state.myDuties = (await getMyAssignments(curr.id).catch(() => [])).sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
        renderMyProfileHeader(state, curr); renderMyDuties(state);
      }
      applyMemberPortalLayoutOrder(state);
      if (onDutyRefresh) await onDutyRefresh();
    } catch (err) { alert("Failed to update roster slot: " + (err?.message || err)); }
  };
  window.addMemberToDjClass = async offeringId => {
    const discipleId = document.getElementById("dj-add-member-select")?.value || "";
    if (!discipleId) return alert("Please select a disciple first.");
    const offering = state.djOfferings.find(o => o.id === offeringId);
    const disciple = state.allDisciples.find(d => d.id === discipleId);
    if (!offering || !disciple) return;
    try { await registerDiscipleToDjClass({ offering, disciple, allEnrollments: state.allDjEnrollments }); await syncAllDjViews(); }
    catch (err) { alert("Failed to enroll member: " + (err?.message || err)); }
  };
  window.removeDjEnrollment = async (enrollmentId, name = "participant") => {
    if (!enrollmentId || !confirm(`Remove ${name} from this DJ class?`)) return;
    try { await removeDiscipleFromDjClass(enrollmentId); await syncAllDjViews(); }
    catch (err) { alert("Failed to remove participant: " + (err?.message || err)); }
  };
  window.changeDjTeachingOffering = async offeringId => { state.selectedDjOfferingId = offeringId; state.djEditModeOpen = false; await refreshEnrollmentsFn(); renderDjFacilitatorTeachingPanel(state); applyMemberPortalLayoutOrder(state); };
  window.toggleDjEditForm = () => { state.djEditModeOpen = !state.djEditModeOpen; renderDjFacilitatorTeachingPanel(state); applyMemberPortalLayoutOrder(state); };
  window.saveDjOfferingEdit = async (event, offeringId) => {
    event.preventDefault();
    const offering = state.djOfferings.find(o => o.id === offeringId);
    if (!offering) return;
    const facDoc = state.allDisciples.find(d => d.id === (document.getElementById("dj-edit-facilitator")?.value || ""));
    try {
      await updateDjClassOffering(offeringId, { class_key: document.getElementById("dj-edit-level")?.value || offering.class_key || "come", class_title: document.getElementById("dj-edit-title")?.value.trim() || offering.class_title, facilitator_id: facDoc?.id || offering.facilitator_id || "", facilitator_name: facDoc?.full_name || offering.facilitator_name || "", facilitator_email: facDoc?.email || offering.facilitator_email || "", registration_open_date: document.getElementById("dj-edit-open")?.value || "", registration_close_date: document.getElementById("dj-edit-close")?.value || "", is_hidden: Boolean(document.getElementById("dj-edit-hidden")?.checked) });
      state.djEditModeOpen = false;
      await syncAllDjViews();
    } catch (err) { alert("Failed to update DJ class: " + (err?.message || err)); }
  };
  window.toggleDjRegistration = async (offeringId, closedState) => { try { await setDjRegistrationClosed(offeringId, Boolean(closedState)); await syncAllDjViews(); } catch (err) { alert("Failed to update registration status: " + (err?.message || err)); } };
  window.toggleDjVisibility = async (offeringId, hiddenState) => { try { await setDjOfferingHidden(offeringId, Boolean(hiddenState)); await syncAllDjViews(); } catch (err) { alert("Failed to update class visibility: " + (err?.message || err)); } };
  window.toggleDjDisabled = async (offeringId, disabledState) => { if (!confirm(`Are you sure you want to ${disabledState ? "disable" : "enable"} this DJ class?`)) return; try { await setDjOfferingDisabled(offeringId, Boolean(disabledState)); await syncAllDjViews(); } catch (err) { alert("Failed to update class active status: " + (err?.message || err)); } };
  window.toggleDjChapter = async (offeringId, chapterIndex, completed) => {
    try {
      const res = await updateDjChapterCompletion({ offeringId, chapterIndex: Number(chapterIndex), completed: Boolean(completed), completedDate: getAucklandTodayISO() });
      await syncAllDjViews();
      if (res?.allCompleted) alert("All chapters completed! DJ class status and enrolled participants have been marked as Completed.");
    } catch (err) { alert("Failed to update chapter progress: " + (err?.message || err)); }
  };
}

export async function loadSelectedDjEnrollmentsIntoState(state) {
  if (!state.djOfferings.length) { state.selectedDjOfferingId = ""; state.selectedDjEnrollments = []; return; }
  if (!state.selectedDjOfferingId || !state.djOfferings.some(o => o.id === state.selectedDjOfferingId)) state.selectedDjOfferingId = state.djOfferings[0].id;
  state.selectedDjEnrollments = await getEnrollmentsByOffering(state.selectedDjOfferingId).catch(() => []);
}
