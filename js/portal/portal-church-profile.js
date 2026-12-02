/*
Nama Script: js/portal/portal-church-profile.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/firebase-config.js, js/portal/portal-helpers.js, js/portal/portal-public-ui.js, js/portal/portal-member-ui.js, js/portal/portal-my-subtabs.js, js/ui/portal-sticky-nav-date.js
Tujuan Script: Mengelola penyimpanan data profil gereja (church_profile) ke Firestore dan penyegaran tampilan terkait.
*/

import { db } from "../firebase-config.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { canManageChurchPortal } from "./portal-helpers.js";
import { renderPublicFeed } from "./portal-public-ui.js";
import { renderMyDuties } from "./portal-member-ui.js";
import { renderMyPortalSubtabs } from "./portal-my-subtabs.js";
import { syncStickyNavWithToday } from "../ui/portal-sticky-nav-date.js";

export async function saveChurchProfileFromForm(portalState, formEl) {
  if (!canManageChurchPortal(portalState.profile)) return;

  const payload = {
    church_id: "ifgf_palmy",
    name: document.getElementById("cp-name")?.value.trim() || "IFGF Palmerston North",
    service_day: document.getElementById("cp-day")?.value.trim() || "Sunday",
    service_time: document.getElementById("cp-time")?.value.trim() || "4:30 PM",
    address: document.getElementById("cp-address")?.value.trim() || "Palmerston North, New Zealand",
    website_url: document.getElementById("cp-website")?.value.trim() || "https://ifgfpalmy.org",
    timezone: "Pacific/Auckland",
    updated_at: serverTimestamp()
  };

  try {
    await setDoc(doc(db, "church_profile", "ifgf_palmy"), payload, { merge: true });
    portalState.churchProfile = { ...portalState.churchProfile, ...payload };
    document.getElementById("church-profile-editor")?.classList.add("hidden");
    renderPublicFeed(portalState);
    // Pertahankan activeMySubtab agar highlight subtab aktif tidak kembali ke profile.
    renderMyPortalSubtabs({ ...portalState, activeSubtab: portalState.activeMySubtab });
    syncStickyNavWithToday();
    if (portalState.profile?.discipleDoc) renderMyDuties(portalState);
    if (formEl) alert("Church Info saved.");
  } catch (err) {
    console.error("[portal-church-profile] Failed to save church profile:", err);
    alert("Failed to save church profile: " + (err?.message || err));
  }
}

export function bindChurchProfileForm(containerEl, portalState) {
  if (!containerEl || containerEl.dataset.churchProfileSubmitBound === "true") return;
  containerEl.dataset.churchProfileSubmitBound = "true";

  containerEl.addEventListener("submit", async e => {
    if (e.target.id !== "form-church-profile") return;
    e.preventDefault();
    await saveChurchProfileFromForm(portalState, e.target);
  });
}
