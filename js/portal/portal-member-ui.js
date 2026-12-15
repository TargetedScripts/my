/**
 * Nama Script: js/portal/portal-member-ui.js
 * File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-helpers.js, js/portal/portal-public-ui.js, js/portal/portal-subtab-church-info.js, js/portal/portal-subtab-announcements.js, js/portal/portal-subtab-dj-syllabus.js, js/portal/portal-subtab-care-growth.js, js/portal/portal-prayer-box.js, js/portal/portal-unavailable-dates-box.js, js/portal/portal-dj-enrollment-box.js, js/portal/portal-sunday-duties-box.js, js/portal/portal-personal-profile-box.js, js/db-dj-class.js, js/db-families.js, js/ui/family-relations-modal.js
 * Tujuan Script: Merender status DJ & progress di header, mengatur visibilitas sub-tab My Portal,
 *                serta menstabilkan tata letak komponen di sub-tab Profile (termasuk duties & relasi keluarga)
 *                tanpa bocor ke sub-tab lain.
 */

import {
  DJ_LEVEL_ORDER,
  normalizeDjKey,
  getAucklandTodayISO,
  isDjOfferingDisabled,
  isDjOfferingHidden,
  isRegistrationOpen,
  isDjLevelCompleted,
  getHighestCompletedDjLevel,
  validateDjEnrollmentEligibility,
  registerDiscipleToDjClass,
  getAllDjEnrollments
} from "../db-dj-class.js";
import {
  esc,
  formatDisplayDate,
  isSystemAdminUser,
  canManageChurchPortal,
  canManageAnnouncements,
  getFacilitatorDisplayName
} from "./portal-helpers.js";
import { getVisibleDjOfferings, renderPublicDjClasses } from "./portal-public-ui.js";
import { getOrCreateChurchInfoPanel, renderChurchInfoSubtab } from "./portal-subtab-church-info.js";
import { getOrCreateAnnouncementsPanel, renderAnnouncementsSubtab } from "./portal-subtab-announcements.js";
import { getOrCreateDjSyllabusPanel, renderDjSyllabusSubtab } from "./portal-subtab-dj-syllabus.js";
import { hideCareGrowthSubtab } from "./portal-subtab-care-growth.js";
import { renderPrayerBoxSection, hidePrayerBox } from "./portal-prayer-box.js";
import { renderUnavailableDatesBox, hideUnavailableDatesBox } from "./portal-unavailable-dates-box.js";
import { renderDjEnrollmentBox, hideDjEnrollmentBox } from "./portal-dj-enrollment-box.js";
import { renderSundayDutiesBox, hideSundayDutiesBox } from "./portal-sunday-duties-box.js";
import { renderPersonalProfileBox, hidePersonalProfileBox } from "./portal-personal-profile-box.js";
import { getFamiliesByDiscipleId, getFamilyStatuses } from "../db-families.js";
import { renderMemberFamiliesCard } from "../ui/family-relations-modal.js";

function findSectionCardByChild(childEl, fallbackId) {
  if (fallbackId) {
    const direct = document.getElementById(fallbackId);
    if (direct) return direct;
  }
  if (!childEl) return null;
  const bodyEl = document.getElementById("member-selfservice-body");
  let curr = childEl.parentElement;
  while (curr && curr !== bodyEl && curr.parentElement) {
    if (curr.parentElement === bodyEl) return curr;
    curr = curr.parentElement;
  }
  return childEl.parentElement;
}

function safeAppendChild(parent, child) {
  if (!parent || !child || parent === child || child.contains(parent)) return;
  parent.appendChild(child);
}

function hideElements(els) {
  els.forEach((el) => el?.classList.add("hidden"));
}

