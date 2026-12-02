/*
Nama Script: js/portal/portal-member-events.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/firebase-config.js, js/db-portal.js, js/db-roster.js, js/db-dj-class.js, js/portal/portal-my-subtabs.js
Tujuan Script: Menangani event submit, perpindahan sub-tab My Portal, refresh tampilan Church Info setelah simpan, dan kelola Announcement Board.
*/

import { db } from "../firebase-config.js";
import { collection, doc, addDoc, deleteDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { updateMyContactProfile } from "../db-portal.js";
import { addUnavailability } from "../db-roster.js";
import { normalizeDjKey, getAucklandTodayISO, getAllDjOfferings, createDjClassOffering } from "../db-dj-class.js";
import { canManageAnnouncements, canManageChurchPortal, canManageDjClasses, fetchAnnouncements } from "./portal-helpers.js";
import { renderAnnouncementBoard, renderPublicDjClasses, renderPublicFeed } from "./portal-public-ui.js";
import { applyMemberPortalLayoutOrder, renderMyDjClassesSection } from "./portal-member-ui.js";
import { renderDjFacilitatorTeachingPanel, loadSelectedDjEnrollmentsIntoState } from "./portal-staff-panels.js";
import { renderMyPortalSubtabs } from "./portal-my-subtabs.js";

const VALID_MY_SUBTABS = new Set(["profile", "church-info", "announcements", "dept-roles", "curriculum", "media-services"]);

export function applyMyPortalSubtabView(portalState, subtabKey) {
  if (!portalState) return;
  portalState.activeMySubtab = VALID_MY_SUBTABS.has(subtabKey) ? subtabKey : "profile";
  applyMemberPortalLayoutOrder(portalState);
  renderMyPortalSubtabs(portalState);
}

export function bindMemberPortalEvents(portalState, refreshMemberSelfService) {
  if (portalState.memberEventsBound) return;
  portalState.memberEventsBound = true;
  const memberBody = document.getElementById("member-selfservice-body");

  if (!portalState.subtabChangeListenerBound) {
    portalState.subtabChangeListenerBound = true;
    document.addEventListener("myportal:subtab-change", e => {
      const subtabKey = e?.detail?.subtab;
      if (subtabKey) applyMyPortalSubtabView(portalState, subtabKey);
    });
  }

  if (memberBody && !memberBody.dataset.portalActionsBound) {
    memberBody.dataset.portalActionsBound = "true";

    memberBody.addEventListener("submit", async e => {
      if (e.target.id === "form-my-church-info") {
        e.preventDefault();
        if (!canManageChurchPortal(portalState.profile)) return alert("You do not have Church Info edit access.");
        const payload = {
          church_id: portalState.churchProfile?.church_id || "ifgf_palmy",
          name: document.getElementById("my-cp-name")?.value.trim() || "IFGF Palmerston North",
          service_day: document.getElementById("my-cp-day")?.value.trim() || "Sunday",
          service_time: document.getElementById("my-cp-time")?.value.trim() || "4:30 PM",
          address: document.getElementById("my-cp-address")?.value.trim() || "Palmerston North, New Zealand",
          website_url: document.getElementById("my-cp-website")?.value.trim() || "https://ifgfpalmy.org",
          timezone: portalState.churchProfile?.timezone || "Pacific/Auckland",
          updated_at: serverTimestamp()
        };
        const btn = e.target.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          await setDoc(doc(db, "church_profile", payload.church_id), payload, { merge: true });
          portalState.churchProfile = { ...portalState.churchProfile, ...payload };
          renderPublicFeed(portalState);
          // Render ulang panel subtab agar nilai display di atas langsung segar dan form tertutup.
          applyMemberPortalLayoutOrder(portalState);
          document.getElementById("form-my-church-info")?.classList.add("hidden");
          alert("Church Info saved.");
        } catch (err) {
          console.error("[portal-member-events] Failed to update church info:", err);
          alert("Failed to update church info: " + (err?.message || err));
        } finally { if (btn) btn.disabled = false; }
      } else if (e.target.id === "form-my-announcement" || e.target.id === "form-announcement") {
        e.preventDefault();
        if (!canManageAnnouncements(portalState.profile)) return alert("You do not have Announcement Board posting access.");
        const isSubtabForm = e.target.id === "form-my-announcement";
        const title = document.getElementById(isSubtabForm ? "my-ann-title" : "ann-title")?.value.trim() || "";
        const body = document.getElementById(isSubtabForm ? "my-ann-body" : "ann-body")?.value.trim() || "";
        if (!title || !body) return;
        const btn = e.target.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          await addDoc(collection(db, "announcements"), {
            church_id: portalState.churchProfile.church_id || "ifgf_palmy",
            title,
            category: document.getElementById(isSubtabForm ? "my-ann-category" : "ann-category")?.value.trim() || "General",
            body,
            pinned: Boolean(document.getElementById(isSubtabForm ? "my-ann-pinned" : "ann-pinned")?.checked),
            announcement_date: getAucklandTodayISO(),
            author_name: portalState.profile?.discipleDoc?.full_name || portalState.profile?.displayName || "Admin",
            is_active: true,
            created_at: serverTimestamp()
          });
          e.target.reset();
          portalState.announcements = await fetchAnnouncements();
          renderAnnouncementBoard({ announcements: portalState.announcements });
          applyMemberPortalLayoutOrder(portalState);
        } catch (err) {
          console.error("[portal-member-events] Failed to post announcement:", err);
          alert("Failed to post announcement: " + (err?.message || err));
        } finally { if (btn) btn.disabled = false; }
      } else if (e.target.id === "form-create-dj-offering") {
        e.preventDefault();
        if (!canManageDjClasses(portalState.profile)) return alert("Only DJ Facilitators or System Admins can open a new DJ class.");
        const classKey = normalizeDjKey(document.getElementById("dj-new-level")?.value || "come");
        const btn = e.target.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        try {
          const created = await createDjClassOffering({
            class_key: classKey, class_name: classKey.charAt(0).toUpperCase() + classKey.slice(1),
            class_title: document.getElementById("dj-new-title")?.value.trim() || "",
            facilitator_id: portalState.profile?.discipleDoc?.id || portalState.profile?.uid || "",
            facilitator_name: portalState.profile?.discipleDoc?.full_name || portalState.profile?.displayName || "Facilitator",
            facilitator_email: portalState.profile?.discipleDoc?.email || portalState.profile?.email || "",
            registration_open_date: document.getElementById("dj-new-open")?.value || getAucklandTodayISO(),
            registration_close_date: document.getElementById("dj-new-close")?.value || "",
            is_hidden: Boolean(document.getElementById("dj-new-hidden")?.checked)
          });
          e.target.reset();
          if (document.getElementById("dj-new-open")) document.getElementById("dj-new-open").value = getAucklandTodayISO();
          portalState.djOfferings = await getAllDjOfferings().catch(() => []);
          if (created?.id) portalState.selectedDjOfferingId = created.id;
          renderPublicDjClasses(portalState);
          if (portalState.profile?.discipleDoc) {
            await loadSelectedDjEnrollmentsIntoState(portalState);
            renderMyDjClassesSection(portalState);
            renderDjFacilitatorTeachingPanel(portalState);
            applyMemberPortalLayoutOrder(portalState);
          }
        } catch (err) {
          console.error("[portal-member-events] Failed to create DJ class:", err);
          alert("Failed to create DJ class: " + (err?.message || err));
        } finally { if (btn) btn.disabled = false; }
      }
    });

    memberBody.addEventListener("click", async e => {
      if (e.target.closest("#btn-toggle-my-church-editor")) {
        document.getElementById("form-my-church-info")?.classList.toggle("hidden");
        return;
      }
      const delBtn = e.target.closest("button[data-delete-ann], button[data-delete-my-ann]");
      if (!delBtn || !canManageAnnouncements(portalState.profile)) return;
      const annId = delBtn.dataset.deleteAnn || delBtn.dataset.deleteMyAnn;
      if (!annId || !confirm("Delete this announcement?")) return;
      delBtn.disabled = true;
      try {
        await deleteDoc(doc(db, "announcements", annId));
        portalState.announcements = portalState.announcements.filter(a => a.id !== annId);
        renderAnnouncementBoard({ announcements: portalState.announcements });
        applyMemberPortalLayoutOrder(portalState);
      } catch (err) {
        console.error("[portal-member-events] Failed to delete announcement:", err);
        delBtn.disabled = false;
        alert("Failed to delete announcement: " + (err?.message || err));
      }
    });
  }

  document.getElementById("form-my-blockout")?.addEventListener("submit", async e => {
    e.preventDefault();
    const dDoc = portalState.profile?.discipleDoc;
    if (!dDoc || dDoc._isAdminFallback) return;
    const fromDate = document.getElementById("my-blockout-from").value;
    const toDate = document.getElementById("my-blockout-to").value || fromDate;
    const reason = document.getElementById("my-blockout-reason").value.trim();
    if (!fromDate) return;
    if (toDate < fromDate) return alert("'To Date' cannot be earlier than 'From Date'.");
    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try { await addUnavailability({ disciple_id: dDoc.id, disciple_name: dDoc.full_name, start_date: fromDate, end_date: toDate, reason }); e.target.reset(); await refreshMemberSelfService(); }
    catch (err) {
      console.error("[portal-member-events] Failed to save unavailable date:", err);
      alert("Failed to save unavailable date: " + (err?.message || err));
    } finally { if (btn) btn.disabled = false; }
  });

  document.getElementById("form-my-profile")?.addEventListener("submit", async e => {
    e.preventDefault();
    const dDoc = portalState.profile?.discipleDoc;
    if (!dDoc || dDoc._isAdminFallback) return;
    const phone = document.getElementById("my-phone-input").value.trim();
    const address = document.getElementById("my-address-input").value.trim();
    const interests = Array.from(document.querySelectorAll('input[name="my-interest-role"]:checked')).map(cb => cb.value.trim()).filter(Boolean);
    const btn = e.target.querySelector('button[type="submit"]');
    const orig = btn?.textContent || "Save Changes";
    if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
    try {
      await updateMyContactProfile(dDoc.id, { phone, address, ministry_interests: interests });
      Object.assign(portalState.profile.discipleDoc, { phone, address, ministry_interests: interests });
      if (btn) { btn.textContent = "✅ Saved!"; setTimeout(() => { btn.textContent = orig; }, 2000); }
    } catch (err) {
      console.error("[portal-member-events] Failed to update profile:", err);
      if (btn) btn.textContent = orig;
      alert("Failed to update profile: " + (err?.message || err));
    } finally { if (btn) btn.disabled = false; }
  });
}
