// Nama Script: js/services/dept-role-access.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; diimpor oleh js/services/dept-role-service.js.
// Tujuan Script: Memeriksa hak akses pengelolaan departemen dan peran layanan untuk system admin, church coordinator, serta pengguna yang di-assign khusus.

import { auth, db } from "../config/firebase-config.js";
import { cleanText } from "../utils/format-utils.js";

const MODULE_TAG = "[dept-role-access]";
const GLOBAL_ADMIN_ROLES = Object.freeze(["super_admin", "admin", "coordinator"]);
const ASSIGNED_MANAGER_ROLES = Object.freeze(["dept_role_manager", "dept_head", "leader"]);

export function toStringList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => cleanText(item)).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    return value.split(",").map((item) => cleanText(item)).filter(Boolean);
  }
  return [];
}

export function canManageDeptOrRole(authState = {}, targetDeptId = "", targetDeptName = "") {
  const user = authState?.user || null;
  if (!user) return false;

  const role = cleanText(authState?.role || "member").toLowerCase();
  if (GLOBAL_ADMIN_ROLES.includes(role)) return true;

  const profile = authState?.profile || {};
  const uid = cleanText(user.uid || "");
  const assignedIds = [
    ...toStringList(profile.assignedDepartmentIds),
    ...toStringList(profile.managedDepartments),
    ...toStringList(profile.departments)
  ];

  // Izinkan pengguna yang diberi flag eksplisit atau penugasan departemen khusus
  if (profile.canManageDepartmentsAndRoles === true && ASSIGNED_MANAGER_ROLES.includes(role)) {
    return true;
  }

  if (ASSIGNED_MANAGER_ROLES.includes(role)) {
    if (!targetDeptId && !targetDeptName) return assignedIds.length > 0;
    const matchKeys = [cleanText(targetDeptId), cleanText(targetDeptName).toLowerCase()].filter(Boolean);
    const assignedLower = assignedIds.map((entry) => entry.toLowerCase());
    return matchKeys.some((key) => assignedLower.includes(key.toLowerCase()));
  }

  return Array.isArray(profile.managedDepartmentLeads) && uid
    ? profile.managedDepartmentLeads.includes(uid)
    : false;
}

export function ensureDeptRoleSession(authState = {}) {
  if (!db) {
    console.error(`${MODULE_TAG} Firestore instance is not available.`);
    return { ok: false, error: "Database service is unavailable." };
  }
  const activeUid = auth?.currentUser?.uid || authState?.user?.uid || "";
  if (!activeUid) {
    console.warn(`${MODULE_TAG} Blocked operation because user is not signed in.`);
    return { ok: false, error: "Please sign in to access My Portal department and role management." };
  }
  return { ok: true, uid: activeUid };
}
