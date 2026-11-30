// Nama Script: js/services/my-portal-access.js
// File Terkoneksi / Dipakai: Mengimpor dari js/services/dept-role-access.js dan js/utils/format-utils.js; dipakai oleh sub-tab My Portal dan js/main.js.
// Tujuan Script: Menentukan hak lihat dan hak kelola per sub-tab di dalam My Portal (departments-roles, curriculum, dan media-services) berdasarkan role serta penugasan pengguna.

import { ensureDeptRoleSession, toStringList } from "./dept-role-access.js";
import { cleanText } from "../utils/format-utils.js";

const FULL_ADMIN_ROLES = new Set(["super_admin", "admin", "system_admin", "church_coordinator", "coordinator"]);
const MEDIA_EDITOR_ROLES = new Set([
  "media_editor",
  "media_admin",
  "content_editor",
  "content_manager",
  "editor",
  "media_lead",
  "communications_lead"
]);
const CURRICULUM_EDITOR_ROLES = new Set([
  "curriculum_lead",
  "curriculum_editor",
  "curriculum_admin",
  "dj_coordinator",
  "pastoral_lead"
]);

function getNormalizedRole(authState = {}) {
  return cleanText(authState.role || authState.userRole || authState.accessRole || "").toLowerCase();
}

function hasAssignedScope(authState = {}, subtabKey = "") {
  const uid = cleanText(authState.uid || authState.user?.uid || "");
  if (!uid) return false;

  const profile = authState.profile || authState.userProfile || {};
  const assignedSubtabs = toStringList([
    ...(authState.assignedSubtabs || []),
    ...(profile.assignedSubtabs || []),
    ...(profile.portalSubtabs || [])
  ]).map((s) => s.toLowerCase());

  if (assignedSubtabs.includes(subtabKey.toLowerCase())) return true;

  const assignedDepts = toStringList([
    ...(authState.assignedDepartmentIds || []),
    ...(authState.assignedDepartments || []),
    ...(profile.assignedDepartmentIds || []),
    ...(profile.assignedDepartments || [])
  ]).map((d) => d.toLowerCase());

  if (subtabKey === "media-services") {
    return assignedDepts.some((d) => d.includes("media") || d.includes("production") || d.includes("comms"));
  }
  if (subtabKey === "curriculum") {
    return assignedDepts.some((d) => d.includes("curriculum") || d.includes("dj") || d.includes("discipleship"));
  }
  return false;
}

export function canViewMyPortalSubtab(authState = {}, subtabKey = "overview") {
  const session = ensureDeptRoleSession(authState);
  if (!session.ok) return false;
  if (subtabKey === "overview" || subtabKey === "departments-roles") return true;

  const role = getNormalizedRole(authState);
  if (FULL_ADMIN_ROLES.has(role)) return true;

  if (subtabKey === "media-services") {
    return MEDIA_EDITOR_ROLES.has(role) || hasAssignedScope(authState, "media-services");
  }
  if (subtabKey === "curriculum") {
    return CURRICULUM_EDITOR_ROLES.has(role) || hasAssignedScope(authState, "curriculum");
  }
  return false;
}

export function canManageMyPortalSubtab(authState = {}, subtabKey = "") {
  const session = ensureDeptRoleSession(authState);
  if (!session.ok) return false;

  const role = getNormalizedRole(authState);
  if (FULL_ADMIN_ROLES.has(role)) return true;

  if (subtabKey === "media-services") {
    return MEDIA_EDITOR_ROLES.has(role) || hasAssignedScope(authState, "media-services");
  }
  if (subtabKey === "curriculum") {
    return CURRICULUM_EDITOR_ROLES.has(role) || hasAssignedScope(authState, "curriculum");
  }
  return false;
}
