/**
 * Nama Script: js/portal/portal-member-duties.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js, js/db-dj-class.js, js/db-portal.js, js/db-roster.js
 * Tujuan Script: Merender daftar tugas pelayanan & tanggal tidak tersedia (blockout) serta mendaftarkan window handler aksi anggota.
 */

import { normalizeDjKey, isDjOfferingDisabled, isDjOfferingHidden, validateDjEnrollmentEligibility, registerDiscipleToDjClass, getAllDjEnrollments } from "../db-dj-class.js";
import { esc, formatDisplayDate } from "./portal-helpers.js";
import { renderPublicDjClasses } from "./portal-public-ui.js";
import { renderMyDjClassesSection } from "./portal-member-dj.js";

export function renderMyDuties(state) {
  const container = document.getElementById("my-duties-list");
  if (!container) return;
  const duties = Array.isArray(state?.myDuties) ? state.myDuties : [];
  if (!duties.length) { container.innerHTML = `<p class="text-xs text-slate-500">No upcoming ministry duties scheduled.</p>`; return; }
  container.innerHTML = duties.map((d) => {
    const dateStr = esc(formatDisplayDate(d.date || d.service_date || ""));
    const roleStr = esc(d.role_name || d.role || "Ministry Duty");
    const deptStr = esc(d.department_name || d.department || "");
    const status = String(d.status || "Pending");
    const badgeCls = status === "Confirmed" ? "bg-emerald-100 text-emerald-800" : status === "Declined" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800";
    return `<div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"><div><span class="font-mono font-bold text-slate-900">${dateStr}</span> • <span class="font-semibold text-slate-800">${roleStr}</span>${deptStr ? ` <span class="text-slate-500">(${deptStr})</span>` : ""}</div><div class="flex items-center gap-1.5"><span class="px-2 py-0.5 rounded-full font-bold text-[10px] ${badgeCls}">${esc(status)}</span><button type="button" onclick="window.respondMyDuty('${esc(d.id)}','Confirmed')" class="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold hover:bg-emerald-700">Confirm</button><button type="button" onclick="window.respondMyDuty('${esc(d.id)}','Declined')" class="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-semibold hover:bg-slate-300">Decline</button></div></div>`;
  }).join("");
}

export function renderMyBlockouts(state) {
  const container = document.getElementById("my-blockouts-list");
  if (!container) return;
  if (!state.myBlockouts.length) { container.innerHTML = `<p class="text-xs text-slate-500">No upcoming unavailable dates set.</p>`; return; }
  container.innerHTML = state.myBlockouts.map((b) => {
    const rangeLabel = !b.end_date || b.start_date === b.end_date ? formatDisplayDate(b.start_date) : `${formatDisplayDate(b.start_date)} → ${formatDisplayDate(b.end_date)}`;
    return `<div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between gap-2 text-xs"><div><span class="font-mono font-bold text-red-700">${esc(rangeLabel)}</span>${b.reason ? `<span class="text-slate-600 ml-1.5">— ${esc(b.reason)}</span>` : ""}</div><button type="button" onclick="window.deleteMyBlockout('${esc(b.id)}')" class="text-red-600 hover:underline font-medium shrink-0">Remove</button></div>`;
  }).join("");
}

export function registerMemberPortalWindowHandlers(state, onRefresh) {
  window.enrollDjFromMyPortal = async (offeringId) => {
    const discipleDoc = state.profile?.discipleDoc;
    if (!discipleDoc || discipleDoc._isAdminFallback) return;
    const offering = state.djOfferings.find((o) => o.id === offeringId);
    if (!offering || isDjOfferingDisabled(offering) || isDjOfferingHidden(offering)) return alert("This DJ class is no longer available for enrollment.");
    const levelKey = normalizeDjKey(offering.class_key || offering.class_name);
    const eligibility = validateDjEnrollmentEligibility(discipleDoc, levelKey, state.allDjEnrollments);
    if (!eligibility.allowed) return alert(eligibility.message);
    try {
      const res = await registerDiscipleToDjClass({ offering, disciple: discipleDoc, allEnrollments: state.allDjEnrollments });
      state.allDjEnrollments = await getAllDjEnrollments().catch(() => []);
      alert(res?.alreadyRegistered ? `You are already enrolled in ${offering.class_title || offering.class_name || "this DJ class"}.` : `Successfully enrolled in ${offering.class_title || offering.class_name || "DJ Class"}!`);
      renderPublicDjClasses(state);
      renderMyDjClassesSection(state);
    } catch (err) { alert(err?.message || "Failed to enroll in DJ class."); }
  };
  window.respondMyDuty = async (assignmentId, status) => {
    try {
      const { respondToAssignment } = await import("../db-portal.js");
      await respondToAssignment(assignmentId, status);
      await onRefresh();
    } catch (err) { alert("Failed to update duty status: " + (err?.message || err)); }
  };
  window.deleteMyBlockout = async (id) => {
    try {
      const { deleteUnavailability } = await import("../db-roster.js");
      await deleteUnavailability(id);
      await onRefresh();
    } catch (err) { alert("Failed to remove unavailable date: " + (err?.message || err)); }
  };
}
