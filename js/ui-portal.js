/*
Nama Script: js/ui-portal.js
File Terkoneksi / Dipakai: js/firebase-config.js, js/db-portal.js, js/db-content.js, js/db-roster.js, js/db-master.js, js/db-dj-class.js, js/portal/portal-helpers.js, js/portal/portal-public-ui.js, js/portal/portal-member-ui.js, js/portal/portal-staff-panels.js
Tujuan Script: Mengkoordinasikan state portal jemaat & My Portal, memuat data Firestore, dan mengikat event utama.
*/

import { db } from "./firebase-config.js";
import { collection, doc, setDoc, addDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as dbPortal from "./db-portal.js";
import { getDailyReflections, seedNov20toDec31Reflections } from "./db-content.js";
import { getAssignmentsByDate, addUnavailability } from "./db-roster.js";
import { getDepartments, getRolesReference, getDisciples } from "./db-master.js";
import { normalizeDjKey, getAucklandTodayISO, isDjOfferingDisabled, isDjOfferingHidden, validateDjEnrollmentEligibility, getAllDjOfferings, getAllDjEnrollments, createDjClassOffering, registerDiscipleToDjClass } from "./db-dj-class.js";
import { DEFAULT_CHURCH_PROFILE, canManageChurchPortal, canManageAnnouncements, canManageDjClasses, resolveManagedDepartments, resolveDiscipleForCurrentUser, fetchSelectableMinistryRoles, fetchChurchProfile, fetchAnnouncements, fetchHubSnapshotCounts } from "./portal/portal-helpers.js";
import { renderAnnouncementBoard, renderPublicDjClasses, renderPublicFeed } from "./portal/portal-public-ui.js";
import { applyMemberPortalLayoutOrder, renderMyInterestsChecklist, renderMyProfileHeader, renderMyDjClassesSection, renderMyDuties, renderMyBlockouts, registerMemberPortalWindowHandlers } from "./portal/portal-member-ui.js";
import { renderAnnouncementManagerInMyPortal, renderDepartmentRosterManagerInMyPortal, renderDjFacilitatorTeachingPanel, registerStaffPanelWindowHandlers, loadSelectedDjEnrollmentsIntoState } from "./portal/portal-staff-panels.js";

const { getPublicMonthlyThemes, getPublicWeeklyInsights, getMyAssignments, getMyUnavailability, updateMyContactProfile } = dbPortal;

async function fetchPublicDailyReflections() {
  if (typeof dbPortal.getPublicDailyReflections === "function") { const items = await dbPortal.getPublicDailyReflections(); if (items?.length) return items; }
  if (typeof dbPortal.getPublicDailyDevotions === "function") { const items = await dbPortal.getPublicDailyDevotions(); if (items?.length) return items; }
  return await getDailyReflections();
}

const portalState = {
  profile: null, churchProfile: { ...DEFAULT_CHURCH_PROFILE }, announcements: [],
  snapshot: { activeDisciples: 0, totalDisciples: 0, departmentsCount: 0, rolesCount: 0 },
  selectableRoles: [], months: [], weeks: [], reflections: [], djOfferings: [],
  allDjEnrollments: [], selectedDjOfferingId: "", selectedDjEnrollments: [], djEditModeOpen: false,
  myDuties: [], myBlockouts: [], allDepartments: [], allRoles: [], allDisciples: [],
  allUnavailability: [], managedDepartments: [], selectedRosterDate: "", dateAssignments: [],
  publicEventsBound: false, memberEventsBound: false
};

export async function initPublicPortal() {
  try {
    let [churchProfile, announcements, snapshot, months, weeks, reflections, djOfferings, allDjEnrollments] = await Promise.all([
      fetchChurchProfile(), fetchAnnouncements(), fetchHubSnapshotCounts(), getPublicMonthlyThemes(),
      getPublicWeeklyInsights(), fetchPublicDailyReflections(), getAllDjOfferings().catch(() => []), getAllDjEnrollments().catch(() => [])
    ]);
    if (!reflections.length) {
      try { await seedNov20toDec31Reflections(); reflections = await fetchPublicDailyReflections(); } catch (err) { console.warn("Auto-seed Daily Reflections skipped:", err); }
    }
    Object.assign(portalState, { churchProfile, announcements, snapshot, months, weeks, reflections, djOfferings, allDjEnrollments });
    bindPublicPortalEvents();
    renderPublicFeed(portalState);
  } catch (err) { console.error("Church portal load error:", err); }
}

function bindPublicPortalEvents() {
  if (portalState.publicEventsBound) return;
  portalState.publicEventsBound = true;
  const panel = document.getElementById("panel-public");
  if (!panel) return;

  panel.addEventListener("submit", async e => {
    if (e.target.id !== "form-church-profile" || !canManageChurchPortal(portalState.profile)) return;
    e.preventDefault();
    const payload = { church_id: "ifgf_palmy", name: document.getElementById("cp-name")?.value.trim() || "IFGF Palmerston North", service_day: document.getElementById("cp-day")?.value.trim() || "Sunday", service_time: document.getElementById("cp-time")?.value.trim() || "4:30 PM", address: document.getElementById("cp-address")?.value.trim() || "Palmerston North, New Zealand", website_url: document.getElementById("cp-website")?.value.trim() || "https://ifgfpalmy.org", timezone: "Pacific/Auckland", updated_at: serverTimestamp() };
    try {
      await setDoc(doc(db, "church_profile", "ifgf_palmy"), payload, { merge: true });
      portalState.churchProfile = { ...portalState.churchProfile, ...payload };
      document.getElementById("church-profile-editor")?.classList.add("hidden");
      renderPublicFeed(portalState);
      if (portalState.profile?.discipleDoc) renderMyDuties(portalState);
    } catch (err) { alert("Failed to save church profile: " + (err?.message || err)); }
  });

  panel.addEventListener("click", async e => {
    if (e.target.closest("#btn-toggle-church-profile")) return document.getElementById("church-profile-editor")?.classList.toggle("hidden");
    const jumpBtn = e.target.closest("button[data-jump-tab]");
    if (jumpBtn) { const tabBtn = document.querySelector(`.tab-btn[data-tab="${jumpBtn.dataset.jumpTab}"]`); if (tabBtn && !tabBtn.classList.contains("hidden")) tabBtn.click(); return; }
    const enrollBtn = e.target.closest("button[data-enroll-dj]");
    if (!enrollBtn) return;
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
        portalState.profile.discipleDoc = { ...discipleDoc, dj_progress: { ...(discipleDoc.dj_progress || {}), [levelKey]: String(discipleDoc?.dj_progress?.[levelKey] || "").toLowerCase() === "completed" ? "Completed" : "In Progress" } };
      }
      alert(res?.alreadyRegistered ? `You are already enrolled in ${offering.class_title || offering.class_name || "this DJ class"}.` : `Successfully enrolled in ${offering.class_title || offering.class_name || "DJ Class"}!`);
      renderPublicDjClasses(portalState); renderMyDjClassesSection(portalState);
      if (portalState.selectedDjOfferingId === offering.id) { await loadSelectedDjEnrollmentsIntoState(portalState); renderDjFacilitatorTeachingPanel(portalState); }
      applyMemberPortalLayoutOrder(portalState);
    } catch (err) { alert(err?.message || "Failed to enroll in DJ class."); }
    finally { enrollBtn.disabled = false; }
  });
}

