/**
 * Nama Script: js/db-families.js
 * File Terkoneksi / Dipakai: js/firebase-config.js, js/portal/portal-member-ui.js, js/portal/portal-member-events.js
 * Tujuan Script: Menyediakan operasi baca/tulis hemat kuota untuk koleksi referensi status keluarga
 *                (family_statuses) dan relasi keluarga antar-member (families) menggunakan soft-delete.
 */

import {
  collection,
  doc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  query,
  where,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "./firebase-config.js";

const STATUSES_COL = "family_statuses";
const FAMILIES_COL = "families";

/**
 * Menormalkan ID dokumen dari string label atau ID yang diberikan.
 * @param {string} rawId
 * @returns {string}
 */
function normalizeDocId(rawId = "") {
  return String(rawId || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Menormalkan daftar anggota keluarga agar member_ids dan members selalu sinkron.
 * @param {Array<{disciple_id: string, status_id: string}>} rawMembers
 * @returns {{ memberIds: string[], members: Array<{disciple_id: string, status_id: string}> }}
 */
function normalizeFamilyMembers(rawMembers = []) {
  const seenIds = new Set();
  const members = [];
  const memberIds = [];

  for (const item of Array.isArray(rawMembers) ? rawMembers : []) {
    const discipleId = String(item?.disciple_id || "").trim();
    const statusId = normalizeDocId(item?.status_id || "");
    if (!discipleId || !statusId || seenIds.has(discipleId)) continue;
    if (members.length >= 30) break;

    seenIds.add(discipleId);
    memberIds.push(discipleId);
    members.push({ disciple_id: discipleId, status_id: statusId });
  }

  return { memberIds, members };
}

/**
 * Mengambil daftar status referensi keluarga (cached oleh persistentLocalCache).
 * @param {{ includeInactive?: boolean }} options
 * @returns {Promise<Array<Object>>}
 */
export async function getFamilyStatuses(options = {}) {
  const includeInactive = Boolean(options.includeInactive);
  const colRef = collection(db, STATUSES_COL);
  const q = includeInactive
    ? query(colRef, limit(100))
    : query(colRef, where("is_active", "==", true), limit(100));

  const snap = await getDocs(q);
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  return items.sort((a, b) => {
    const orderA = Number.isFinite(Number(a.sort_order)) ? Number(a.sort_order) : 999;
    const orderB = Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 999;
    if (orderA !== orderB) return orderA - orderB;
    return String(a.label || a.id).localeCompare(String(b.label || b.id), "en");
  });
}

/**
 * Menambah atau memperbarui status referensi keluarga (admin / super_admin).
 * @param {{ id?: string, label: string, sort_order?: number, is_active?: boolean }} payload
 * @returns {Promise<{ id: string, label: string, sort_order: number, is_active: boolean }>}
 */
export async function saveFamilyStatus(payload = {}) {
  const label = String(payload.label || "").trim();
  if (!label || label.length > 60) {
    throw new Error("Status label must be between 1 and 60 characters.");
  }

  const docId = normalizeDocId(payload.id || label);
  if (!docId) {
    throw new Error("Invalid status identifier.");
  }

  const sortOrder = Number.isFinite(Number(payload.sort_order))
    ? Math.trunc(Number(payload.sort_order))
    : 50;
  const isActive = payload.is_active !== undefined ? Boolean(payload.is_active) : true;

  const data = {
    label,
    sort_order: sortOrder,
    is_active: isActive,
    updated_at: serverTimestamp()
  };

  await setDoc(doc(db, STATUSES_COL, docId), data, { merge: true });
  return { id: docId, ...data };
}

/**
 * Menonaktifkan status referensi secara aman (soft-delete via is_active = false).
 * @param {string} statusId
 * @returns {Promise<void>}
 */
export async function deactivateFamilyStatus(statusId) {
  const cleanId = normalizeDocId(statusId);
  if (!cleanId) throw new Error("Missing family status ID.");

  await updateDoc(doc(db, STATUSES_COL, cleanId), {
    is_active: false,
    updated_at: serverTimestamp()
  });
}

/**
 * Mengambil keluarga yang memuat seorang disciple tertentu (query hemat reads via array-contains).
 * @param {string} discipleId
 * @returns {Promise<Array<Object>>}
 */
export async function getFamiliesByDiscipleId(discipleId) {
  const cleanId = String(discipleId || "").trim();
  if (!cleanId) return [];

  const q = query(
    collection(db, FAMILIES_COL),
    where("member_ids", "array-contains", cleanId),
    limit(10)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((fam) => fam.status !== "Inactive");
}

/**
 * Mengambil daftar keluarga aktif (untuk manajemen admin/koordinator).
 * @param {number} maxItems
 * @returns {Promise<Array<Object>>}
 */
export async function getAllActiveFamilies(maxItems = 100) {
  const q = query(
    collection(db, FAMILIES_COL),
    where("status", "==", "Active"),
    limit(Math.min(Math.max(Number(maxItems) || 50, 1), 200))
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(a.family_name || "").localeCompare(String(b.family_name || ""), "en"));
}

/**
 * Membuat atau memperbarui dokumen keluarga beserta anggota dan status relasinya.
 * @param {{ id?: string, family_name: string, members: Array<{disciple_id: string, status_id: string}>, status?: "Active" | "Inactive" }} payload
 * @returns {Promise<{ id: string }>}
 */
export async function saveFamilyGroup(payload = {}) {
  const familyName = String(payload.family_name || "").trim();
  if (!familyName || familyName.length > 120) {
    throw new Error("Family name must be between 1 and 120 characters.");
  }

  const { memberIds, members } = normalizeFamilyMembers(payload.members);
  const status = payload.status === "Inactive" ? "Inactive" : "Active";

  const data = {
    family_name: familyName,
    member_ids: memberIds,
    members,
    status,
    updated_at: serverTimestamp()
  };

  if (payload.id) {
    const cleanFamilyId = String(payload.id).trim();
    await updateDoc(doc(db, FAMILIES_COL, cleanFamilyId), data);
    return { id: cleanFamilyId };
  }

  const created = await addDoc(collection(db, FAMILIES_COL), {
    ...data,
    created_at: serverTimestamp()
  });
  return { id: created.id };
}

/**
 * Menetapkan status keluarga seorang member pada keluarga tertentu (tambah/update/hapus).
 * @param {{ familyId: string, discipleId: string, statusId?: string }} params
 * @returns {Promise<void>}
 */
export async function setMemberFamilyRole({ familyId, discipleId, statusId = "" }) {
  const cleanFamilyId = String(familyId || "").trim();
  const cleanDiscipleId = String(discipleId || "").trim();
  const cleanStatusId = normalizeDocId(statusId);

  if (!cleanFamilyId || !cleanDiscipleId) {
    throw new Error("Family ID and Disciple ID are required.");
  }

  const families = await getAllActiveFamilies(200);
  const current = families.find((f) => f.id === cleanFamilyId);
  if (!current) {
    throw new Error("Family group not found.");
  }

  const remaining = (Array.isArray(current.members) ? current.members : []).filter(
    (m) => String(m?.disciple_id || "").trim() !== cleanDiscipleId
  );

  if (cleanStatusId) {
    remaining.push({ disciple_id: cleanDiscipleId, status_id: cleanStatusId });
  }

  await saveFamilyGroup({
    id: cleanFamilyId,
    family_name: current.family_name,
    members: remaining,
    status: current.status || "Active"
  });
}

/**
 * Menonaktifkan kelompok keluarga secara aman (soft-delete via status = "Inactive").
 * @param {string} familyId
 * @returns {Promise<void>}
 */
export async function deactivateFamilyGroup(familyId) {
  const cleanFamilyId = String(familyId || "").trim();
  if (!cleanFamilyId) throw new Error("Missing family ID.");

  await updateDoc(doc(db, FAMILIES_COL, cleanFamilyId), {
    status: "Inactive",
    updated_at: serverTimestamp()
  });
}
