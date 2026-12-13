/**
 * Nama Script: js/portal/portal-dj-enrollment-box.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js, js/portal/portal-public-ui.js, js/db-dj-class.js
 * Tujuan Script: Merender DJ Class Enrollment Box sebagai accordion di sub-tab Profile dengan pengecekan kelas terbuka dan status kelulusan DJ pengguna.
 */

import {
  DJ_LEVEL_ORDER, normalizeDjKey, getAucklandTodayISO, isRegistrationOpen,
  isDjLevelCompleted, getHighestCompletedDjLevel, validateDjEnrollmentEligibility,
  registerDiscipleToDjClass, getAllDjEnrollments
} from "../db-dj-class.js";
import { esc, formatDisplayDate, getFacilitatorDisplayName } from "./portal-helpers.js";
import { getVisibleDjOfferings, renderPublicDjClasses } from "./portal-public-ui.js";

const BOX_ID = "myportal-dj-enrollment-box";

function isLevelGraduatedForUser(discipleDoc, allEnrollments, levelKey) {
  const idx = DJ_LEVEL_ORDER.indexOf(levelKey);
  if (idx < 0) return false;
  if (isDjLevelCompleted(discipleDoc, levelKey, allEnrollments)) return true;
  const highest = getHighestCompletedDjLevel(discipleDoc, allEnrollments);
  return (highest ? DJ_LEVEL_ORDER.indexOf(highest) : -1) >= idx;
}

function renderOfferingAction(offering, state, discipleDoc, todayISO) {
  const levelKey = normalizeDjKey(offering.class_key || offering.class_name || "come");
  const enrollments = state.allDjEnrollments || [];
  if (isLevelGraduatedForUser(discipleDoc, enrollments, levelKey)) {
    return `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Completed</span>`;
  }
  const existing = enrollments.find((e) => e.disciple_id === discipleDoc.id && e.offering_id === offering.id);
  if (existing) {
    return `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900">${esc(existing.status || "Enrolled")}</span>`;
  }
  if (!isRegistrationOpen(offering, todayISO)) return `<span class="text-[10px] font-semibold text-slate-400">Closed</span>`;
  const eligibility = validateDjEnrollmentEligibility(discipleDoc, levelKey, enrollments);
  if (!eligibility.allowed) return `<span class="text-[10px] font-semibold text-amber-700">${esc(eligibility.message || "Prereq required")}</span>`;
  return `<button type="button" data-profile-dj-enroll="${esc(offering.id)}" class="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold">Enroll</button>`;
}

export function hideDjEnrollmentBox() {
  document.querySelectorAll(`#${BOX_ID}`).forEach((el) => el.classList.add("hidden"));
}

export function renderDjEnrollmentBox(bodyEl, state) {
  if (!bodyEl) return;
  const discipleDoc = state?.profile?.discipleDoc;
  if (state?.activeMySubtab !== "profile" || !discipleDoc || discipleDoc._isAdminFallback) {
    hideDjEnrollmentBox();
    return;
  }

  const existing = Array.from(document.querySelectorAll(`#${BOX_ID}`));
  const box = existing[0] || document.createElement("div");
  box.id = BOX_ID;
  existing.slice(1).forEach((d) => d.remove());

  const isOpen = box.dataset.open === "true";
  const todayISO = getAucklandTodayISO();
  const openOfferings = getVisibleDjOfferings(state).filter((o) => isRegistrationOpen(o, todayISO));

  const rowsHtml = openOfferings.length
    ? openOfferings.map((o) => {
        const levelKey = normalizeDjKey(o.class_key || o.class_name || "come");
        const levelLabel = o.class_name || levelKey.charAt(0).toUpperCase() + levelKey.slice(1);
        const facName = getFacilitatorDisplayName(o, state.allDisciples || []);
        const dateRange = (o.registration_open_date || o.registration_close_date)
          ? ` • ${esc(formatDisplayDate(o.registration_open_date || ""))} → ${esc(formatDisplayDate(o.registration_close_date || ""))}` : "";
        return `<div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"><div class="space-y-0.5"><div class="flex items-center gap-2 flex-wrap"><span class="font-bold text-slate-900">${esc(o.class_title || `${levelLabel} Class`)}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">DJ: ${esc(levelLabel)}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">OPEN</span></div><p class="text-[11px] text-slate-600">Facilitator: <strong>${esc(facName)}</strong>${dateRange}</p></div><div class="shrink-0">${renderOfferingAction(o, state, discipleDoc, todayISO)}</div></div>`;
      }).join("")
    : `<p class="text-xs text-slate-500">No open DJ class enrollment right now.</p>`;

  box.className = "bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm";
  box.classList.remove("hidden");
  box.innerHTML = `<button type="button" data-dj-enroll-accordion-toggle="true" aria-expanded="${String(isOpen)}" class="w-full flex items-center justify-between gap-2 text-left"><span class="font-bold text-sm text-slate-900">🎓 DJ Class Enrollment</span><span class="inline-flex items-center gap-2 text-xs text-slate-600"><span class="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[11px]">${openOfferings.length} open</span><span class="font-mono text-slate-500">${isOpen ? "−" : "+"}</span></span></button>
    <div data-dj-enroll-accordion-body="true" class="${isOpen ? "" : "hidden "}mt-3 pt-3 border-t border-slate-100 space-y-2"><p class="text-[11px] text-slate-500">Open Discipleship Journey classes checked against your completion status</p>${rowsHtml}</div>`;

  if (!box.dataset.enrollBound) {
    box.dataset.enrollBound = "true";
    box.addEventListener("click", async (e) => {
      if (e.target.closest("[data-dj-enroll-accordion-toggle]")) {
        box.dataset.open = box.dataset.open === "true" ? "false" : "true";
        renderDjEnrollmentBox(bodyEl, state);
        return;
      }
      const btn = e.target.closest("button[data-profile-dj-enroll]");
      if (!btn) return;
      const offeringId = btn.dataset.profileDjEnroll;
      const offering = (state.djOfferings || []).find((o) => o.id === offeringId);
      if (!offering || !state.profile?.discipleDoc) return;
      btn.disabled = true;
      try {
        const res = await registerDiscipleToDjClass({ offering, disciple: state.profile.discipleDoc, allEnrollments: state.allDjEnrollments || [] });
        state.allDjEnrollments = await getAllDjEnrollments().catch(() => []);
        alert(res?.alreadyRegistered ? `You are already enrolled in ${offering.class_title || offering.class_name || "this DJ class"}.` : `Successfully enrolled in ${offering.class_title || offering.class_name || "DJ Class"}!`);
        box.dataset.open = "true";
        renderPublicDjClasses(state);
        renderDjEnrollmentBox(bodyEl, state);
      } catch (err) {
        console.error("[portal-dj-enrollment-box] Enroll error:", err);
        alert(err?.message || "Failed to enroll in DJ class.");
      } finally { btn.disabled = false; }
    });
  }

  bodyEl.appendChild(box);
}
