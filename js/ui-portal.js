/**
 * Nama Script: js/ui-portal.js
 * File Terkoneksi / Dipakai: js/db-portal.js, js/db-content.js, js/db-roster.js, js/db-master.js, js/db-dj-class.js, js/db-families.js, js/ui/family-relations-events.js, js/ui/portal-dept-roles-ui.js, js/ui/portal-disciples-ui.js, js/portal/portal-helpers.js, js/portal/portal-church-profile.js, js/portal/portal-public-ui.js, js/portal/portal-member-ui.js, js/portal/portal-staff-panels.js, js/portal/portal-member-events.js, js/portal/portal-my-subtabs.js, js/ui/portal-sticky-nav-date.js
 * Tujuan Script: Mengkoordinasikan state portal jemaat & My Portal, memuat data Firestore (termasuk relasi keluarga), mengikat event utama, serta mengaktifkan subtab My Portal dan sticky tab.
 */

import * as dbPortal from "./db-portal.js";
import { getDailyReflections, seedNov20toDec31Reflections } from "./db-content.js";
import { getAssignmentsByDate } from "./db-roster.js";
import { getDepartments, getRolesReference, getDisciples } from "./db-master.js";
import { normalizeDjKey, getAucklandTodayISO, isDjOfferingDisabled, isDjOfferingHidden, validateDjEnrollmentEligibility, getAllDjOfferings, getAllDjEnrollments, registerDiscipleToDjClass } from "./db-dj-class.js";
import { getAllActiveFamilies } from "./db-families.js";
import { bindFamilyRelationsEvents } from "./ui/family-relations-events.js";
import { initPortalDeptRolesUI } from "./ui/portal-dept-roles-ui.js";
import { initPortalDisciplesUI } from "./ui/portal-disciples-ui.js";
import { DEFAULT_CHURCH_PROFILE, isSystemAdminUser, canManageChurchPortal, canManageDjClasses, resolveManagedDepartments, resolveDiscipleForCurrentUser, fetchSelectableMinistryRoles, fetchChurchProfile, fetchAnnouncements, fetchHubSnapshotCounts } from "./portal/portal-helpers.js";
import { bindChurchProfileForm } from "./portal/portal-church-profile.js";
import { renderPublicDjClasses, renderPublicFeed } from "./portal/portal-public-ui.js";
import { applyMemberPortalLayoutOrder, renderMyInterestsChecklist, renderMyProfileHeader, renderMyDjClassesSection, renderMyDuties, renderMyBlockouts, registerMemberPortalWindowHandlers } from "./portal/portal-member-ui.js";
import { renderDepartmentRosterManagerInMyPortal, renderDjFacilitatorTeachingPanel, registerStaffPanelWindowHandlers, loadSelectedDjEnrollmentsIntoState } from "./portal/portal-staff-panels.js";
import { bindMemberPortalEvents, applyMyPortalSubtabView } from "./portal/portal-member-events.js";
import { renderMyPortalSubtabs, bindMyPortalSubtabEvents } from "./portal/portal-my-subtabs.js";
import { syncStickyNavWithToday } from "./ui/portal-sticky-nav-date.js";

const { getPublicMonthlyThemes, getPublicWeeklyInsights, getPublicSundayServices, getMyAssignments, getMyUnavailability } = dbPortal;

async function fetchPublicDailyReflections() {
  if (typeof dbPortal.getPublicDailyReflections === "function") {
    const items = await dbPortal.getPublicDailyReflections();
    if (items?.length) return items;
  }
  if (typeof dbPortal.getPublicDailyDevotions === "function") {
    const items = await dbPortal.getPublicDailyDevotions();
    if (items?.length) return items;
  }
  return await getDailyReflections();
}

const portalState = {
  profile: null, churchProfile: { ...DEFAULT_CHURCH_PROFILE }, announcements: [],
  snapshot: { activeDisciples: 0, totalDisciples: 0, departmentsCount: 0, rolesCount: 0 },
  selectableRoles: [], months: [], weeks: [], sundayServices: [], reflections: [], djOfferings: [],
  allDjEnrollments: [], selectedDjOfferingId: "", selectedDjEnrollments: [], djEditModeOpen: false,
  myDuties: [], myBlockouts: [], allDepartments: [], allRoles: [], allDisciples: [], allFamilies: [],
  allUnavailability: [], managedDepartments: [], selectedRosterDate: "", dateAssignments: [],
  activeMySubtab: "profile", publicEventsBound: false, memberEventsBound: false
};

