/**
 * Nama Script: js/portal/portal-member-ui.js
 * File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-member-header.js, js/portal/portal-member-duties.js, js/portal/portal-member-dj.js, js/portal/portal-helpers.js, js/portal/portal-subtab-church-info.js, js/portal/portal-subtab-announcements.js, js/portal/portal-subtab-dj-syllabus.js, js/portal/portal-subtab-care-growth.js, js/portal/portal-prayer-box.js, js/portal/portal-unavailable-dates-box.js, js/portal/portal-dj-enrollment-box.js, js/portal/portal-sunday-duties-box.js, js/portal/portal-personal-profile-box.js, js/db-families.js, js/ui/family-relations-modal.js
 * Tujuan Script: Mengatur tata letak sub-tab My Portal dan menstabilkan posisi komponen di sub-tab Profile tanpa bocor ke sub-tab lain.
 */

import { canManageAnnouncements, isSystemAdminUser, canManageChurchPortal } from "./portal-helpers.js";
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

export { renderMyProfileHeader, renderMyInterestsChecklist } from "./portal-member-header.js";
export { renderMyDuties, renderMyBlockouts, registerMemberPortalWindowHandlers } from "./portal-member-duties.js";
export { renderMyDjClassesSection } from "./portal-member-dj.js";

const PROFILE_BOX_IDS = ["myportal-prayer-box", "myportal-unavailable-dates-box", "myportal-dj-enrollment-box", "myportal-sunday-duties-box", "myportal-personal-profile-box", "myportal-family-relations-box"];

function findSectionCardByChild(childEl, fallbackId) {
  if (fallbackId) { const direct = document.getElementById(fallbackId); if (direct) return direct; }
  if (!childEl) return null;
  const bodyEl = document.getElementById("member-selfservice-body");
  let curr = childEl.parentElement;
  while (curr && curr !== bodyEl && curr.parentElement) { if (curr.parentElement === bodyEl) return curr; curr = curr.parentElement; }
  return childEl.parentElement;
}

function safeAppendChild(parent, child) {
  if (!parent || !child || parent === child || child.contains(parent)) return;
  parent.appendChild(child);
}

function hideElements(els) { els.forEach((el) => el?.classList.add("hidden")); }
function hideFamilyRelationsBox() { document.getElementById("myportal-family-relations-box")?.classList.add("hidden"); }

function placeActiveProfileBoxesSteadily(bodyEl) {
  let cursor = bodyEl.firstChild;
  for (const id of PROFILE_BOX_IDS) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains("hidden")) continue;
    if (el !== cursor) bodyEl.insertBefore(el, cursor);
    cursor = el.nextSibling;
  }
}

async function renderMemberFamilyRelationsSection(bodyEl, state) {
  const discipleId = state?.profile?.discipleDoc?.id || "";
  if (!discipleId) return hideFamilyRelationsBox();
  let box = document.getElementById("myportal-family-relations-box");
  if (!box) { box = document.createElement("div"); box.id = "myportal-family-relations-box"; bodyEl.appendChild(box); }
  try {
    const [families, statuses] = await Promise.all([getFamiliesByDiscipleId(discipleId), getFamilyStatuses()]);
    if ((state?.activeMySubtab || "profile") !== "profile") return hideFamilyRelationsBox();
    const disciplesMap = new Map((Array.isArray(state?.allDisciples) ? state.allDisciples : []).map((d) => [d.id, d]));
    box.innerHTML = renderMemberFamiliesCard({ families, statuses, disciplesMap, canManage: isSystemAdminUser(state?.profile) || canManageChurchPortal(state?.profile) });
    box.classList.remove("hidden");
    placeActiveProfileBoxesSteadily(bodyEl);
  } catch (err) { console.warn("[portal-member-ui] Failed to load family relations:", err); }
}

export function applyMemberPortalLayoutOrder(state) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  const activeSubtab = state?.activeMySubtab || "profile";
  const profileHeaderCard = document.getElementById("my-profile-card") || findSectionCardByChild(document.getElementById("my-profile-name"), null);
  const dutiesCard = document.getElementById("my-duties-card") || findSectionCardByChild(document.getElementById("my-duties-list"), null);
  const blockoutCard = document.getElementById("my-blockout-card") || findSectionCardByChild(document.getElementById("form-my-blockout"), null);
  const profileFormCard = document.getElementById("my-profile-form-card") || findSectionCardByChild(document.getElementById("form-my-profile"), null);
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
  hideElements([churchInfoPanel, announcementsPanel, djSyllabusPanel, deptRolesCard, disciplesCard, dutiesCard, blockoutCard, profileFormCard, myDjCard]);
  if (activeSubtab !== "care-growth") hideCareGrowthSubtab();
  if (activeSubtab !== "profile") {
    hidePrayerBox(); hideUnavailableDatesBox(); hideDjEnrollmentBox(); hideSundayDutiesBox(); hidePersonalProfileBox(); hideFamilyRelationsBox();
  }
  if (activeSubtab === "church-info") { renderChurchInfoSubtab(churchInfoPanel, state); churchInfoPanel.classList.remove("hidden"); hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]); safeAppendChild(bodyEl, churchInfoPanel); return; }
  if (activeSubtab === "announcements") { renderAnnouncementsSubtab(announcementsPanel, state); announcementsPanel.classList.remove("hidden"); hideElements([rosterManagerCard, djTeachingCard]); if (canManageAnnouncements(state.profile) && announcementManagerCard) { announcementManagerCard.classList.remove("hidden"); safeAppendChild(bodyEl, announcementManagerCard); } else announcementManagerCard?.classList.add("hidden"); safeAppendChild(bodyEl, announcementsPanel); return; }
  if (activeSubtab === "dj-syllabus") { renderDjSyllabusSubtab(djSyllabusPanel, state); djSyllabusPanel.classList.remove("hidden"); hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]); safeAppendChild(bodyEl, djSyllabusPanel); return; }
  if (activeSubtab === "dept-roles" || activeSubtab === "disciples") { hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]); const targetCard = activeSubtab === "dept-roles" ? deptRolesCard : disciplesCard; if (targetCard) { targetCard.classList.remove("hidden"); safeAppendChild(bodyEl, targetCard); } return; }
  if (activeSubtab !== "profile") { hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]); return; }

  hideElements([rosterManagerCard, announcementManagerCard, djTeachingCard]);
  renderUnavailableDatesBox(bodyEl, state);
  renderDjEnrollmentBox(bodyEl, state);
  renderSundayDutiesBox(bodyEl, state);
  renderPersonalProfileBox(bodyEl, state, () => applyMemberPortalLayoutOrder(state));
  placeActiveProfileBoxesSteadily(bodyEl);
  renderMemberFamilyRelationsSection(bodyEl, state);
  renderPrayerBoxSection(bodyEl, { ...state, activeMySubtab: "profile" }).then(() => { if ((state?.activeMySubtab || "profile") !== "profile") return hidePrayerBox(); placeActiveProfileBoxesSteadily(bodyEl); }).catch((err) => console.error("[portal-member-ui] Failed to render prayer box:", err));
}
