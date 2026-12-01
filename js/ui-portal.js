/**
 * Nama Script: js/ui-portal.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai ./services/portal-feed-service.js, ./ui/portal-public-sections.js, ./ui/portal-member-view.js, ./firebase-config.js, ./db-portal.js, ./db-roster.js, ./db-master.js, dan ./db-dj-class.js
 * Tujuan Script: Mengkoordinasikan pemuatan data portal, tampilan publik, Member Self-Service, serta subtab Church Info & Announcements dengan validasi hak akses.
 */

import { db } from "./firebase-config.js";
import { collection, doc, setDoc, deleteDoc, addDoc, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  fetchPortalBundle,
  fetchAnnouncements,
  fetchSelectableMinistryRoles,
  saveAnnouncementRecord,
  deleteAnnouncementRecord,
  hasPortalManagementRight,
  DEFAULT_CHURCH_PROFILE,
  isLeadershipRoleName
} from "./services/portal-feed-service.js";
import { renderPublicFeedSections, renderAnnouncementBoard, renderPublicDjClasses } from "./ui/portal-public-sections.js";
import { renderMyProfileHeader, renderMyInterestsChecklist, renderMyDuties, renderMyBlockouts, renderMyDjClassesSection, renderMyPortalSubtabs, bindMemberSelfServiceForms } from "./ui/portal-member-view.js";
import { getMyAssignments, getMyUnavailability } from "./db-portal.js";
import { getUnavailability } from "./db-roster.js";
import { getDepartments, getDisciples } from "./db-master.js";
import { getAucklandTodayISO, getAllDjOfferings, getAllDjEnrollments, registerDiscipleToDjClass } from "./db-dj-class.js";
import { syncStickyNavWithToday } from "./ui/portal-sticky-nav-date.js";
const portalState = {
  profile: null,
  currentDiscipleDoc: null,
  activeMySubtab: "profile",
  editingAnnouncementId: null,
  churchProfile: { ...DEFAULT_CHURCH_PROFILE },
  announcements: [],
  snapshot: { activeDisciples: 0, totalDisciples: 0, departmentsCount: 0, rolesCount: 0 },
  selectableRoles: [],
  months: [],
  weeks: [],
  reflections: [],
  djOfferings: [],
  allDjEnrollments: [],
  allDisciples: [],
  allDepartments: [],
  myDuties: [],
  myBlockouts: [],
  loadErrors: [],
  publicBound: false
};
syncStickyNavWithToday();
function hasAdminBadgeInDom() {
  const profileArea = document.getElementById("myportal-subpanel-profile") || document.body;
  const txt = String(profileArea?.textContent || "").toUpperCase();
  return txt.includes("SYSTEM ADMIN") || txt.includes("CHURCH COORDINATOR");
}

function canManageChurchPortal() {
  const combinedProfile = {
    ...(portalState.profile || {}),
    discipleDoc: {
      ...((portalState.profile && portalState.profile.discipleDoc) || {}),
      ...(portalState.currentDiscipleDoc || {})
    }
  };
  return hasPortalManagementRight(combinedProfile) || hasAdminBadgeInDom();
}

function resolveManagedDepartments(discipleDoc, departments) {
  const activeDepts = (departments || []).filter(d => d.active !== false && d.is_active !== false);
  if (canManageChurchPortal()) return activeDepts;
  const email = String(discipleDoc?.email || portalState.profile?.email || "").trim().toLowerCase();
  const interests = Array.isArray(discipleDoc?.ministry_interests) ? discipleDoc.ministry_interests.map(i => String(i || "").trim().toLowerCase()) : [];
  return activeDepts.filter(dept => {
    const leads = String(dept.lead_emails || dept.lead_email || dept.head_email || "").split(/[,;\n]+/).map(e => e.trim().toLowerCase()).filter(Boolean);
    if (email && leads.includes(email)) return true;
    const deptLower = String(dept.name || "").trim().toLowerCase();
    return Boolean(deptLower) && interests.some(item => (item.startsWith("head of dept") || item.startsWith("lead of dept")) && item.includes(deptLower));
  });
}