export async function initPublicPortal() {
  try {
    let [churchProfile, announcements, snapshot, months, weeks, sundayServices, reflections, djOfferings, allDjEnrollments] = await Promise.all([
      fetchChurchProfile(), fetchAnnouncements(), fetchHubSnapshotCounts(), getPublicMonthlyThemes(),
      getPublicWeeklyInsights(), getPublicSundayServices().catch(() => []), fetchPublicDailyReflections(), getAllDjOfferings().catch(() => []), getAllDjEnrollments().catch(() => [])
    ]);
    if (!reflections.length) {
      try { await seedNov20toDec31Reflections(); reflections = await fetchPublicDailyReflections(); } catch (err) { console.warn("[ui-portal] Auto-seed Daily Reflections skipped:", err); }
    }
    Object.assign(portalState, { churchProfile, announcements, snapshot, months, weeks, sundayServices, reflections, djOfferings, allDjEnrollments });
    bindPublicPortalEvents();
    renderPublicFeed(portalState);
    syncStickyNavWithToday();
  } catch (err) { console.error("[ui-portal] Church portal load error:", err); }
}

async function handlePublicDjEnroll(enrollBtn) {
  const discipleDoc = portalState.profile?.discipleDoc;
  if (!discipleDoc || discipleDoc._isAdminFallback) return alert("Please sign in with a registered disciple member account to enroll in a DJ class.");
  const offering = portalState.djOfferings.find(o => o.id === enrollBtn.dataset.enrollDj);
  if (!offering || isDjOfferingDisabled(offering) || isDjOfferingHidden(offering)) return alert("This DJ class is no longer available for enrollment.");
  const levelKey = normalizeDjKey(offering.class_key || offering.class_name);
  const eligibility = validateDjEnrollmentEligibility(discipleDoc, levelKey, portalState.allDjEnrollments);
  if (!eligibility.allowed) return alert(eligibility.message);
  enrollBtn.disabled = true;
  try {
    const res = await registerDiscipleToDjClass({ offering, disciple: discipleDoc, allEnrollments: portalState.allDjEnrollments });
    portalState.allDjEnrollments = await getAllDjEnrollments().catch(() => []);
    if (!res?.alreadyRegistered && res?.enrollment?.id) {
      const prevStatus = String(discipleDoc?.dj_progress?.[levelKey] || "").toLowerCase();
      portalState.profile.discipleDoc = { ...discipleDoc, dj_progress: { ...(discipleDoc.dj_progress || {}), [levelKey]: prevStatus === "completed" ? "Completed" : "In Progress" } };
    }
    alert(res?.alreadyRegistered ? `You are already enrolled in ${offering.class_title || offering.class_name || "this DJ class"}.` : `Successfully enrolled in ${offering.class_title || offering.class_name || "DJ Class"}!`);
    renderPublicDjClasses(portalState); renderMyDjClassesSection(portalState);
    if (portalState.selectedDjOfferingId === offering.id) { await loadSelectedDjEnrollmentsIntoState(portalState); renderDjFacilitatorTeachingPanel(portalState); }
    applyMemberPortalLayoutOrder(portalState);
  } catch (err) {
    console.error("[ui-portal] Failed to enroll in DJ class:", err);
    alert(err?.message || "Failed to enroll in DJ class.");
  } finally { enrollBtn.disabled = false; }
}

function bindPublicPortalEvents() {
  if (portalState.publicEventsBound) return;
  portalState.publicEventsBound = true;
  const panel = document.getElementById("panel-public");
  if (!panel) return;
  bindChurchProfileForm(panel, portalState);
  panel.addEventListener("click", async e => {
    if (e.target.closest("#btn-toggle-church-profile")) return document.getElementById("church-profile-editor")?.classList.toggle("hidden");
    const jumpBtn = e.target.closest("button[data-jump-tab]");
    if (jumpBtn) { const tabBtn = document.querySelector(`.tab-btn[data-tab="${jumpBtn.dataset.jumpTab}"]`); if (tabBtn && !tabBtn.classList.contains("hidden")) tabBtn.click(); return; }
    const enrollBtn = e.target.closest("button[data-enroll-dj]");
    if (enrollBtn) await handlePublicDjEnroll(enrollBtn);
  });
}

export async function initMemberSelfService(profile) {
  portalState.profile = profile;
  registerMemberPortalWindowHandlers(portalState, refreshMemberSelfService);
  registerStaffPanelWindowHandlers(portalState, () => loadSelectedDjEnrollmentsIntoState(portalState), null);
  bindMyPortalSubtabEvents(subtabKey => applyMyPortalSubtabView(portalState, subtabKey));
  bindMemberPortalEvents(portalState, refreshMemberSelfService);
  bindFamilyRelationsEvents({ disciples: portalState.allDisciples, families: portalState.allFamilies, isAdmin: isSystemAdminUser(profile) || canManageChurchPortal(profile), onSaved: refreshMemberSelfService });
  bindChurchProfileForm(document.getElementById("member-selfservice-body"), portalState);
  await refreshMemberSelfService();
  renderPublicFeed(portalState);
  syncStickyNavWithToday();
}

