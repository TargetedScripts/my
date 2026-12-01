/*
Nama Script: js/ui-portal.js
File Terkoneksi / Dipakai: js/db-content.js, js/db-master.js, js/db-roster.js, js/portal/portal-helpers.js, js/portal/portal-member-views.js, js/portal/portal-dj-dept.js
Tujuan Script: Mengkoordinasikan state portal jemaat, pemuatan data lintas koleksi, dan sinkronisasi tampilan portal publik/anggota.
*/

import { getDailyReflections, getSundayServices, getWeeklyInsights } from "./db-content.js";
import { getDepartments, getDisciples, saveDisciple } from "./db-master.js";
import { renderPortalAnnouncements, renderNextSundayAndReflection, renderMemberDutiesAndBlockouts, renderMemberProfileForm } from "./portal/portal-member-views.js";
import { renderDjClassesSection, renderHeadOfDeptPanel, renderDjFacilitatorPanel } from "./portal/portal-dj-dept.js";

const portalState = {
  currentUser: null, profile: null, announcements: [], sundayServices: [],
  weeks: [], reflections: [], departments: [], disciples: [],
  rosters: [], blockouts: [], djClasses: [], eventsBound: false
};

async function safeGet(fn, fallback = []) {
  try {
    const res = await fn();
    return Array.isArray(res) ? res : fallback;
  } catch (err) {
    console.warn("[ui-portal] Data fetch fallback:", err);
    return fallback;
  }
}

export async function initPublicPortal(userProfile = null) {
  if (userProfile) portalState.currentUser = userProfile;
  const [reflections, sundayServices, weeks, departments, disciples] = await Promise.all([
    safeGet(getDailyReflections),
    safeGet(getSundayServices),
    safeGet(getWeeklyInsights),
    safeGet(getDepartments),
    safeGet(getDisciples)
  ]);

  const email = String(portalState.currentUser?.email || "").trim().toLowerCase();
  const matchedProfile = disciples.find(d => String(d.email || "").trim().toLowerCase() === email) || userProfile || null;

  Object.assign(portalState, {
    profile: matchedProfile, reflections, sundayServices, weeks, departments, disciples
  });

  renderPortalAnnouncements(portalState.announcements);
  renderNextSundayAndReflection(portalState);
  renderMemberDutiesAndBlockouts(portalState);
  renderMemberProfileForm(portalState);
  renderDjClassesSection(portalState);
  renderHeadOfDeptPanel(portalState);
  renderDjFacilitatorPanel(portalState);
  bindPortalEvents();
}

export async function refreshPortalWithContext(context = {}) {
  Object.assign(portalState, context);
  await initPublicPortal(context.currentUser || portalState.currentUser);
}

function bindPortalEvents() {
  if (portalState.eventsBound) return;
  portalState.eventsBound = true;

  const profForm = document.getElementById("portal-profile-form");
  if (!profForm) return;
  profForm.addEventListener("submit", async e => {
    e.preventDefault();
    const targetId = portalState.profile?.id || null;
    await saveDisciple(targetId, {
      full_name: (document.getElementById("portal-prof-name")?.value || "").trim(),
      phone: (document.getElementById("portal-prof-phone")?.value || "").trim(),
      address: (document.getElementById("portal-prof-address")?.value || "").trim(),
      in_icare: (document.getElementById("portal-prof-icare")?.value || "").trim()
    });
    await initPublicPortal(portalState.currentUser);
    alert("Profile updated.");
  });
}
