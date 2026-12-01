/**
 * Nama Script: js/ui-portal.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai ./services/portal-feed-service.js, ./services/portal-actions-service.js, ./ui/portal-public-sections.js, ./ui/portal-member-view.js, ./ui/portal-sticky-nav-date.js, ./firebase-config.js, ./db-portal.js, ./db-roster.js, ./db-master.js, dan ./db-dj-class.js
 * Tujuan Script: Mengkoordinasikan render portal publik, bar navigasi sticky + tanggal TODAY(), dan Member Self-Service secara modular.
 */

import { db } from "./firebase-config.js";
import { collection, deleteDoc, addDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { fetchPortalBundle, fetchAnnouncements, fetchSelectableMinistryRoles, DEFAULT_CHURCH_PROFILE, isLeadershipRoleName } from "./services/portal-feed-service.js";
import { canManagePortal, resolveManagedDepartments, persistChurchInfo, persistAnnouncement, removeAnnouncement } from "./services/portal-actions-service.js";
import { renderPublicFeedSections, renderAnnouncementBoard, renderPublicDjClasses } from "./ui/portal-public-sections.js";
import { renderMyProfileHeader, renderMyInterestsChecklist, renderMyDuties, renderMyBlockouts, renderMyDjClassesSection, renderMyPortalSubtabs, bindMemberSelfServiceForms } from "./ui/portal-member-view.js";
import { getMyAssignments, getMyUnavailability } from "./db-portal.js";
import { getUnavailability } from "./db-roster.js";
import { getDisciples } from "./db-master.js";
import { getAucklandTodayISO, getAllDjOfferings, getAllDjEnrollments, registerDiscipleToDjClass } from "./db-dj-class.js";
import { syncStickyNavWithToday } from "./ui/portal-sticky-nav-date.js";

const state = {
  profile: null, currentDiscipleDoc: null, activeMySubtab: "profile", editingAnnouncementId: null,
  churchProfile: { ...DEFAULT_CHURCH_PROFILE }, announcements: [],
  snapshot: { activeDisciples: 0, totalDisciples: 0, departmentsCount: 0, rolesCount: 0 },
  selectableRoles: [], months: [], weeks: [], reflections: [], djOfferings: [],
  allDjEnrollments: [], allDisciples: [], allDepartments: [], myDuties: [], myBlockouts: [],
  loadErrors: [], publicBound: false
};

const canManage = () => canManagePortal(state.profile, state.currentDiscipleDoc);

async function findDiscipleDoc(profile) {
  if (profile?.discipleDoc) return profile.discipleDoc;
  const email = String(profile?.email || "").trim().toLowerCase();
  const name = String(profile?.displayName || profile?.name || "").trim().toLowerCase();
  try {
    const snap = await getDocs(collection(db, "disciples"));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return list.find(d => (email && String(d.email || "").trim().toLowerCase() === email) || (name && String(d.full_name || "").trim().toLowerCase() === name)) || null;
  } catch { return null; }
}

function syncSubtabs() {
  const editing = state.editingAnnouncementId ? state.announcements.find(a => a.id === state.editingAnnouncementId) || null : null;
  renderMyPortalSubtabs({ churchProfile: state.churchProfile, announcements: state.announcements, editingAnnouncement: editing, canManage: canManage(), activeSubtab: state.activeMySubtab });
}

function renderPublicFeed() {
  renderPublicFeedSections({ state, isManager: canManage() });
  renderAnnouncementBoard(state.announcements, state.loadErrors.find(e => e.startsWith("announcements:")) || "");
  renderPublicDjClasses({ djOfferings: state.djOfferings, allDjEnrollments: state.allDjEnrollments, allDisciples: state.allDisciples, discipleDoc: state.currentDiscipleDoc || state.profile?.discipleDoc || null, errorMessage: state.loadErrors.find(e => e.startsWith("dj_offerings:")) || "" });
}

function bindPublicEvents() {
  if (state.publicBound) return;
  state.publicBound = true;
  document.getElementById("panel-public")?.addEventListener("click", async (e) => {
    const jump = e.target.closest("button[data-jump-tab]");
    if (jump) return document.querySelector(`.tab-btn[data-tab="${jump.dataset.jumpTab}"]`)?.click();
    const btn = e.target.closest("button[data-enroll-dj]");
    const disciple = state.currentDiscipleDoc || state.profile?.discipleDoc;
    const offering = btn && state.djOfferings.find(o => o.id === btn.dataset.enrollDj);
    if (!btn) return;
    if (!disciple?.id || !offering) return alert("Error: Please sign in with a registered member account to enroll.");
    try {
      await registerDiscipleToDjClass({ offering, disciple, allEnrollments: state.allDjEnrollments });
      state.allDjEnrollments = await getAllDjEnrollments().catch(() => []);
      renderPublicDjClasses({ djOfferings: state.djOfferings, allDjEnrollments: state.allDjEnrollments, allDisciples: state.allDisciples, discipleDoc: disciple });
      renderMyDjClassesSection({ discipleDoc: disciple, djOfferings: state.djOfferings, allDjEnrollments: state.allDjEnrollments, onEnrollDone: refreshMember });
    } catch (err) { alert(`Error: Failed to enroll in DJ class (${err?.message || err})`); }
  });
}

export async function initPublicPortal() {
  try {
    const b = await fetchPortalBundle();
    Object.assign(state, { churchProfile: b.churchProfile, announcements: b.announcements, snapshot: b.snapshot, months: b.months, weeks: b.weeks, reflections: b.reflections, djOfferings: b.djOfferings, allDjEnrollments: b.allDjEnrollments, loadErrors: b.errors || [] });
    bindPublicEvents();
    renderPublicFeed();
  } catch (err) {
    renderAnnouncementBoard([], err?.message || String(err));
    renderPublicDjClasses({ errorMessage: err?.message || String(err) });
  }
  syncStickyNavWithToday();
}

export async function initMemberSelfService(profile) {
  state.profile = profile;
  bindMemberSelfServiceForms({
    getProfile: () => ({ ...(state.profile || {}), discipleDoc: state.currentDiscipleDoc || state.profile?.discipleDoc }),
    onReload: refreshMember,
    onSelectSubtab: (tab) => { state.activeMySubtab = !canManage() && tab !== "profile" ? "profile" : tab; syncSubtabs(); },
    onSaveChurchInfo: async (vals) => {
      const res = await persistChurchInfo(vals, canManage());
      if (res.ok) { state.churchProfile = { ...state.churchProfile, ...res.payload }; renderPublicFeed(); }
      const el = document.getElementById("my-cp-status");
      if (el) el.textContent = res.message;
    },
    onSaveAnnouncement: async (id, vals) => {
      const author = state.currentDiscipleDoc?.full_name || state.profile?.displayName || state.profile?.email || "Portal Admin";
      const res = await persistAnnouncement(id, vals, author, canManage());
      const el = document.getElementById("my-ann-status");
      if (!res.ok) { if (el) el.textContent = res.message; return; }
      state.editingAnnouncementId = null; state.announcements = res.items; syncSubtabs();
      renderAnnouncementBoard(state.announcements, res.error);
      const nextEl = document.getElementById("my-ann-status");
      if (nextEl) nextEl.textContent = res.message;
    },
    onEditAnnouncement: (id) => { state.editingAnnouncementId = id || null; syncSubtabs(); },
    onDeleteAnnouncement: async (id) => {
      const res = await removeAnnouncement(id, canManage());
      const el = document.getElementById("my-ann-status");
      if (!res.ok) { if (el) el.textContent = res.message; return; }
      if (state.editingAnnouncementId === id) state.editingAnnouncementId = null;
      state.announcements = res.items; syncSubtabs();
      renderAnnouncementBoard(state.announcements, res.error);
    }
  });
  await refreshMember();
  renderPublicFeed();
  syncStickyNavWithToday();
}

async function refreshMember() {
  const disciple = await findDiscipleDoc(state.profile);
  const unreg = document.getElementById("member-unregistered-notice");
  const body = document.getElementById("myportal-subpanel-profile") || document.getElementById("member-selfservice-body");
  if (!disciple) { unreg?.classList.remove("hidden"); body?.classList.add("hidden"); return; }
  state.currentDiscipleDoc = disciple; state.profile = { ...state.profile, discipleDoc: disciple };
  unreg?.classList.add("hidden"); body?.classList.remove("hidden");

  const [duties, blockouts, rolesRes, deptInfo, disciples, offerings, enrollments] = await Promise.all([
    getMyAssignments(disciple.id).catch(() => []), getMyUnavailability(disciple.id).catch(() => []),
    fetchSelectableMinistryRoles(), resolveManagedDepartments(disciple, state.profile?.email, canManage()),
    getDisciples().catch(() => []), getAllDjOfferings().catch(() => []), getAllDjEnrollments().catch(() => [])
  ]);
  const todayISO = getAucklandTodayISO();
  state.myDuties = duties.sort((a, b) => String(a.service_date || "").localeCompare(String(b.service_date || "")));
  state.myBlockouts = blockouts.filter(b => (b.end_date || b.start_date || "") >= todayISO).sort((a, b) => String(a.start_date || "").localeCompare(String(b.start_date || "")));
  Object.assign(state, { selectableRoles: rolesRes.items, allDepartments: deptInfo.allDepartments, allDisciples: disciples.filter(d => (d.status || "Active") === "Active"), djOfferings: offerings, allDjEnrollments: enrollments });

  renderMyProfileHeader(disciple, state.myDuties, canManage(), deptInfo.managedDepartments);
  if (document.getElementById("my-phone-input")) document.getElementById("my-phone-input").value = disciple.phone || "";
  if (document.getElementById("my-address-input")) document.getElementById("my-address-input").value = disciple.address || "";
  renderMyInterestsChecklist(state.selectableRoles, disciple.ministry_interests || []);
  renderMyDuties(state.myDuties, state.weeks, state.churchProfile?.service_time, refreshMember);
  renderMyBlockouts(state.myBlockouts, refreshMember);
  renderMyDjClassesSection({ discipleDoc: disciple, djOfferings: offerings, allDjEnrollments: enrollments, onEnrollDone: refreshMember });
  if (!canManage()) { state.activeMySubtab = "profile"; state.editingAnnouncementId = null; }
  syncSubtabs();
}

export { addDoc, deleteDoc, getUnavailability, isLeadershipRoleName, fetchAnnouncements };
