// Nama Script: js/services/dept-role-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/services/dept-role-access.js, dan js/utils/format-utils.js; dipakai oleh My Portal dan js/main.js.
// Tujuan Script: Mengelola kueri, pembuatan, pembaruan, dan pengarsipan data departemen (departments) dan peran layanan (roles_reference) untuk My Portal dengan format dd/mm/yyyy dan NZD.

import {
  addDoc,
  collection,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../config/firebase-config.js";
import { canManageDeptOrRole, ensureDeptRoleSession, toStringList } from "./dept-role-access.js";
import { cleanText, formatCurrencyNZD, formatDateAuckland, getAucklandIsoDate } from "../utils/format-utils.js";

const MODULE_TAG = "[dept-role-service]";
const DEPTS_COLLECTION = "departments";
const ROLES_COLLECTION = "roles_reference";

export { canManageDeptOrRole };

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

  return {
    id: docId,
    name: cleanText(raw.name || raw.roleName || raw.title || docId),
    departmentId: cleanText(raw.departmentId || raw.deptId || ""),
    departmentName: cleanText(raw.departmentName || raw.department || "General"),
    description: cleanText(raw.description || ""),
    slotsRequired: Math.max(1, slotsRequired),
    minDjLevel: cleanText(raw.minDjLevel || raw.requiredDjStage || "COME").toUpperCase(),
    stipendAmount,
    stipendDisplay: formatCurrencyNZD(stipendAmount),
    active: raw.active !== false && raw.is_active !== false
  };
}

export async function fetchDepartmentsAndRoles(authState = {}) {
  const session = ensureDeptRoleSession(authState);
  if (!session.ok) return { ok: false, departments: [], roles: [], error: session.error };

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
  const session = ensureDeptRoleSession(authState);
  if (!session.ok) return { ok: false, error: session.error };

  const deptName = cleanText(payload.name || "");
  if (!deptName) return { ok: false, error: "Department name is required." };
  if (!canManageDeptOrRole(authState, "", deptName)) {
    console.warn(`${MODULE_TAG} Unauthorized create department "${deptName}" by ${session.uid}.`);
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
  const session = ensureDeptRoleSession(authState);
  if (!session.ok) return { ok: false, error: session.error };

  const roleName = cleanText(payload.name || payload.roleName || "");
  const deptName = cleanText(payload.departmentName || payload.department || "General");
  const deptId = cleanText(payload.departmentId || "");
  if (!roleName) return { ok: false, error: "Service role name is required." };
  if (!canManageDeptOrRole(authState, deptId, deptName)) {
    console.warn(`${MODULE_TAG} Unauthorized create role "${roleName}" in "${deptName}" by ${session.uid}.`);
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
  const session = ensureDeptRoleSession(authState);
  if (!session.ok) return { ok: false, error: session.error };

  const targetCol = collectionName === ROLES_COLLECTION ? ROLES_COLLECTION : DEPTS_COLLECTION;
  const cleanId = cleanText(docId);
  if (!cleanId) return { ok: false, error: "Invalid record ID." };
  if (!canManageDeptOrRole(authState, scope.departmentId || "", scope.departmentName || "")) {
    console.warn(`${MODULE_TAG} Unauthorized toggle on ${targetCol}/${cleanId} by ${session.uid}.`);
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