async function resolveDiscipleForCurrentUser(profile) {
  if (profile?.discipleDoc) return profile.discipleDoc;
  const email = String(profile?.email || "").trim().toLowerCase();
  const name = String(profile?.displayName || profile?.name || "").trim().toLowerCase();
  try {
    const snap = await getDocs(collection(db, "disciples"));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return all.find(d => (email && String(d.email || "").trim().toLowerCase() === email) || (name && String(d.full_name || "").trim().toLowerCase() === name)) || null;
  } catch (err) {
    console.warn("[ui-portal] Failed to look up disciple profile:", err);
    return null;
  }
}

function syncSubtabsView() {
  const allowed = canManageChurchPortal();
  const editingAnn = portalState.editingAnnouncementId
    ? portalState.announcements.find(a => a.id === portalState.editingAnnouncementId) || null
    : null;
  renderMyPortalSubtabs({
    churchProfile: portalState.churchProfile,
    announcements: portalState.announcements,
    editingAnnouncement: editingAnn,
    canManage: allowed,
    activeSubtab: portalState.activeMySubtab
  });
}

async function saveChurchInfoToFirestore(formValues) {
  const statusEl = document.getElementById("my-cp-status");
  if (!canManageChurchPortal()) {
    if (statusEl) statusEl.textContent = "Error: Access denied (system admin or coordinator right required).";
    return;
  }
  const payload = {
    church_id: "ifgf_palmy",
    name: formValues.name || DEFAULT_CHURCH_PROFILE.name,
    service_day: formValues.service_day || DEFAULT_CHURCH_PROFILE.service_day,
    service_time: formValues.service_time || DEFAULT_CHURCH_PROFILE.service_time,
    address: formValues.address || DEFAULT_CHURCH_PROFILE.address,
    website_url: formValues.website_url || DEFAULT_CHURCH_PROFILE.website_url,
    timezone: "Pacific/Auckland",
    updated_at: serverTimestamp()
  };
  try {
    await setDoc(doc(db, "church_profile", "ifgf_palmy"), payload, { merge: true });
    portalState.churchProfile = { ...portalState.churchProfile, ...payload };
    renderPublicFeed();
    if (statusEl) statusEl.textContent = "Saved to Church Info.";
  } catch (err) {
    console.error("[ui-portal] Failed to save Church Info:", err);
    if (statusEl) statusEl.textContent = `Error: ${err?.message || err}`;
  }
}

async function handleSaveAnnouncement(announcementId, formValues) {
  const statusEl = document.getElementById("my-ann-status");
  if (!canManageChurchPortal()) {
    if (statusEl) statusEl.textContent = "Error: Access denied (system admin or coordinator right required).";
    return;
  }
  try {
    const authorName = portalState.currentDiscipleDoc?.full_name || portalState.profile?.discipleDoc?.full_name || portalState.profile?.displayName || portalState.profile?.email || "Portal Admin";
    await saveAnnouncementRecord(announcementId, formValues, authorName);
    portalState.editingAnnouncementId = null;
    const annRes = await fetchAnnouncements();
    portalState.announcements = annRes.items;
    syncSubtabsView();
    renderAnnouncementBoard(portalState.announcements, annRes.error || "");
    const nextStatus = document.getElementById("my-ann-status");
    if (nextStatus) nextStatus.textContent = "Announcement saved.";
  } catch (err) {
    console.error("[ui-portal] Failed to save announcement:", err);
    if (statusEl) statusEl.textContent = `Error: ${err?.message || err}`;
  }
}

