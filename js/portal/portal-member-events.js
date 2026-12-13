/**
 * Nama Script: js/portal/portal-member-events.js
 * File Terkoneksi / Dipakai: js/ui-portal.js, js/db-portal.js, js/db-roster.js, js/db-dj-class.js, js/portal/portal-helpers.js, js/portal/portal-my-subtabs.js, js/portal/portal-subtab-church-info.js, js/portal/portal-subtab-announcements.js, js/portal/portal-my-curriculum.js, js/service-archives-tab.js
 * Tujuan Script: Menangani event submit, perpindahan sub-tab My Portal (termasuk Profile, Care & Growth, DJ Syllabus, dan Media & Services), guard hak akses sub-tab, serta delegasi aksi sub-tab.
 */
import { db } from "../firebase-config.js";
import { addDoc, collection, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { updateMyContactProfile } from "../db-portal.js";
import { addUnavailability } from "../db-roster.js";
import { normalizeDjKey, getAucklandTodayISO, getAllDjOfferings, createDjClassOffering } from "../db-dj-class.js";
import { esc, formatDisplayDate, canManageCurriculum, canManageDeptRoles, canManagePortalDisciples, canManageMediaServices, canManageDjClasses, hasPortalPermission } from "./portal-helpers.js";
import { renderPublicDjClasses } from "./portal-public-ui.js";
import { applyMemberPortalLayoutOrder, renderMyDjClassesSection } from "./portal-member-ui.js";
import { renderDjFacilitatorTeachingPanel, loadSelectedDjEnrollmentsIntoState } from "./portal-staff-panels.js";
import { renderMyPortalSubtabs } from "./portal-my-subtabs.js";
import { handleChurchInfoSubmit } from "./portal-subtab-church-info.js";
import { handleAnnouncementSubmit, handleAnnouncementDelete } from "./portal-subtab-announcements.js";
import { renderMyPortalCurriculumSubtab, hideMyPortalCurriculumSubtab } from "./portal-my-curriculum.js";
import { initMediaServicesTab, refreshServiceArchives } from "../service-archives-tab.js";

const VALID_MY_SUBTABS = new Set(["profile", "care-growth", "church-info", "announcements", "dept-roles", "curriculum", "media-services", "disciples", "dj-syllabus"]);

function isSubtabAuthorized(profile, subtabKey) {
  if (subtabKey === "curriculum") return canManageCurriculum(profile);
  if (subtabKey === "dept-roles") return canManageDeptRoles(profile);
  if (subtabKey === "disciples") return canManagePortalDisciples(profile);
  if (subtabKey === "media-services") return canManageMediaServices(profile);
  return true;
}

function isPrayerRoleUser(profile) {
  const roleVal = String(profile?.role || profile?.discipleDoc?.role || "").toLowerCase();
  const rolesArr = Array.isArray(profile?.roles) ? profile.roles.map(r => String(r).toLowerCase()) : [];
  return hasPortalPermission(profile, "prayer") || roleVal === "prayer" || rolesArr.includes("prayer");
}

function hidePrayerBoxSection() {
  const box = document.getElementById("myportal-prayer-box");
  if (box) box.classList.add("hidden");
}

async function renderPrayerBoxSection(memberBody, portalState) {
  if (!memberBody) return;
  if (portalState?.activeMySubtab !== "profile") {
    hidePrayerBoxSection();
    return;
  }
  let box = document.getElementById("myportal-prayer-box");
  if (!box) { box = document.createElement("div"); box.id = "myportal-prayer-box"; }
  const isPrayer = isPrayerRoleUser(portalState?.profile);
  let requestsHtml = "";
  if (isPrayer) {
    const snap = await getDocs(collection(db, "prayer_requests")).catch(() => null);
    const items = snap ? snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || ""))) : [];
    requestsHtml = `<div class="mt-4 pt-4 border-t border-slate-200 space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-700">Prayer Requests to Pray For</h4>${items.length ? items.map(it => `<div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1"><div class="flex items-center justify-between font-semibold text-slate-900"><span>${esc(it.requester_name || "Member")}</span><span>${esc(formatDisplayDate(it.created_date || ""))}</span></div><p class="text-slate-700">${esc(it.burden || it.prayer_points || "")}</p></div>`).join("") : `<p class="text-xs text-slate-500">No prayer requests yet.</p>`}</div>`;
  }
  box.className = "bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3";
  box.innerHTML = `<div><h3 class="font-bold text-sm text-slate-900">🙏 Prayer Request</h3><p class="text-[11px] text-slate-500">Share your burden and prayer points with our prayer team</p></div><form id="form-my-prayer-request" class="space-y-2.5"><textarea id="my-prayer-points-input" rows="3" required placeholder="Write your burden or prayer points..." class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800"></textarea><div class="flex items-center justify-between gap-2"><span id="my-prayer-status" class="text-xs font-medium text-emerald-700"></span><button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">Submit Prayer Request</button></div></form>${requestsHtml}`;
  memberBody.appendChild(box);
}

function toggleMediaServicesSubpanel(show) {
  const profilePanel = document.getElementById("myportal-subpanel-profile");
  const mediaPanel = document.getElementById("myportal-subpanel-media-services");
  if (mediaPanel) {
    mediaPanel.classList.toggle("hidden", !show);
    mediaPanel.style.display = show ? "block" : "none";
  }
  if (profilePanel && show) profilePanel.classList.add("hidden");
  if (show) {
    initMediaServicesTab();
    refreshServiceArchives();
  }
}

