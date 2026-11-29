// Nama Script: js/services/disciples-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; dipanggil oleh js/main.js atau modul layanan/UI.
// Tujuan Script: Menangani kueri dan pembaruan data koleksi disciples di Firestore secara aman tanpa manipulasi DOM, dengan format tanggal dd/mm/yyyy dan mata uang NZD.

import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "../config/firebase-config.js";
import {
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate,
  sanitizeText
} from "../utils/format-utils.js";

const MODULE_TAG = "[disciples-service]";
const COLLECTION_NAME = "disciples";

function ensureAuthenticated() {
  if (!db) {
    console.error(`${MODULE_TAG} Firestore database instance is not available.`);
    return { ok: false, message: "Database service is unavailable." };
  }
  if (!auth || !auth.currentUser) {
    console.warn(`${MODULE_TAG} Blocked Firestore access because user is not signed in.`);
    return { ok: false, message: "Please sign in first to access disciples records." };
  }
  return { ok: true };
}

function normalizeDiscipleRecord(docId, raw = {}) {
  const isoDate =
    typeof raw.joinedDate === "string" && raw.joinedDate.trim()
      ? raw.joinedDate.trim()
      : getAucklandIsoDate(raw.createdAt || new Date());
  const numericPledge = typeof raw.pledgeAmount === "number" ? raw.pledgeAmount : 0;

  return {
    id: docId,
    uid: sanitizeText(raw.uid || ""),
    fullName: sanitizeText(raw.fullName || raw.name || "Unnamed Member"),
    email: sanitizeText(raw.email || "").toLowerCase(),
    phone: sanitizeText(raw.phone || ""),
    role: sanitizeText(raw.role || "member").toLowerCase(),
    departments: Array.isArray(raw.departments) ? raw.departments : [],
    interests: sanitizeText(raw.interests || ""),
    joinedIsoDate: isoDate,
    joinedDateDisplay: formatDateAuckland(isoDate),
    pledgeAmount: numericPledge,
    pledgeDisplay: formatCurrencyNZD(numericPledge),
    active: raw.active !== false
  };
}

export async function fetchDisciplesList() {
  const guard = ensureAuthenticated();
  if (!guard.ok) {
    return { ok: false, items: [], error: guard.message };
  }

  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy("fullName", "asc"));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((snap) => normalizeDiscipleRecord(snap.id, snap.data()));
    return { ok: true, items, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to fetch disciples list:`, error);
    return { ok: false, items: [], error: error.message || "Failed to load disciples." };
  }
}

export async function resolveDiscipleForCurrentUser() {
  const guard = ensureAuthenticated();
  if (!guard.ok) {
    return { ok: false, record: null, error: guard.message };
  }

  const currentUser = auth.currentUser;
  try {
    const directRef = doc(db, COLLECTION_NAME, currentUser.uid);
    const directSnap = await getDoc(directRef);
    if (directSnap.exists()) {
      return { ok: true, record: normalizeDiscipleRecord(directSnap.id, directSnap.data()), error: null };
    }

    const allResult = await fetchDisciplesList();
    if (!allResult.ok) {
      return { ok: false, record: null, error: allResult.error };
    }

    const emailMatch = (currentUser.email || "").toLowerCase();
    const matched = allResult.items.find(
      (item) => item.uid === currentUser.uid || (emailMatch && item.email === emailMatch)
    );
    return { ok: true, record: matched || null, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to resolve disciple for user "${currentUser.uid}":`, error);
    return { ok: false, record: null, error: error.message || "Failed to resolve member record." };
  }
}

export async function saveDiscipleContactAndInterests(docId, payload = {}) {
  const guard = ensureAuthenticated();
  if (!guard.ok) {
    return { ok: false, error: guard.message };
  }
  if (!sanitizeText(docId)) {
    console.warn(`${MODULE_TAG} Missing document ID for disciple update.`);
    return { ok: false, error: "Invalid member record ID." };
  }

  try {
    const targetRef = doc(db, COLLECTION_NAME, docId);
    const updatePayload = {
      phone: sanitizeText(payload.phone || ""),
      interests: sanitizeText(payload.interests || ""),
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser.uid
    };
    await setDoc(targetRef, updatePayload, { merge: true });
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to update disciple "${docId}":`, error);
    return { ok: false, error: error.message || "Failed to save contact details." };
  }
}

// Menerapkan soft-delete (menonaktifkan field active) sesuai aturan Firestore disciples.
export async function archiveDiscipleRecord(docId) {
  const guard = ensureAuthenticated();
  if (!guard.ok) {
    return { ok: false, error: guard.message };
  }
  if (!sanitizeText(docId)) {
    console.warn(`${MODULE_TAG} Missing document ID for soft-archive.`);
    return { ok: false, error: "Invalid member record ID." };
  }

  try {
    const targetRef = doc(db, COLLECTION_NAME, docId);
    await updateDoc(targetRef, {
      active: false,
      archivedAt: serverTimestamp(),
      archivedBy: auth.currentUser.uid
    });
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to archive disciple "${docId}":`, error);
    return { ok: false, error: error.message || "Failed to archive record." };
  }
}