async function handleDeleteAnnouncement(announcementId) {
  const statusEl = document.getElementById("my-ann-status");
  if (!canManageChurchPortal()) {
    if (statusEl) statusEl.textContent = "Error: Access denied (system admin or coordinator right required).";
    return;
  }
  try {
    await deleteAnnouncementRecord(announcementId);
    if (portalState.editingAnnouncementId === announcementId) portalState.editingAnnouncementId = null;
    const annRes = await fetchAnnouncements();
    portalState.announcements = annRes.items;
    syncSubtabsView();
    renderAnnouncementBoard(portalState.announcements, annRes.error || "");
  } catch (err) {
    console.error("[ui-portal] Failed to delete announcement:", err);
    if (statusEl) statusEl.textContent = `Error: ${err?.message || err}`;
  }
}

export async function initPublicPortal() {
  try {
    const bundle = await fetchPortalBundle();
    portalState.churchProfile = bundle.churchProfile;
    portalState.announcements = bundle.announcements;
    portalState.snapshot = bundle.snapshot;
    portalState.months = bundle.months;
    portalState.weeks = bundle.weeks;
    portalState.reflections = bundle.reflections;
    portalState.djOfferings = bundle.djOfferings;
    portalState.allDjEnrollments = bundle.allDjEnrollments;
    portalState.loadErrors = bundle.errors || [];
    bindPublicPortalEvents();
    renderPublicFeed();
  } catch (err) {
    console.error("[ui-portal] Church portal load error:", err);
    renderAnnouncementBoard([], err?.message || String(err));
    renderPublicDjClasses({ errorMessage: err?.message || String(err) });
  }
}

function renderPublicFeed() {
  renderPublicFeedSections({ state: portalState, isManager: canManageChurchPortal() });
  renderAnnouncementBoard(portalState.announcements, portalState.loadErrors.find(e => e.startsWith("announcements:")) || "");
  renderPublicDjClasses({
    djOfferings: portalState.djOfferings,
    allDjEnrollments: portalState.allDjEnrollments,
    allDisciples: portalState.allDisciples,
    discipleDoc: portalState.currentDiscipleDoc || portalState.profile?.discipleDoc || null,
    errorMessage: portalState.loadErrors.find(e => e.startsWith("dj_offerings:")) || ""
  });
}

function bindPublicPortalEvents() {
  if (portalState.publicBound) return;
  portalState.publicBound = true;
  const panel = document.getElementById("panel-public");
  if (!panel) return;

  panel.addEventListener("click", async (e) => {
    const jumpBtn = e.target.closest("button[data-jump-tab]");
    if (jumpBtn) {
      document.querySelector(`.tab-btn[data-tab="${jumpBtn.dataset.jumpTab}"]`)?.click();
      return;
    }
    const enrollBtn = e.target.closest("button[data-enroll-dj]");
    if (!enrollBtn) return;
    const discipleDoc = portalState.currentDiscipleDoc || portalState.profile?.discipleDoc;
    const offering = portalState.djOfferings.find(o => o.id === enrollBtn.dataset.enrollDj);
    if (!discipleDoc?.id || !offering) {
      alert("Error: Please sign in with a registered member account to enroll.");
      return;
    }
    try {
      await registerDiscipleToDjClass({ offering, disciple: discipleDoc, allEnrollments: portalState.allDjEnrollments });
      portalState.allDjEnrollments = await getAllDjEnrollments().catch(() => []);
      renderPublicDjClasses({ djOfferings: portalState.djOfferings, allDjEnrollments: portalState.allDjEnrollments, allDisciples: portalState.allDisciples, discipleDoc });
      renderMyDjClassesSection({ discipleDoc, djOfferings: portalState.djOfferings, allDjEnrollments: portalState.allDjEnrollments, onEnrollDone: refreshMemberSelfService });
    } catch (err) {
      console.error("[ui-portal] Failed to enroll in DJ class:", err);
      alert(`Error: Failed to enroll in DJ class (${err?.message || err})`);
    }
  });
}