export async function initMemberSelfService(profile) {
  portalState.profile = profile;
  registerMemberPortalWindowHandlers(portalState, refreshMemberSelfService);
  registerStaffPanelWindowHandlers(portalState, () => loadSelectedDjEnrollmentsIntoState(portalState), null);
  bindMemberPortalEvents();
  await refreshMemberSelfService();
  renderPublicFeed(portalState);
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

  const [duties, blockouts, selectableRoles, allDepartments, allRoles, allDisciples, allUnavailability, djOfferings, allDjEnrollments, announcements] = await Promise.all([
    isRealDisciple ? getMyAssignments(discipleDoc.id).catch(() => []) : Promise.resolve([]),
    isRealDisciple ? getMyUnavailability(discipleDoc.id).catch(() => []) : Promise.resolve([]),
    fetchSelectableMinistryRoles(), getDepartments().catch(() => []), getRolesReference().catch(() => []),
    getDisciples().catch(() => []), getAllDjEnrollments() ? getAllDjEnrollments().catch(() => []) : Promise.resolve([]),
    getAllDjOfferings().catch(() => []), getAllDjEnrollments().catch(() => []), fetchAnnouncements()
  ]);

  portalState.myDuties = duties.sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
  portalState.myBlockouts = blockouts.filter(b => (b.end_date || b.start_date || "") >= todayISO).sort((a, b) => String(a.start_date || "").localeCompare(String(b.start_date || "")));
  portalState.selectableRoles = selectableRoles;
  portalState.allDepartments = [...allDepartments].sort((a, b) => (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999) || String(a.name || "").localeCompare(String(b.name || "")));
  portalState.allRoles = allRoles.filter(r => r.active !== false && r.is_active !== false).sort((a, b) => (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999));
  portalState.allDisciples = allDisciples.filter(d => (d.status || "Active") === "Active");
  portalState.allUnavailability = allUnavailability;
  portalState.managedDepartments = resolveManagedDepartments(portalState.profile, discipleDoc, portalState.allDepartments);
  portalState.djOfferings = djOfferings;
  portalState.allDjEnrollments = allDjEnrollments;
  portalState.announcements = announcements;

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
  renderDepartmentRosterManagerInMyPortal(portalState); renderAnnouncementManagerInMyPortal(portalState); renderDjFacilitatorTeachingPanel(portalState);
  applyMemberPortalLayoutOrder(portalState);
}

