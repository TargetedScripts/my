/**
 * Nama Script: js/services/portal-actions-service.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js; memakai ../firebase-config.js, ./portal-feed-service.js, dan ../db-master.js
 * Tujuan Script: Menyediakan pengecekan hak akses manajemen portal serta aksi penyimpanan Church Info dan Announcements ke Firestore.
 */

import { db } from "../firebase-config.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  fetchAnnouncements,
  saveAnnouncementRecord,
  deleteAnnouncementRecord,
  hasPortalManagementRight,
  DEFAULT_CHURCH_PROFILE
} from "./portal-feed-service.js";
import { getDepartments } from "../db-master.js";

export function hasAdminBadgeInDom() {
  const area = document.getElementById("myportal-subpanel-profile") || document.body;
  const txt = String(area?.textContent || "").toUpperCase();
  return txt.includes("SYSTEM ADMIN") || txt.includes("CHURCH COORDINATOR");
}

export function canManagePortal(profile, currentDiscipleDoc) {
  const combined = {
    ...(profile || {}),
    discipleDoc: { ...((profile && profile.discipleDoc) || {}), ...(currentDiscipleDoc || {}) }
  };
  return hasPortalManagementRight(combined) || hasAdminBadgeInDom();
}

export async function resolveManagedDepartments(discipleDoc, profileEmail, canManage) {
  const depts = await getDepartments().catch(() => []);
  const active = (depts || []).filter(d => d.active !== false && d.is_active !== false);
  if (canManage) return { allDepartments: depts, managedDepartments: active };
  const email = String(discipleDoc?.email || profileEmail || "").trim().toLowerCase();
  const interests = Array.isArray(discipleDoc?.ministry_interests)
    ? discipleDoc.ministry_interests.map(i => String(i || "").trim().toLowerCase())
    : [];
  const managed = active.filter(dept => {
    const leads = String(dept.lead_emails || dept.lead_email || dept.head_email || "")
      .split(/[,;\n]+/).map(e => e.trim().toLowerCase()).filter(Boolean);
    if (email && leads.includes(email)) return true;
    const deptLower = String(dept.name || "").trim().toLowerCase();
    return Boolean(deptLower) && interests.some(item => (item.startsWith("head of dept") || item.startsWith("lead of dept")) && item.includes(deptLower));
  });
  return { allDepartments: depts, managedDepartments: managed };
}

export async function persistChurchInfo(formValues, allowed) {
  if (!allowed) return { ok: false, message: "Error: Access denied (system admin or coordinator right required)." };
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
  await setDoc(doc(db, "church_profile", "ifgf_palmy"), payload, { merge: true });
  return { ok: true, payload, message: "Saved to Church Info." };
}

export async function persistAnnouncement(announcementId, formValues, authorName, allowed) {
  if (!allowed) return { ok: false, message: "Error: Access denied (system admin or coordinator right required)." };
  await saveAnnouncementRecord(announcementId, formValues, authorName || "Portal Admin");
  const annRes = await fetchAnnouncements();
  return { ok: true, items: annRes.items, error: annRes.error || "", message: "Announcement saved." };
}

export async function removeAnnouncement(announcementId, allowed) {
  if (!allowed) return { ok: false, message: "Error: Access denied (system admin or coordinator right required)." };
  await deleteAnnouncementRecord(announcementId);
  const annRes = await fetchAnnouncements();
  return { ok: true, items: annRes.items, error: annRes.error || "" };
}
