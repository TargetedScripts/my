/**
 * Nama Script: js/services/portal-feed-service.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js; memakai ../firebase-config.js, ../db-portal.js, ../db-content.js, ../db-dj-class.js, dan ../db-master.js
 * Tujuan Script: Mengambil dan mengelola data profil gereja, pengumuman Firestore, ringkasan hub, tema, jadwal ibadah, refleksi harian, dan kelas DJ tanpa manipulasi DOM.
 */

import { db } from "../firebase-config.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getPublicMonthlyThemes, getPublicWeeklyInsights } from "../db-portal.js";
import { getDailyReflections, seedNov20toDec31Reflections } from "../db-content.js";
import { getAllDjOfferings, getAllDjEnrollments } from "../db-dj-class.js";
import { getDepartments, getRolesReference } from "../db-master.js";

export const DEFAULT_CHURCH_PROFILE = {
  church_id: "ifgf_palmy",
  name: "IFGF Palmerston North",
  address: "Palmerston North, New Zealand",
  service_day: "Sunday",
  service_time: "4:30 PM",
  timezone: "Pacific/Auckland",
  website_url: "https://ifgfpalmy.org"
};

export function hasPortalManagementRight(profile) {
  if (!profile) return false;
  const docObj = profile.discipleDoc || {};
  if (
    profile.isAdmin === true ||
    profile.isSysAdmin === true ||
    profile.isSystemAdmin === true ||
    docObj.isAdmin === true ||
    docObj.is_admin === true ||
    docObj.isSysAdmin === true
  ) {
    return true;
  }

  const candidateRoles = [
    profile.accessLevel,
    profile.access_level,
    profile.system_role,
    profile.role,
    docObj.accessLevel,
    docObj.access_level,
    docObj.system_role,
    docObj.role
  ]
    .map(v => String(v || "").trim().toLowerCase())
    .filter(Boolean);

  const allowedRoles = [
    "super_admin",
    "superadmin",
    "system_admin",
    "system admin",
    "sysadmin",
    "admin",
    "church_coordinator",
    "church coordinator",
    "coordinator"
  ];

  if (candidateRoles.some(r => allowedRoles.includes(r))) {
    return true;
  }

  const rawRights = [
    ...(Array.isArray(profile.permissions) ? profile.permissions : []),
    ...(Array.isArray(profile.rights) ? profile.rights : []),
    ...(Array.isArray(docObj.permissions) ? docObj.permissions : []),
    ...(Array.isArray(docObj.rights) ? docObj.rights : [])
  ].map(x => String(x || "").trim().toLowerCase());

  return (
    rawRights.includes("manage_portal") ||
    rawRights.includes("manage_announcements") ||
    rawRights.includes("manage_church_info") ||
    rawRights.includes("all")
  );
}

export function isLeadershipRoleName(roleName = "") {
  const n = String(roleName || "").trim().toLowerCase();
  return n.startsWith("head of dept") || n.startsWith("lead of dept");
}

export async function fetchChurchProfile() {
  try {
    const snap = await getDoc(doc(db, "church_profile", "ifgf_palmy"));
    if (snap.exists()) {
      return { profile: { ...DEFAULT_CHURCH_PROFILE, ...snap.data() }, error: null };
    }
    return { profile: { ...DEFAULT_CHURCH_PROFILE }, error: null };
  } catch (err) {
    console.warn("[portal-feed-service] Failed to load church_profile:", err);
    return { profile: { ...DEFAULT_CHURCH_PROFILE }, error: err?.message || String(err) };
  }
}

export async function fetchAnnouncements() {
  try {
    const snap = await getDocs(collection(db, "announcements"));
    const items = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(a => a.is_active !== false)
      .sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
        const dateA = String(a.announcement_date || a.created_at_iso || "");
        const dateB = String(b.announcement_date || b.created_at_iso || "");
        return dateB.localeCompare(dateA);
      });
    return { items, error: null };
  } catch (err) {
    console.warn("[portal-feed-service] Failed to load announcements:", err);
    return { items: [], error: err?.message || String(err) };
  }
}

export async function saveAnnouncementRecord(announcementId = "", payload = {}, authorName = "") {
  const cleanTitle = String(payload.title || "").trim();
  const cleanBody = String(payload.body || "").trim();
  if (!cleanTitle || !cleanBody) {
    throw new Error("Title and body are required.");
  }
  const cleanDate = String(payload.announcement_date || "").trim() || new Date().toISOString().slice(0, 10);
  const data = {
    title: cleanTitle,
    body: cleanBody,
    category: String(payload.category || "General").trim() || "General",
    announcement_date: cleanDate,
    pinned: Boolean(payload.pinned),
    is_active: true,
    updated_at: serverTimestamp()
  };
  if (announcementId) {
    await updateDoc(doc(db, "announcements", announcementId), data);
    return announcementId;
  }
  const ref = await addDoc(collection(db, "announcements"), {
    ...data,
    author_name: String(authorName || "").trim() || "Portal Admin",
    created_at_iso: new Date().toISOString(),
    created_at: serverTimestamp()
  });
  return ref.id;
}