export function applyMyPortalSubtabView(portalState, subtabKey) {
  if (!portalState) return;
  const candidateKey = VALID_MY_SUBTABS.has(subtabKey) ? subtabKey : "profile";
  const resolvedKey = isSubtabAuthorized(portalState.profile, candidateKey) ? candidateKey : "profile";
  portalState.activeMySubtab = resolvedKey;
  if (resolvedKey !== "profile") hidePrayerBoxSection();
  const profilePanel = document.getElementById("myportal-subpanel-profile");
  if (profilePanel && resolvedKey !== "media-services") profilePanel.classList.remove("hidden");
  applyMemberPortalLayoutOrder(portalState);
  const memberBody = document.getElementById("member-selfservice-body");
  if (resolvedKey === "curriculum") {
    toggleMediaServicesSubpanel(false);
    Array.from(memberBody?.children || []).forEach(child => {
      if (child.id !== "myportal-curriculum-subpanel") child.classList.add("hidden");
    });
    renderMyPortalCurriculumSubtab(memberBody, portalState.profile).catch(err => console.error("[portal-member-events] Failed to render Curriculum subtab:", err));
  } else if (resolvedKey === "media-services") {
    hideMyPortalCurriculumSubtab();
    toggleMediaServicesSubpanel(true);
  } else {
    hideMyPortalCurriculumSubtab();
    toggleMediaServicesSubpanel(false);
    if (resolvedKey === "profile") renderPrayerBoxSection(memberBody, portalState).catch(err => console.error("[portal-member-events] Failed to render prayer box:", err));
    else hidePrayerBoxSection();
  }
  renderMyPortalSubtabs({ ...portalState, activeSubtab: resolvedKey });
}

async function handleCreateDjOfferingSubmit(formEl, portalState) {
  if (!canManageDjClasses(portalState.profile)) return alert("Only DJ Facilitators or System Admins can open a new DJ class.");
  const classKey = normalizeDjKey(document.getElementById("dj-new-level")?.value || "come");
  const btn = formEl.querySelector('button[type="submit"]');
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
    formEl.reset();
    if (document.getElementById("dj-new-open")) document.getElementById("dj-new-open").value = getAucklandTodayISO();
    portalState.djOfferings = await getAllDjOfferings().catch(err => { console.warn("[portal-member-events] Failed to reload DJ offerings:", err); return []; });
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

function bindMemberBodyEvents(memberBody, portalState) {
  if (!memberBody || memberBody.dataset.portalActionsBound) return;
  memberBody.dataset.portalActionsBound = "true";
  memberBody.addEventListener("submit", async e => {
    if (e.target.id === "form-my-church-info") {
      e.preventDefault();
      await handleChurchInfoSubmit(e.target, portalState, () => applyMemberPortalLayoutOrder(portalState));
    } else if (e.target.id === "form-my-announcement" || e.target.id === "form-announcement") {
      e.preventDefault();
      await handleAnnouncementSubmit(e.target, portalState, () => applyMemberPortalLayoutOrder(portalState));
    } else if (e.target.id === "form-create-dj-offering") {
      e.preventDefault();
      await handleCreateDjOfferingSubmit(e.target, portalState);
    } else if (e.target.id === "form-my-prayer-request") {
      e.preventDefault();
      const inputEl = document.getElementById("my-prayer-points-input");
      const statusEl = document.getElementById("my-prayer-status");
      const text = (inputEl?.value || "").trim();
      if (!text) return;
      const btn = e.target.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await addDoc(collection(db, "prayer_requests"), {
          requester_id: portalState.profile?.discipleDoc?.id || portalState.profile?.uid || "",
          requester_name: portalState.profile?.discipleDoc?.full_name || portalState.profile?.displayName || portalState.profile?.email || "Member",
          burden: text, prayer_points: text, created_date: getAucklandTodayISO(), created_at: serverTimestamp()
        });
        if (inputEl) inputEl.value = "";
        if (statusEl) statusEl.textContent = "Prayer request submitted.";
        await renderPrayerBoxSection(memberBody, portalState);
      } catch (err) {
        console.error("[portal-member-events] Failed to submit prayer request:", err);
        if (statusEl) statusEl.textContent = "Failed to submit prayer request.";
      } finally { if (btn) btn.disabled = false; }
    }
  });
  memberBody.addEventListener("click", async e => {
    if (e.target.closest("#btn-toggle-my-church-editor")) {
      document.getElementById("form-my-church-info")?.classList.toggle("hidden");
      return;
    }
    const delBtn = e.target.closest("button[data-delete-ann], button[data-delete-my-ann]");
    if (!delBtn) return;
    const annId = delBtn.dataset.deleteAnn || delBtn.dataset.deleteMyAnn;
    await handleAnnouncementDelete(annId, delBtn, portalState, () => applyMemberPortalLayoutOrder(portalState));
  });
}

function bindMemberForms(portalState, refreshMemberSelfService) {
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
    catch (err) { console.error("[portal-member-events] Failed to save unavailable date:", err); alert("Failed to save unavailable date: " + (err?.message || err)); }
    finally { if (btn) btn.disabled = false; }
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

export function bindMemberPortalEvents(portalState, refreshMemberSelfService) {
  if (portalState.memberEventsBound) return;
  portalState.memberEventsBound = true;
  if (!portalState.subtabChangeListenerBound) {
    portalState.subtabChangeListenerBound = true;
    document.addEventListener("myportal:subtab-change", e => {
      const subtabKey = e?.detail?.subtab;
      if (subtabKey) applyMyPortalSubtabView(portalState, subtabKey);
    });
  }
  bindMemberBodyEvents(document.getElementById("member-selfservice-body"), portalState);
  bindMemberForms(portalState, refreshMemberSelfService);
}