async function refreshMemberSelfService() {
  const discipleDoc = await resolveDiscipleForCurrentUser(portalState.profile);
  const unregBanner = document.getElementById("member-unregistered-notice");
  const selfServiceBody = document.getElementById("member-selfservice-body");
  if (!discipleDoc) { unregBanner?.classList.remove("hidden"); selfServiceBody?.classList.add("hidden"); return; }

  portalState.profile = { ...portalState.profile, discipleDoc };
  unregBanner?.classList.add("hidden");
  selfServiceBody?.classList.remove("hidden");
  const isRealDisciple = Boolean(discipleDoc.id) && !discipleDoc._isAdminFallback;
  const todayISO = getAucklandTodayISO();

  const [duties, blockouts, selectableRoles, allDepartments, allRoles, allDisciples, allFamilies, djOfferings, allDjEnrollments, announcements, sundayServices] = await Promise.all([
    isRealDisciple ? getMyAssignments(discipleDoc.id).catch(() => []) : Promise.resolve([]),
    isRealDisciple ? getMyUnavailability(discipleDoc.id).catch(() => []) : Promise.resolve([]),
    fetchSelectableMinistryRoles(), getDepartments().catch(() => []), getRolesReference().catch(() => []),
    getDisciples().catch(() => []), getAllActiveFamilies(200).catch(() => []),
    getAllDjOfferings().catch(() => []), getAllDjEnrollments().catch(() => []), fetchAnnouncements(),
    getPublicSundayServices().catch(() => portalState.sundayServices || [])
  ]);

  portalState.myDuties = duties.sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
  portalState.myBlockouts = blockouts.filter(b => (b.end_date || b.start_date || "") >= todayISO).sort((a, b) => String(a.start_date || "").localeCompare(String(b.start_date || "")));
  portalState.selectableRoles = selectableRoles;
  portalState.allDepartments = [...allDepartments].sort((a, b) => (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999) || String(a.name || "").localeCompare(String(b.name || "")));
  portalState.allRoles = allRoles.filter(r => r.active !== false && r.is_active !== false).sort((a, b) => (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999));
  portalState.allDisciples = allDisciples.filter(d => (d.status || "Active") === "Active");
  portalState.allFamilies = allFamilies;
  portalState.allUnavailability = allDjEnrollments;
  portalState.managedDepartments = resolveManagedDepartments(portalState.profile, discipleDoc, portalState.allDepartments);
  portalState.djOfferings = djOfferings;
  portalState.allDjEnrollments = allDjEnrollments;
  portalState.announcements = announcements;
  portalState.sundayServices = sundayServices;

  bindFamilyRelationsEvents({
    disciples: portalState.allDisciples,
    families: portalState.allFamilies,
    isAdmin: isSystemAdminUser(portalState.profile) || canManageChurchPortal(portalState.profile),
    onSaved: refreshMemberSelfService
  });

  if (!portalState.selectedRosterDate && portalState.weeks.length) {
    const sortedWeeks = [...portalState.weeks].sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
    portalState.selectedRosterDate = (sortedWeeks.find(w => (w.service_date || "") >= todayISO) || sortedWeeks[0])?.service_date || "";
  }
  if (portalState.managedDepartments.length && portalState.selectedRosterDate) portalState.dateAssignments = await getAssignmentsByDate(portalState.selectedRosterDate).catch(() => []);
  if (canManageDjClasses(portalState.profile)) await loadSelectedDjEnrollmentsIntoState(portalState);

  renderMyProfileHeader(portalState, discipleDoc);
  if (document.getElementById("my-phone-input")) document.getElementById("my-phone-input").value = discipleDoc.phone || "";
  if (document.getElementById("my-address-input")) document.getElementById("my-address-input").value = discipleDoc.address || "";
  renderMyInterestsChecklist(portalState, discipleDoc.ministry_interests || []);
  renderMyDuties(portalState); renderMyBlockouts(portalState); renderMyDjClassesSection(portalState);
  renderDepartmentRosterManagerInMyPortal(portalState); renderDjFacilitatorTeachingPanel(portalState);
  try { await initPortalDeptRolesUI(portalState.profile); } catch (err) { console.error("[ui-portal] Dept & Roles UI error:", err); }
  try { await initPortalDisciplesUI(portalState.profile); } catch (err) { console.error("[ui-portal] Disciples UI error:", err); }
  applyMemberPortalLayoutOrder(portalState);
  renderMyPortalSubtabs({ ...portalState, activeSubtab: portalState.activeMySubtab });
}