function buildHeaderDjProgressLabel(discipleDoc = {}, djColor = "red") {
  const progress =
    discipleDoc?.dj_progress && typeof discipleDoc.dj_progress === "object"
      ? discipleDoc.dj_progress
      : {};
  const allCompleted = DJ_LEVEL_ORDER.every(
    (lvl) => String(progress[lvl] || "").trim().toLowerCase() === "completed"
  );
  if (allCompleted && Object.keys(progress).length > 0) {
    return `DJ: ${djColor.toUpperCase()} • ALL COMPLETED`;
  }
  const activeItems = [];
  for (const lvl of DJ_LEVEL_ORDER) {
    const rawVal = String(progress[lvl] || "").trim();
    if (!rawVal) continue;
    const low = rawVal.toLowerCase();
    if (low === "in progress" || low === "completed") {
      activeItems.push(`${lvl.toUpperCase()}: ${rawVal.toUpperCase()}`);
    }
  }
  if (!activeItems.length) return `DJ: ${djColor.toUpperCase()} • COME: NOT STARTED`;
  const inProgressOnly = activeItems.filter((item) => item.endsWith(": IN PROGRESS"));
  const chosen = inProgressOnly.length ? inProgressOnly : activeItems.slice(-1);
  return `DJ: ${djColor.toUpperCase()} • ${chosen.join(" • ")}`;
}

function placeActiveProfileBoxesSteadily(bodyEl) {
  const orderedIds = [
    "myportal-prayer-box",
    "myportal-unavailable-dates-box",
    "myportal-dj-enrollment-box",
    "myportal-sunday-duties-box",
    "myportal-personal-profile-box",
    "myportal-family-relations-box"
  ];
  let cursor = bodyEl.firstChild;
  for (const id of orderedIds) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains("hidden")) continue;
    if (el !== cursor) bodyEl.insertBefore(el, cursor);
    cursor = el.nextSibling;
  }
}

function hideFamilyRelationsBox() {
  document.getElementById("myportal-family-relations-box")?.classList.add("hidden");
}

async function renderMemberFamilyRelationsSection(bodyEl, state) {
  const discipleId = state?.profile?.discipleDoc?.id || "";
  let box = document.getElementById("myportal-family-relations-box");
  if (!discipleId) {
    hideFamilyRelationsBox();
    return;
  }
  if (!box) {
    box = document.createElement("div");
    box.id = "myportal-family-relations-box";
    bodyEl.appendChild(box);
  }
  try {
    const [families, statuses] = await Promise.all([
      getFamiliesByDiscipleId(discipleId),
      getFamilyStatuses()
    ]);
    if ((state?.activeMySubtab || "profile") !== "profile") {
      hideFamilyRelationsBox();
      return;
    }
    const disciplesMap = new Map(
      (Array.isArray(state?.allDisciples) ? state.allDisciples : []).map((d) => [d.id, d])
    );
    box.innerHTML = renderMemberFamiliesCard({
      families,
      statuses,
      disciplesMap,
      canManage: isSystemAdminUser(state?.profile) || canManageChurchPortal(state?.profile)
    });
    box.classList.remove("hidden");
    placeActiveProfileBoxesSteadily(bodyEl);
  } catch (err) {
    console.warn("[portal-member-ui] Failed to load family relations:", err);
  }
}