function bindMemberPortalEvents() {
  if (portalState.memberEventsBound) return;
  portalState.memberEventsBound = true;
  const memberBody = document.getElementById("member-selfservice-body");
  if (memberBody && !memberBody.dataset.portalActionsBound) {
    memberBody.dataset.portalActionsBound = "true";
    memberBody.addEventListener("submit", async e => {
      if (e.target.id === "form-announcement") {
        e.preventDefault();
        if (!canManageAnnouncements(portalState.profile)) return alert("You do not have Announcement Board posting access.");
        const title = document.getElementById("ann-title")?.value.trim() || "";
        const body = document.getElementById("ann-body")?.value.trim() || "";
        if (!title || !body) return;
        const btn = e.target.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          await addDoc(collection(db, "announcements"), { church_id: portalState.churchProfile.church_id || "ifgf_palmy", title, category: document.getElementById("ann-category")?.value || "General", body, pinned: Boolean(document.getElementById("ann-pinned")?.checked), announcement_date: getAucklandTodayISO(), author_name: portalState.profile?.discipleDoc?.full_name || portalState.profile?.displayName || "Admin", is_active: true, created_at: serverTimestamp() });
          e.target.reset(); portalState.announcements = await fetchAnnouncements();
          renderAnnouncementBoard(portalState); renderAnnouncementManagerInMyPortal(portalState);
        } catch (err) { alert("Failed to post announcement: " + (err?.message || err)); } finally { if (btn) btn.disabled = false; }
      } else if (e.target.id === "form-create-dj-offering") {
        e.preventDefault();
        if (!canManageDjClasses(portalState.profile)) return alert("Only DJ Facilitators or System Admins can open a new DJ class.");
        const classKey = normalizeDjKey(document.getElementById("dj-new-level")?.value || "come");
        const btn = e.target.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const created = await createDjClassOffering({ class_key: classKey, class_name: classKey.charAt(0).toUpperCase() + classKey.slice(1), class_title: document.getElementById("dj-new-title")?.value.trim() || "", facilitator_id: portalState.profile?.discipleDoc?.id || portalState.profile?.uid || "", facilitator_name: portalState.profile?.discipleDoc?.full_name || portalState.profile?.displayName || "Facilitator", facilitator_email: portalState.profile?.discipleDoc?.email || portalState.profile?.email || "", registration_open_date: document.getElementById("dj-new-open")?.value || getAucklandTodayISO(), registration_close_date: document.getElementById("dj-new-close")?.value || "", is_hidden: Boolean(document.getElementById("dj-new-hidden")?.checked) });
          e.target.reset();
          if (document.getElementById("dj-new-open")) document.getElementById("dj-new-open").value = getAucklandTodayISO();
          portalState.djOfferings = await getAllDjOfferings().catch(() => []);
          if (created?.id) portalState.selectedDjOfferingId = created.id;
          renderPublicDjClasses(portalState);
          if (portalState.profile?.discipleDoc) { await loadSelectedDjEnrollmentsIntoState(portalState); renderMyDjClassesSection(portalState); renderDjFacilitatorTeachingPanel(portalState); applyMemberPortalLayoutOrder(portalState); }
        } catch (err) { alert("Failed to create DJ class: " + (err?.message || err)); } finally { if (btn) btn.disabled = false; }
      }
    });
    memberBody.addEventListener("click", async e => {
      const delBtn = e.target.closest("button[data-delete-ann]");
      if (!delBtn || !canManageAnnouncements(portalState.profile)) return;
      const annId = delBtn.dataset.deleteAnn;
      if (!annId || !confirm("Delete this announcement?")) return;
      delBtn.disabled = true;
      try { await deleteDoc(doc(db, "announcements", annId)); portalState.announcements = portalState.announcements.filter(a => a.id !== annId); renderAnnouncementBoard(portalState); renderAnnouncementManagerInMyPortal(portalState); }
      catch (err) { delBtn.disabled = false; alert("Failed to delete announcement: " + (err?.message || err)); }
    });
  }
  document.getElementById("form-my-blockout")?.addEventListener("submit", async e => {
    e.preventDefault();
    const dDoc = portalState.profile?.discipleDoc;
    if (!dDoc || dDoc._isAdminFallback) return;
    const fromDate = document.getElementById("my-blockout-from").value, toDate = document.getElementById("my-blockout-to").value || fromDate, reason = document.getElementById("my-blockout-reason").value.trim();
    if (!fromDate) return;
    if (toDate < fromDate) return alert("'To Date' cannot be earlier than 'From Date'.");
    const btn = e.target.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
    try { await addUnavailability({ disciple_id: dDoc.id, disciple_name: dDoc.full_name, start_date: fromDate, end_date: toDate, reason }); e.target.reset(); await refreshMemberSelfService(); }
    catch (err) { alert("Failed to save unavailable date: " + (err?.message || err)); } finally { if (btn) btn.disabled = false; }
  });
  document.getElementById("form-my-profile")?.addEventListener("submit", async e => {
    e.preventDefault();
    const dDoc = portalState.profile?.discipleDoc;
    if (!dDoc || dDoc._isAdminFallback) return;
    const phone = document.getElementById("my-phone-input").value.trim(), address = document.getElementById("my-address-input").value.trim();
    const interests = Array.from(document.querySelectorAll('input[name="my-interest-role"]:checked')).map(cb => cb.value.trim()).filter(Boolean);
    const btn = e.target.querySelector('button[type="submit"]'); const orig = btn?.textContent || "Save Changes";
    if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
    try {
      await updateMyContactProfile(dDoc.id, { phone, address, ministry_interests: interests });
      Object.assign(portalState.profile.discipleDoc, { phone, address, ministry_interests: interests });
      if (btn) btn.textContent = "✅ Saved!";
      setTimeout(() => { if (btn) btn.textContent = orig; }, 2000);
    } catch (err) { if (btn) btn.textContent = orig; alert("Failed to update profile: " + (err?.message || err)); } finally { if (btn) btn.disabled = false; }
  });
}