export async function deleteAnnouncementRecord(announcementId) {
  if (!announcementId) throw new Error("Announcement ID is missing.");
  await deleteDoc(doc(db, "announcements", announcementId));
}

export async function fetchHubSnapshotCounts() {
  const errors = [];
  const [discSnap, deptSnap, roleSnap] = await Promise.all([
    getDocs(collection(db, "disciples")).catch(err => {
      errors.push(`disciples: ${err?.message || err}`);
      return null;
    }),
    getDocs(collection(db, "departments")).catch(err => {
      errors.push(`departments: ${err?.message || err}`);
      return null;
    }),
    getDocs(collection(db, "roles_reference")).catch(err => {
      errors.push(`roles_reference: ${err?.message || err}`);
      return null;
    })
  ]);

  const activeDisciples = discSnap
    ? discSnap.docs.filter(d => (d.data().status || "Active") === "Active").length
    : 0;
  const totalDisciples = discSnap ? discSnap.size : 0;
  const departmentsCount = deptSnap
    ? deptSnap.docs.filter(d => d.data().active !== false && d.data().is_active !== false).length
    : 0;
  const rolesCount = roleSnap
    ? roleSnap.docs.filter(d => d.data().active !== false && d.data().is_active !== false).length
    : 0;

  return {
    snapshot: { activeDisciples, totalDisciples, departmentsCount, rolesCount },
    error: errors.length ? errors.join(" | ") : null
  };
}

export async function fetchPublicDailyReflections() {
  try {
    let items = await getDailyReflections();
    if (items.length === 0) {
      await seedNov20toDec31Reflections();
      items = await getDailyReflections();
    }
    return { items, error: null };
  } catch (err) {
    console.warn("[portal-feed-service] Failed to load daily reflections:", err);
    return { items: [], error: err?.message || String(err) };
  }
}

export async function fetchSelectableMinistryRoles() {
  try {
    const [depts, roles] = await Promise.all([
      getDepartments().catch(() => []),
      getRolesReference().catch(() => [])
    ]);
    const deptMap = new Map();
    depts.forEach((d, idx) => {
      deptMap.set(d.id, {
        name: d.name || d.id,
        sort_order: Number(d.sort_order) || idx + 1
      });
    });

    const items = roles
      .filter(r => r.is_active !== false && r.active !== false)
      .map((r, idx) => {
        const label = String(r.role_name || r.name || "").trim();
        const deptInfo = deptMap.get(r.department_id);
        return {
          ...r,
          _label: label,
          _deptName: deptInfo?.name || r.dept_name || "General Ministry",
          _deptOrder: deptInfo?.sort_order ?? 999,
          _roleOrder: Number(r.sort_order) || idx + 1
        };
      })
      .filter(r => Boolean(r._label) && !isLeadershipRoleName(r._label))
      .sort((a, b) => a._deptOrder - b._deptOrder || a._roleOrder - b._roleOrder || a._label.localeCompare(b._label));

    return { items, error: null };
  } catch (err) {
    console.warn("[portal-feed-service] Failed to load ministry roles:", err);
    return { items: [], error: err?.message || String(err) };
  }
}

export async function fetchPortalBundle() {
  const errors = [];
  const [churchRes, annRes, snapRes, months, weeks, refRes, djOfferings, allDjEnrollments] = await Promise.all([
    fetchChurchProfile(),
    fetchAnnouncements(),
    fetchHubSnapshotCounts(),
    getPublicMonthlyThemes().catch(err => {
      errors.push(`monthly_themes: ${err?.message || err}`);
      return [];
    }),
    getPublicWeeklyInsights().catch(err => {
      errors.push(`weekly_insights: ${err?.message || err}`);
      return [];
    }),
    fetchPublicDailyReflections(),
    getAllDjOfferings().catch(err => {
      errors.push(`dj_offerings: ${err?.message || err}`);
      return [];
    }),
    getAllDjEnrollments().catch(err => {
      errors.push(`dj_enrollments: ${err?.message || err}`);
      return [];
    })
  ]);

  if (churchRes.error) errors.push(`church_profile: ${churchRes.error}`);
  if (annRes.error) errors.push(`announcements: ${annRes.error}`);
  if (snapRes.error) errors.push(snapRes.error);
  if (refRes.error) errors.push(`daily_reflections: ${refRes.error}`);

  return {
    churchProfile: churchRes.profile,
    announcements: annRes.items,
    snapshot: snapRes.snapshot,
    months,
    weeks,
    reflections: refRes.items,
    djOfferings,
    allDjEnrollments,
    errors
  };
}