export function applyMemberPortalLayoutOrder(state) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  const activeSubtab = state?.activeMySubtab || "profile";
  const profileHeaderCard =
    document.getElementById("my-profile-card") ||
    findSectionCardByChild(document.getElementById("my-profile-name"), null);
  const dutiesCard =
    document.getElementById("my-duties-card") ||
    findSectionCardByChild(document.getElementById("my-duties-list"), null);
  const blockoutCard =
    document.getElementById("my-blockout-card") ||
    findSectionCardByChild(document.getElementById("form-my-blockout"), null);
  const profileFormCard =
    document.getElementById("my-profile-form-card") ||
    findSectionCardByChild(document.getElementById("form-my-profile"), null);
  const rosterManagerCard = document.getElementById("my-portal-dept-roster-manager");
  const announcementManagerCard = document.getElementById("my-portal-announcement-manager");
  const djTeachingCard = document.getElementById("my-portal-dj-teaching-panel");
  const myDjCard = document.getElementById("my-portal-dj-classes-card");
  const deptRolesCard = document.getElementById("my-portal-dept-roles-manager");
  const disciplesCard = document.getElementById("my-portal-disciples-manager");
  const churchInfoPanel = getOrCreateChurchInfoPanel(bodyEl);
  const announcementsPanel = getOrCreateAnnouncementsPanel(bodyEl);
  const djSyllabusPanel = getOrCreateDjSyllabusPanel(bodyEl);

  profileHeaderCard?.classList.add("hidden");
  hideElements([
    churchInfoPanel,
    announcementsPanel,
    djSyllabusPanel,
    deptRolesCard,
    disciplesCard,
    dutiesCard,
    blockoutCard,
    profileFormCard,
    myDjCard
  ]);

  if (activeSubtab !== "care-growth") hideCareGrowthSubtab();

  if (activeSubtab !== "profile") {
    hidePrayerBox();
    hideUnavailableDatesBox();
    hideDjEnrollmentBox();
    hideSundayDutiesBox();
    hidePersonalProfileBox();
    hideFamilyRelationsBox();
  }

  if (activeSubtab === "church-info") {
    renderChurchInfoSubtab(churchInfoPanel, state);
    churchInfoPanel.classList.remove("hidden");
    hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]);
    safeAppendChild(bodyEl, churchInfoPanel);
    return;
  }
  if (activeSubtab === "announcements") {
    renderAnnouncementsSubtab(announcementsPanel, state);
    announcementsPanel.classList.remove("hidden");
    hideElements([rosterManagerCard, djTeachingCard]);
    if (canManageAnnouncements(state.profile) && announcementManagerCard) {
      announcementManagerCard.classList.remove("hidden");
      safeAppendChild(bodyEl, announcementManagerCard);
    } else {
      announcementManagerCard?.classList.add("hidden");
    }
    safeAppendChild(bodyEl, announcementsPanel);
    return;
  }
  if (activeSubtab === "dj-syllabus") {
    renderDjSyllabusSubtab(djSyllabusPanel, state);
    djSyllabusPanel.classList.remove("hidden");
    hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]);
    safeAppendChild(bodyEl, djSyllabusPanel);
    return;
  }
  if (activeSubtab === "dept-roles" || activeSubtab === "disciples") {
    hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]);
    const targetCard = activeSubtab === "dept-roles" ? deptRolesCard : disciplesCard;
    if (targetCard) {
      targetCard.classList.remove("hidden");
      safeAppendChild(bodyEl, targetCard);
    }
    return;
  }
  if (activeSubtab !== "profile") {
    hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]);
    return;
  }

  hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]);
  renderUnavailableDatesBox(bodyEl, state);
  renderDjEnrollmentBox(bodyEl, state);
  renderSundayDutiesBox(bodyEl, state);
  renderPersonalProfileBox(bodyEl, state, () => applyMemberPortalLayoutOrder(state));
  placeActiveProfileBoxesSteadily(bodyEl);
  renderMemberFamilyRelationsSection(bodyEl, state);

  const profileState = { ...state, activeMySubtab: "profile" };
  renderPrayerBoxSection(bodyEl, profileState)
    .then(() => {
      if ((state?.activeMySubtab || "profile") !== "profile") {
        hidePrayerBox();
        return;
      }
      placeActiveProfileBoxesSteadily(bodyEl);
    })
    .catch((err) => console.error("[portal-member-ui] Failed to render prayer box:", err));
}

export function renderMyInterestsChecklist(state, savedInterests = []) {
  const container = document.getElementById("my-interests-checklist");
  if (!container) return;
  if (!state.selectableRoles?.length) {
    container.innerHTML = `<p class="text-[11px] text-slate-500 col-span-full">No ministry roles available yet.</p>`;
    return;
  }
  const normalizedSaved = (Array.isArray(savedInterests) ? savedInterests : [])
    .map((s) => String(s || "").trim().toLowerCase())
    .filter(Boolean);
  container.classList.remove("grid", "grid-cols-1", "sm:grid-cols-2");
  container.classList.add("space-y-3");
  const byDept = new Map();
  state.selectableRoles.forEach((r) => {
    const k = r._deptName || "General Ministry";
    if (!byDept.has(k)) byDept.set(k, []);
    byDept.get(k).push(r);
  });
  container.innerHTML = Array.from(byDept.entries())
    .map(
      ([deptName, deptRoles]) => `
    <div class="space-y-1.5"><p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${esc(deptName)}</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${deptRoles
      .map((r) =>
        r._isUniversal
          ? `<label class="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-100 rounded-lg border border-slate-200 cursor-not-allowed select-none opacity-85"><span class="flex items-center gap-2 min-w-0"><input type="checkbox" name="my-interest-role" value="${esc(r._label)}" checked disabled class="rounded border-slate-300 text-slate-500" /><span class="text-xs font-medium text-slate-600 truncate">${esc(r._label)}</span></span><span class="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded shrink-0">All</span></label>`
          : `<label class="flex items-center gap-2 px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 hover:border-slate-400 cursor-pointer select-none"><input type="checkbox" name="my-interest-role" value="${esc(r._label)}" ${normalizedSaved.includes(r._label.toLowerCase()) ? "checked" : ""} class="rounded border-slate-300 text-slate-900" /><span class="text-xs font-medium text-slate-800 truncate">${esc(r._label)}</span></label>`
      )
      .join("")}</div></div>`
    )
    .join("");
}

