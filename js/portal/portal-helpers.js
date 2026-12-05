/*
Nama Script: js/portal/portal-helpers.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-public-ui.js, js/portal/portal-member-ui.js, js/portal/portal-staff-panels.js
Tujuan Script: Menyediakan helper aman HTML, format tanggal dd/mm/yyyy untuk tampilan, pengecekan hak akses, dan pemetaan data portal.
*/

import { db } from "../firebase-config.js";
import { collection, doc, getDoc, getDocs, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { DJ_LEVEL_ORDER, normalizeDjKey } from "../db-dj-class.js";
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

export const LEGACY_SINGER_NAMES = ["Singer 1", "Singer 2", "Singer 3"];

export function esc(str = "") {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Format dd/mm/yyyy khusus tampilan antarmuka tanpa mengubah data tersimpan.
export function formatDisplayDate(val = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(val || "").trim());
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (String(val || "").trim() || "-");
}

export function isUniversalSharedTask(role = {}) {
  if (role?.is_universal === true) return true;
  const n = String(role?.role_name || role?.name || role || "").toLowerCase();
  return n.includes("cuci piring") || n.includes("vacuum");
}

export function isLeadershipRoleName(roleName = "") {
  const n = String(roleName || "").trim().toLowerCase();
  return n.startsWith("head of dept") || n.startsWith("lead of dept");
}

export function normKey(val = "") {
  return String(val || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function normalizeEmailList(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(e => String(e || "").trim().toLowerCase()).filter(Boolean);
  return String(val || "").split(/[,;\n]+/).map(e => e.trim().toLowerCase()).filter(Boolean);
}

export function getRoleSlotsCount(role) {
  const raw = Number(role?.slots_count);
  if (Number.isFinite(raw) && raw >= 1) return Math.min(20, Math.floor(raw));
  if (/^singer$/i.test(String(role?.role_name || role?.name || "").trim())) return 3;
  return 1;
}

export function buildRoleSlots(role) {
  const count = getRoleSlotsCount(role);
  const baseName = String(role?.role_name || role?.name || "Role").trim();
  if (count <= 1) return [{ slotIndex: 1, slotsCount: 1, slotKey: role.id, displayLabel: baseName }];
  return Array.from({ length: count }, (_, idx) => ({
    slotIndex: idx + 1, slotsCount: count, slotKey: `${role.id}__${idx + 1}`, displayLabel: `${baseName} ${idx + 1}`
  }));
}

export function roleMatchesDept(role, dept) {
  const deptKeys = new Set([normKey(dept.id), normKey(dept.name)].filter(Boolean));
  const roleKeys = [normKey(role.department_id), normKey(role.dept_id), normKey(role.dept_name), normKey(role.department_name)].filter(Boolean);
  return roleKeys.some(k => deptKeys.has(k));
}

export function isSystemAdminUser(profile) {
  const level = String(profile?.accessLevel || "").toLowerCase();
  const sysRole = String(profile?.system_role || profile?.discipleDoc?.system_role || profile?.role || "").toLowerCase();
  return level === "super_admin" || sysRole === "super_admin";
}

export function canManageChurchPortal(profile) {
  const level = String(profile?.accessLevel || "").toLowerCase();
  const sysRole = String(profile?.system_role || profile?.discipleDoc?.system_role || profile?.role || "").toLowerCase();
  return level === "super_admin" || level === "coordinator" || sysRole === "super_admin" || sysRole === "coordinator" || profile?.isAdmin === true;
}

export function canManageAnnouncements(profile) {
  if (canManageChurchPortal(profile)) return true;
  const interests = profile?.discipleDoc?.ministry_interests;
  return Array.isArray(interests) && interests.some(i => String(i || "").trim().toLowerCase().includes("announcement"));
}

export function canManageDjClasses(profile) {
  if (canManageChurchPortal(profile)) return true;
  const interests = profile?.discipleDoc?.ministry_interests;
  return Array.isArray(interests) && interests.some(i => String(i || "").toLowerCase().includes("facilitator"));
}

export function getPrereqLabelForLevel(levelKey) {
  const idx = DJ_LEVEL_ORDER.indexOf(normalizeDjKey(levelKey));
  return idx <= 0 ? "None" : DJ_LEVEL_ORDER[idx - 1].toUpperCase();
}

export function getFacilitatorDisplayName(offering = {}, allDisciples = []) {
  const name = String(offering.facilitator_name || "").trim();
  if (name) return name;
  const facId = String(offering.facilitator_id || "").trim();
  const facEmail = String(offering.facilitator_email || "").trim().toLowerCase();
  const matched = allDisciples.find(d => (facId && d.id === facId) || (facEmail && String(d.email || "").trim().toLowerCase() === facEmail));
  return matched?.full_name || facEmail || "TBA";
}

export function resolveManagedDepartments(profile, discipleDoc, departments) {
  const activeDepts = departments.filter(d => d.active !== false && d.is_active !== false);
  if (isSystemAdminUser(profile) || canManageChurchPortal(profile)) return activeDepts;
  const email = String(discipleDoc?.email || profile?.email || "").trim().toLowerCase();
  const interests = Array.isArray(discipleDoc?.ministry_interests) ? discipleDoc.ministry_interests.map(i => String(i || "").trim().toLowerCase()) : [];
  return activeDepts.filter(dept => {
    const leads = normalizeEmailList(dept.lead_emails || dept.lead_email || dept.head_email);
    if (email && leads.includes(email)) return true;
    const deptNameLower = String(dept.name || "").trim().toLowerCase();
    return Boolean(deptNameLower) && interests.some(item => (item.startsWith("head of dept") || item.startsWith("lead of dept")) && item.includes(deptNameLower));
  });
}

export async function resolveDiscipleForCurrentUser(profile) {
  if (profile?.discipleDoc) return profile.discipleDoc;
  const email = String(profile?.email || "").trim().toLowerCase();
  const displayName = String(profile?.displayName || profile?.name || "").trim().toLowerCase();
  try {
    const all = (await getDocs(collection(db, "disciples"))).docs.map(d => ({ id: d.id, ...d.data() }));
    const found = (email && all.find(d => String(d.email || "").trim().toLowerCase() === email))
      || (displayName && all.find(d => String(d.full_name || "").trim().toLowerCase() === displayName));
    if (found) return found;
  } catch (err) { console.warn("resolveDiscipleForCurrentUser lookup skipped:", err); }
  if (isSystemAdminUser(profile) || canManageChurchPortal(profile)) {
    return { id: profile?.uid || "system_admin", member_id: "SUPER_ADMIN", full_name: profile?.displayName || profile?.name || "System Admin", email: profile?.email || "", system_role: "super_admin", dj_traffic_light: "green", ministry_interests: [], _isAdminFallback: true };
  }
  return null;
}

export async function fetchSelectableMinistryRoles() {
  try {
    const [depts, roles] = await Promise.all([getDepartments().catch(() => []), getRolesReference().catch(() => [])]);
    const deptMap = new Map(depts.map((d, idx) => [d.id, { name: d.name || d.id, sort_order: Number(d.sort_order) || idx + 1 }]));
    return roles.filter(r => r.is_active !== false && r.active !== false).map((r, idx) => {
      const label = String(r.role_name || r.name || "").trim();
      const deptInfo = deptMap.get(r.department_id);
      return { ...r, _label: label, _deptName: deptInfo?.name || r.dept_name || "General Ministry", _deptOrder: deptInfo?.sort_order ?? 999, _roleOrder: Number(r.sort_order) || idx + 1, _isUniversal: isUniversalSharedTask(r) };
    }).filter(r => Boolean(r._label) && !isLeadershipRoleName(r._label)).sort((a, b) => (a._isUniversal !== b._isUniversal ? (a._isUniversal ? 1 : -1) : (a._deptOrder - b._deptOrder) || (a._roleOrder - b._roleOrder) || a._label.localeCompare(b._label)));
  } catch (err) { console.warn("fetchSelectableMinistryRoles error:", err); return []; }
}

export async function fetchChurchProfile() {
  try {
    const snap = await getDoc(doc(db, "church_profile", "ifgf_palmy"));
    if (snap.exists()) return { ...DEFAULT_CHURCH_PROFILE, ...snap.data() };
  } catch (err) { console.warn("Using default church profile fallback:", err); }
  return { ...DEFAULT_CHURCH_PROFILE };
}

export async function fetchAnnouncements() {
  try {
    const snap = await getDocs(collection(db, "announcements"));
    return snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(a => a.is_active !== false).sort((a, b) => ((b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)) || String(b.announcement_date || b.created_at_iso || "").localeCompare(String(a.announcement_date || a.created_at_iso || "")));
  } catch (err) { console.warn("fetchAnnouncements fallback:", err); return []; }
}

export async function fetchHubSnapshotCounts() {
  try {
    const [deptSnap, roleSnap, statSnap, discSnap] = await Promise.all([
      getDocs(collection(db, "departments")).catch(() => null),
      getDocs(collection(db, "roles_reference")).catch(() => null),
      getDoc(doc(db, "public_stats", "hub_snapshot")).catch(() => null),
      getDocs(collection(db, "disciples")).catch(() => null)
    ]);
    const liveActive = discSnap ? discSnap.docs.filter(d => (d.data().status || "Active") === "Active").length : null;
    const statData = statSnap && statSnap.exists() ? statSnap.data() : {};
    const snapshotActive = Number(statData.activeDisciples ?? statData.active_disciples ?? 0) || 0;
    if (liveActive !== null && liveActive !== snapshotActive) {
      setDoc(doc(db, "public_stats", "hub_snapshot"), { activeDisciples: liveActive }, { merge: true }).catch(() => null);
    }
    return {
      activeDisciples: liveActive !== null ? liveActive : snapshotActive,
      totalDisciples: discSnap ? discSnap.size : Number(statData.totalDisciples || snapshotActive) || 0,
      departmentsCount: deptSnap ? deptSnap.docs.filter(d => d.data().active !== false && d.data().is_active !== false).length : 0,
      rolesCount: roleSnap ? roleSnap.docs.filter(d => d.data().active !== false && d.data().is_active !== false).length : 0
    };
  } catch (err) { console.warn("fetchHubSnapshotCounts fallback:", err); return { activeDisciples: 0, totalDisciples: 0, departmentsCount: 0, rolesCount: 0 }; }
}
