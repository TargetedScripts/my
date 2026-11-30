// Nama Script: js/services/dept-role-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; dipakai oleh modul My Portal dan js/main.js.
// Tujuan Script: Mengelola kueri, pembuatan, pembaruan, dan pengarsipan data departemen (departments) dan peran layanan (roles_reference) untuk My Portal dengan izin berbasis peran dan penugasan khusus, format tanggal dd/mm/yyyy, dan mata uang NZD.

import {
  addDoc,
  collection,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "../config/firebase-config.js";
import {
  cleanText,
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate
} from "../utils/format-utils.js";

const MODULE_TAG = "[dept-role-service]";
const DEPTS_COLLECTION = "departments";
const ROLES_COLLECTION = "roles_reference";
const GLOBAL_ADMIN_ROLES = Object.freeze(["super_admin", "admin", "coordinator"]);
const ASSIGNED_MANAGER_ROLES = Object.freeze(["dept_role_manager", "dept_head", "leader"]);

function toStringList(value) {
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

  // Pengguna dengan flag eksplisit atau peran manajer departemen/role yang di-assign khusus
  if (profile.canManageDepartmentsAndRoles === true && ASSIGNED_MANAGER_ROLES.includes(role)) {
    return true;
  }

  if (ASSIGNED_MANAGER_ROLES.includes(role)) {
    if (!targetDeptId && !targetDeptName) return assignedIds.length > 0;
    const matchKeys = [cleanText(targetDeptId), cleanText(targetDeptName).toLowerCase()].filter(Boolean);
    const assignedLower = assignedIds.map((entry) => entry.toLowerCase());
    return matchKeys.some((key) => assignedLower.includes(key.toLowerCase()));
  }

  // Izinkan juga lead/manager yang tercantum langsung pada profil bila uid cocok
  if (Array.isArray(profile.managedDepartmentLeads) && uid) {
    return profile.managedDepartmentLeads.includes(uid);
  }

  return false;
}

function normalizeDepartment(docId, raw = {}, currentUid = "") {
  const budgetAmount = typeof raw.budget === "number" && Number.isFinite(raw.budget) ? raw.budget : 0;
  const leadUid = cleanText(raw.leadUid || raw.headUid || "");
  const assignedManagerUids = toStringList(raw.assignedManagerUids || raw.managerUids);
  const createdIso = getAucklandIsoDate(raw.createdAt || new Date());

  return {
    id: docId,
    name: cleanText(raw.name || raw.title || docId),
    description: cleanText(raw.description || ""),
    leadUid,
    leadName: cleanText(raw.leadName || raw.headName || ""),
    assignedManagerUids,
    isAssignedToUser: Boolean(currentUid && (leadUid === currentUid || assignedManagerUids.includes(currentUid))),
    budgetAmount,
    budgetDisplay: formatCurrencyNZD(budgetAmount),
    active: raw.active !== false && raw.is_active !== false,
    createdIso,
    createdDisplay: formatDateAuckland(createdIso)
  };
}

function normalizeServiceRole(docId, raw = {}) {
  const stipendAmount = typeof raw.stipend === "number" && Number.isFinite(raw.stipend) ? raw.stipend : 0;
  const slotsRequired = Number.isFinite(Number(raw.slotsRequired)) ? Number(raw.slotsRequired) : 1;
  const minDjLevel = cleanText(raw.minDjLevel || raw.requiredDjStage || "COME").toUpperCase();

  return {
    id: docId,
    name: cleanText(raw.name || raw.roleName || raw.title || docId),
    departmentId: cleanText(raw.departmentId || raw.deptId || ""),
    departmentName: cleanText(raw.departmentName || raw.department || "General"),
    description: cleanText(raw.description || ""),
    slotsRequired: Math.max(1, slotsRequired),
    minDjLevel,
    stipendAmount,
    stipendDisplay: formatCurrencyNZD(stipendAmount),
    active: raw.active !== false && raw.is_active !== false
  };
}

function ensureSession(authState = {}) {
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

export async function fetchDepartmentsAndRoles(authState = {}) {
  const session = ensureSession(authState);
  if (!session.ok) {
    return { ok: false, departments: [], roles: [], error: session.error };
  }

  try {
    const [deptSnap, roleSnap] = await Promise.all([
      getDocs(collection(db, DEPTS_COLLECTION)),
      getDocs(collection(db, ROLES_COLLECTION))
    ]);

    const departments = deptSnap.docs
      .map((d) => normalizeDepartment(d.id, d.data(), session.uid))
      .sort((a, b) => a.name.localeCompare(b.name));

    const roles = roleSnap.docs
      .map((d) => normalizeServiceRole(d.id, d.data()))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { ok: true, departments, roles, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to load departments and roles:`, error);
    return { ok: false, departments: [], roles: [], error: error.message || "Failed to load departments and roles." };
  }
}

export async function createDepartmentRecord(authState, payload = {}) {
  const session = ensureSession(authState);
  if (!session.ok) return { ok: false, error: session.error };

  const deptName = cleanText(payload.name || "");
  if (!deptName) return { ok: false, error: "Department name is required." };

  if (!canManageDeptOrRole(authState, "", deptName)) {
    console.warn(`${MODULE_TAG} Unauthorized attempt to create department "${deptName}" by ${session.uid}.`);
    return { ok: false, error: "You do not have permission to create departments." };
  }

  const budgetNum = Number(payload.budgetAmount ?? payload.budget ?? 0);
  const safeBudget = Number.isFinite(budgetNum) && budgetNum >= 0 ? budgetNum : 0;
  const assignedManagerUids = toStringList(payload.assignedManagerUids);

  try {
    const docRef = await addDoc(collection(db, DEPTS_COLLECTION), {
      name: deptName,
      description: cleanText(payload.description || ""),
      leadUid: cleanText(payload.leadUid || session.uid),
      leadName: cleanText(payload.leadName || authState?.user?.displayName || authState?.user?.email || ""),
      assignedManagerUids: assignedManagerUids.length ? assignedManagerUids : [session.uid],
      budget: safeBudget,
      active: true,
      createdAt: serverTimestamp(),
      createdBy: session.uid
    });
    return { ok: true, id: docRef.id, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to create department:`, error);
    return { ok: false, error: error.message || "Failed to create department." };
  }
}

export async function createServiceRoleRecord(authState, payload = {}) {
  const session = ensureSession(authState);
  if (!session.ok) return { ok: false, error: session.error };

  const roleName = cleanText(payload.name || payload.roleName || "");
  const deptName = cleanText(payload.departmentName || payload.department || "General");
  const deptId = cleanText(payload.departmentId || "");
  if (!roleName) return { ok: false, error: "Service role name is required." };

  if (!canManageDeptOrRole(authState, deptId, deptName)) {
    console.warn(`${MODULE_TAG} Unauthorized attempt to create role "${roleName}" in "${deptName}" by ${session.uid}.`);
    return { ok: false, error: "You are not assigned to manage service roles for this department." };
  }

  const stipendNum = Number(payload.stipendAmount ?? payload.stipend ?? 0);
  const safeStipend = Number.isFinite(stipendNum) && stipendNum >= 0 ? stipendNum : 0;
  const slotsNum = Number(payload.slotsRequired ?? 1);

  try {
    const docRef = await addDoc(collection(db, ROLES_COLLECTION), {
      name: roleName,
      departmentId: deptId,
      departmentName: deptName,
      description: cleanText(payload.description || ""),
      slotsRequired: Number.isFinite(slotsNum) && slotsNum > 0 ? Math.floor(slotsNum) : 1,
      minDjLevel: cleanText(payload.minDjLevel || "COME").toUpperCase(),
      stipend: safeStipend,
      active: true,
      createdAt: serverTimestamp(),
      createdBy: session.uid
    });
    return { ok: true, id: docRef.id, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to create service role:`, error);
    return { ok: false, error: error.message || "Failed to create service role." };
  }
}

export async function toggleRecordActiveStatus(authState, collectionName, docId, nextActive, scope = {}) {
  const session = ensureSession(authState);
  if (!session.ok) return { ok: false, error: session.error };

  const targetCol = collectionName === ROLES_COLLECTION ? ROLES_COLLECTION : DEPTS_COLLECTION;
  const cleanId = cleanText(docId);
  if (!cleanId) return { ok: false, error: "Invalid record ID." };

  if (!canManageDeptOrRole(authState, scope.departmentId || "", scope.departmentName || "")) {
    console.warn(`${MODULE_TAG} Unauthorized status toggle on ${targetCol}/${cleanId} by ${session.uid}.`);
    return { ok: false, error: "You do not have permission to update this record." };
  }

  try {
    await updateDoc(doc(db, targetCol, cleanId), {
      active: Boolean(nextActive),
      updatedAt: serverTimestamp(),
      updatedBy: session.uid
    });
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to update status for ${targetCol}/${cleanId}:`, error);
    return { ok: false, error: error.message || "Failed to update record status." };
  }
}