export function renderMyProfileHeader(state, discipleDoc) {
  const djColor = String(discipleDoc?.dj_traffic_light || "red").toLowerCase();
  const headerDjStyle =
    djColor === "green"
      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
      : djColor === "amber"
      ? "bg-amber-500/20 text-amber-300 border-amber-400/30"
      : "bg-red-500/20 text-red-300 border-red-400/30";
  const headerBadge = document.getElementById("header-dj-badge");
  if (headerBadge) {
    headerBadge.className = `text-[10px] px-2 py-0.5 rounded font-bold border ${headerDjStyle}`;
    headerBadge.textContent = buildHeaderDjProgressLabel(discipleDoc, djColor);
    headerBadge.classList.remove("hidden");
  }
  const nameEl = document.getElementById("my-profile-name");
  const metaEl = document.getElementById("my-profile-meta");
  if (!nameEl || !metaEl) return;
  const djBadgeClass =
    djColor === "green"
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : djColor === "amber"
      ? "bg-amber-100 text-amber-800 border-amber-200"
      : "bg-red-100 text-red-800 border-red-200";
  const confirmedCount = (state.myDuties || []).filter((d) => d.status === "Confirmed").length;
  const roleScopeBadge =
    isSystemAdminUser(state.profile) || canManageChurchPortal(state.profile)
      ? `<span class="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-900 text-amber-400">🛡️ SYSTEM ADMIN (ALL ROSTERS)</span>`
      : state.managedDepartments.length > 0
      ? `<span class="px-2 py-0.5 rounded-full font-bold text-[10px] bg-blue-100 text-blue-900 border border-blue-200">👑 HEAD OF DEPT: ${esc(state.managedDepartments.map((d) => d.name).join(", "))}</span>`
      : "";
  nameEl.textContent = discipleDoc.full_name || "Member";
  metaEl.innerHTML = `<span class="inline-flex flex-wrap items-center gap-2 mt-1"><span class="font-mono font-semibold text-slate-700">${esc(discipleDoc.member_id || "Member")}</span><span>•</span><span>${esc(discipleDoc.email || "")}</span><span>•</span><span class="px-2 py-0.5 border rounded-full font-bold text-[10px] ${djBadgeClass}">DJ: ${esc(djColor.toUpperCase())}</span>${roleScopeBadge ? `<span>•</span>${roleScopeBadge}` : ""}<span>•</span><span class="font-semibold text-slate-700">Upcoming Duties: ${(state.myDuties || []).length} (${confirmedCount} Confirmed)</span></span>`;
}