export async function initMemberSelfService(profile) {
  portalState.profile = profile;
  bindMemberSelfServiceForms({
    getProfile: () => ({ ...(portalState.profile || {}), discipleDoc: portalState.currentDiscipleDoc || portalState.profile?.discipleDoc }),
    onReload: refreshMemberSelfService,
    onSelectSubtab: (tabName) => {
      if (!canManageChurchPortal() && tabName !== "profile") {
        portalState.activeMySubtab = "profile";
      } else {
        portalState.activeMySubtab = tabName;
      }
      syncSubtabsView();
    },
    onSaveChurchInfo: saveChurchInfoToFirestore,
    onSaveAnnouncement: handleSaveAnnouncement,
    onEditAnnouncement: (id) => {
      portalState.editingAnnouncementId = id || null;
      syncSubtabsView();
    },
    onDeleteAnnouncement: handleDeleteAnnouncement
  });
  await refreshMemberSelfService();
  renderPublicFeed();
}

async function refreshMemberSelfService() {
  const discipleDoc = await resolveDiscipleForCurrentUser(portalState.profile);
  const unregBanner = document.getElementById("member-unregistered-notice");
  const selfBody = document.getElementById("myportal-subpanel-profile") || document.getElementById("member-selfservice-body");
  if (!discipleDoc) {
    unregBanner?.classList.remove("hidden");
    selfBody?.classList.add("hidden");
    return;
  }
  portalState.currentDiscipleDoc = discipleDoc;
  portalState.profile = { ...portalState.profile, discipleDoc };
  unregBanner?.classList.add("hidden");
  selfBody?.classList.remove("hidden");

  const [duties, blockouts, rolesRes, allDepartments, allDisciples, djOfferings, allDjEnrollments] = await Promise.all([
    getMyAssignments(discipleDoc.id).catch(() => []),
    getMyUnavailability(discipleDoc.id).catch(() => []),
    fetchSelectableMinistryRoles(),
    getDepartments().catch(() => []),
    getDisciples().catch(() => []),
    getAllDjOfferings().catch(() => []),
    getAllDjEnrollments().catch(() => [])
  ]);

  const todayISO = getAucklandTodayISO();
  portalState.myDuties = duties.sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
  portalState.myBlockouts = blockouts.filter(b => (b.end_date || b.start_date || "") >= todayISO).sort((a, b) => String(a.start_date || "").localeCompare(String(b.start_date || "")));
  portalState.selectableRoles = rolesRes.items;
  portalState.allDepartments = allDepartments;
  portalState.allDisciples = allDisciples.filter(d => (d.status || "Active") === "Active");
  portalState.djOfferings = djOfferings;
  portalState.allDjEnrollments = allDjEnrollments;

  const managedDepts = resolveManagedDepartments(discipleDoc, allDepartments);
  renderMyProfileHeader(discipleDoc, portalState.myDuties, canManageChurchPortal(), managedDepts);
  if (document.getElementById("my-phone-input")) document.getElementById("my-phone-input").value = discipleDoc.phone || "";
  if (document.getElementById("my-address-input")) document.getElementById("my-address-input").value = discipleDoc.address || "";
  renderMyInterestsChecklist(portalState.selectableRoles, discipleDoc.ministry_interests || []);
  renderMyDuties(portalState.myDuties, portalState.weeks, portalState.churchProfile?.service_time, refreshMemberSelfService);
  renderMyBlockouts(portalState.myBlockouts, refreshMemberSelfService);
  renderMyDjClassesSection({ discipleDoc, djOfferings, allDjEnrollments, onEnrollDone: refreshMemberSelfService });

  const isManager = canManageChurchPortal();
  if (!isManager) {
    portalState.activeMySubtab = "profile";
    portalState.editingAnnouncementId = null;
  }
  syncSubtabsView();
}

export { addDoc, deleteDoc, getUnavailability, isLeadershipRoleName, fetchAnnouncements };