export function renderMyDjClassesSection(state) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  let container = document.getElementById("my-portal-dj-classes-card");
  if (!container) {
    container = document.createElement("div");
    container.id = "my-portal-dj-classes-card";
    bodyEl.appendChild(container);
  }
  const discipleDoc = state.profile?.discipleDoc;
  if (!discipleDoc || discipleDoc._isAdminFallback) {
    container.innerHTML = "";
    return;
  }
  const todayISO = getAucklandTodayISO();
  const highestCompleted = getHighestCompletedDjLevel(discipleDoc, state.allDjEnrollments);
  const highestIdx = highestCompleted ? DJ_LEVEL_ORDER.indexOf(highestCompleted) : -1;
  const progressBadgesHtml = DJ_LEVEL_ORDER.map((lvl, idx) => {
    const isDone =
      isDjLevelCompleted(discipleDoc, lvl, state.allDjEnrollments) || highestIdx >= idx;
    const statusText = isDone
      ? "Completed"
      : String(discipleDoc?.dj_progress?.[lvl] || "").trim() || "Not Started";
    const badgeStyle = isDone
      ? "bg-emerald-100 text-emerald-900 border-emerald-200"
      : statusText.toLowerCase() === "in progress"
      ? "bg-amber-100 text-amber-900 border-amber-200"
      : "bg-slate-100 text-slate-600 border-slate-200";
    return `<div class="p-2.5 rounded-xl border ${badgeStyle} text-center"><p class="text-[10px] font-extrabold uppercase tracking-wider">DJ ${idx + 1}: ${esc(lvl.toUpperCase())}</p><p class="text-xs font-bold mt-0.5">${esc(statusText)}</p></div>`;
  }).join("");
  const myEnrollments = (state.allDjEnrollments || []).filter(
    (e) => e.disciple_id === discipleDoc.id
  );
  const visibleOfferings = getVisibleDjOfferings(state);
  const offeringsHtml = visibleOfferings.length
    ? visibleOfferings
        .map((o) => {
          const levelKey = normalizeDjKey(o.class_key || o.class_name || "come");
          const levelLabel =
            o.class_name || levelKey.charAt(0).toUpperCase() + levelKey.slice(1);
          const isOpen = isRegistrationOpen(o, todayISO);
          const isDone = String(o.status || "").toLowerCase() === "completed";
          const myEnr = myEnrollments.find((e) => e.offering_id === o.id);
          const statusTag = myEnr
            ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900">${esc(myEnr.status || "Enrolled")}</span>`
            : isOpen
            ? `<button type="button" onclick="window.enrollDjFromMyPortal('${esc(o.id)}')" class="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[10px]">Enroll</button>`
            : `<span class="text-[10px] text-slate-400 font-semibold">${isDone ? "Completed" : "Closed"}</span>`;
          return `<div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"><div class="space-y-0.5"><div class="flex items-center gap-2 flex-wrap"><span class="font-bold text-slate-900">${esc(o.class_title || `${levelLabel} Class`)}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">DJ: ${esc(levelLabel)}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isDone ? "bg-slate-200 text-slate-700" : isOpen ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}">${isDone ? "COMPLETED" : isOpen ? "OPEN" : "CLOSED"}</span></div><p class="text-[11px] text-slate-600">Facilitator: <strong>${esc(getFacilitatorDisplayName(o, state.allDisciples))}</strong>${o.registration_open_date || o.registration_close_date ? ` • Reg: ${esc(formatDisplayDate(o.registration_open_date || ""))} → ${esc(formatDisplayDate(o.registration_close_date || ""))}` : ""}</p></div><div class="shrink-0">${statusTag}</div></div>`;
        })
        .join("")
    : `<p class="text-xs text-slate-500">No visible DJ classes published yet.</p>`;
  container.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3"><div class="flex items-center justify-between gap-2 flex-wrap"><div><h3 class="font-bold text-sm text-slate-900">🎓 My Discipleship Journey (DJ) Progress & Classes</h3><p class="text-[11px] text-slate-500">Your completed levels and published DJ classes with facilitator details</p></div>${highestCompleted === "lead" ? `<span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900">🏆 ALL DJ LEVELS COMPLETED</span>` : ""}</div><div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${progressBadgesHtml}</div><div class="space-y-2 pt-1">${offeringsHtml}</div></div>`;
}

export function renderMyDuties(state) {
  const container = document.getElementById("my-duties-list");
  if (!container) return;
  const duties = Array.isArray(state?.myDuties) ? state.myDuties : [];
  if (!duties.length) {
    container.innerHTML = `<p class="text-xs text-slate-500">No upcoming ministry duties scheduled.</p>`;
    return;
  }
  container.innerHTML = duties
    .map((d) => {
      const dateStr = esc(formatDisplayDate(d.date || d.service_date || ""));
      const roleStr = esc(d.role_name || d.role || "Ministry Duty");
      const deptStr = esc(d.department_name || d.department || "");
      const status = String(d.status || "Pending");
      const badgeCls =
        status === "Confirmed"
          ? "bg-emerald-100 text-emerald-800"
          : status === "Declined"
          ? "bg-rose-100 text-rose-800"
          : "bg-amber-100 text-amber-800";
      return `<div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"><div><span class="font-mono font-bold text-slate-900">${dateStr}</span> • <span class="font-semibold text-slate-800">${roleStr}</span>${deptStr ? ` <span class="text-slate-500">(${deptStr})</span>` : ""}</div><div class="flex items-center gap-1.5"><span class="px-2 py-0.5 rounded-full font-bold text-[10px] ${badgeCls}">${esc(status)}</span><button type="button" onclick="window.respondMyDuty('${esc(d.id)}','Confirmed')" class="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold hover:bg-emerald-700">Confirm</button><button type="button" onclick="window.respondMyDuty('${esc(d.id)}','Declined')" class="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-semibold hover:bg-slate-300">Decline</button></div></div>`;
    })
    .join("");
}

export function renderMyBlockouts(state) {
  const container = document.getElementById("my-blockouts-list");
  if (!container) return;
  if (!state.myBlockouts.length) {
    container.innerHTML = `<p class="text-xs text-slate-500">No upcoming unavailable dates set.</p>`;
    return;
  }
  container.innerHTML = state.myBlockouts
    .map((b) => {
      const rangeLabel =
        !b.end_date || b.start_date === b.end_date
          ? formatDisplayDate(b.start_date)
          : `${formatDisplayDate(b.start_date)} → ${formatDisplayDate(b.end_date)}`;
      return `<div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between gap-2 text-xs"><div><span class="font-mono font-bold text-red-700">${esc(rangeLabel)}</span>${b.reason ? `<span class="text-slate-600 ml-1.5">— ${esc(b.reason)}</span>` : ""}</div><button type="button" onclick="window.deleteMyBlockout('${esc(b.id)}')" class="text-red-600 hover:underline font-medium shrink-0">Remove</button></div>`;
    })
    .join("");
}

export function registerMemberPortalWindowHandlers(state, onRefresh) {
  window.enrollDjFromMyPortal = async (offeringId) => {
    const discipleDoc = state.profile?.discipleDoc;
    if (!discipleDoc || discipleDoc._isAdminFallback) return;
    const offering = state.djOfferings.find((o) => o.id === offeringId);
    if (!offering || isDjOfferingDisabled(offering) || isDjOfferingHidden(offering)) {
      return alert("This DJ class is no longer available for enrollment.");
    }
    const levelKey = normalizeDjKey(offering.class_key || offering.class_name);
    const eligibility = validateDjEnrollmentEligibility(
      discipleDoc,
      levelKey,
      state.allDjEnrollments
    );
    if (!eligibility.allowed) return alert(eligibility.message);
    try {
      const res = await registerDiscipleToDjClass({
        offering,
        disciple: discipleDoc,
        allEnrollments: state.allDjEnrollments
      });
      state.allDjEnrollments = await getAllDjEnrollments().catch((err) => {
        console.warn("[portal-member-ui] Failed to reload enrollments:", err);
        return [];
      });
      alert(
        res?.alreadyRegistered
          ? `You are already enrolled in ${offering.class_title || offering.class_name || "this DJ class"}.`
          : `Successfully enrolled in ${offering.class_title || offering.class_name || "DJ Class"}!`
      );
      renderPublicDjClasses(state);
      renderMyDjClassesSection(state);
    } catch (err) {
      console.error("[portal-member-ui] Failed to enroll in DJ class:", err);
      alert(err?.message || "Failed to enroll in DJ class.");
    }
  };
  window.respondMyDuty = async (assignmentId, status) => {
    try {
      await fetch("./../js/db-portal.js");
    } catch (err) {
      console.warn("[portal-member-ui] Prefetch db-portal.js skipped:", err);
    }
    try {
      const { respondToAssignment } = await import("../db-portal.js");
      await respondToAssignment(assignmentId, status);
      await onRefresh();
    } catch (err) {
      console.error("[portal-member-ui] Failed to update duty status:", err);
      alert("Failed to update duty status: " + (err?.message || err));
    }
  };
  window.deleteMyBlockout = async (id) => {
    try {
      const { deleteUnavailability } = await import("../db-roster.js");
      await deleteUnavailability(id);
      await onRefresh();
    } catch (err) {
      console.error("[portal-member-ui] Failed to remove unavailable date:", err);
      alert("Failed to remove unavailable date: " + (err?.message || err));
    }
  };
}
