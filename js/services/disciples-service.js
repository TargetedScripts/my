// Nama Script: js/services/disciples-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; dipanggil oleh js/main.js.
// Tujuan Script: Menangani kueri dan pembaruan data koleksi disciples di Firestore secara aman tanpa manipulasi DOM, mendukung skema field name maupun fullName.

import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "../config/firebase-config.js";
import {
  cleanText,
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate
} from "../utils/format-utils.js";

const MODULE_TAG = "[disciples-service]";
const COLLECTION_NAME = "disciples";

function ensureAuthenticated() {
  if (!db) {
    console.error(`${MODULE_TAG} Firestore instance is not available.`);
    return { ok: false, message: "Database service is unavailable." };
  }
  if (!auth || !auth.currentUser) {
    console.warn(`${MODULE_TAG} Blocked Firestore access because user is not signed in.`);
    return { ok: false, message: "Please sign in first to access disciples records." };
  }
  return { ok: true };
}

function normalizeDepartments(raw = {}) {
  const sourceList = Array.isArray(raw.departments)
    ? raw.departments
    : raw.department
      ? [raw.department]
      : [];
  return sourceList.map((entry) => cleanText(entry)).filter(Boolean);
}

function normalizeDiscipleRecord(docId, raw = {}) {
  const isoDate =
    typeof raw.joinedDate === "string" && raw.joinedDate.trim()
      ? raw.joinedDate.trim()
      : getAucklandIsoDate(raw.createdAt || new Date());
  const numericPledge =
    typeof raw.pledgeAmount === "number" && Number.isFinite(raw.pledgeAmount) ? raw.pledgeAmount : 0;
  const resolvedName = raw.fullName || raw.name || raw.displayName || "Unnamed Member";

  return {
    id: docId,
    uid: cleanText(raw.uid || ""),
    fullName: cleanText(resolvedName),
    email: cleanText(raw.email || "").toLowerCase(),
    phone: cleanText(raw.phone || raw.phoneNumber || raw.mobile || ""),
    role: cleanText(raw.role || "member").toLowerCase(),
    departments: normalizeDepartments(raw),
    interests: cleanText(raw.interests || raw.ministryInterests || ""),
    joinedIsoDate: isoDate,
    joinedDateDisplay: formatDateAuckland(isoDate),
    pledgeAmount: numericPledge,
    pledgeDisplay: formatCurrencyNZD(numericPledge),
    active: raw.active !== false
  };
}

export async function fetchDisciplesList() {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, items: [], error: guard.message };

  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    const items = snapshot.docs
      .map((snap) => normalizeDiscipleRecord(snap.id, snap.data()))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
    return { ok: true, items, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to fetch disciples list:`, error);
    return { ok: false, items: [], error: error.message || "Failed to load disciples." };
  }
}

export async function resolveDiscipleForCurrentUser() {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, record: null, error: guard.message };

  const currentUser = auth.currentUser;
  try {
    const directSnap = await getDoc(doc(db, COLLECTION_NAME, currentUser.uid));
    if (directSnap.exists()) {
      return { ok: true, record: normalizeDiscipleRecord(directSnap.id, directSnap.data()), error: null };
    }

    const allResult = await fetchDisciplesList();
    if (!allResult.ok) return { ok: false, record: null, error: allResult.error };

    const emailMatch = (currentUser.email || "").trim().toLowerCase();
    const matched = allResult.items.find(
      (item) => item.uid === currentUser.uid || (emailMatch && item.email === emailMatch)
    );
    return { ok: true, record: matched || null, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to resolve disciple:`, error);
    return { ok: false, record: null, error: error.message || "Failed to resolve member record." };
  }
}

export async function saveDiscipleContactAndInterests(docId, payload = {}) {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, error: guard.message };
  const cleanId = cleanText(docId);
  if (!cleanId) return { ok: false, error: "Invalid member record ID." };

  try {
    await setDoc(
      doc(db, COLLECTION_NAME, cleanId),
      {
        phone: cleanText(payload.phone || ""),
        interests: cleanText(payload.interests || ""),
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser.uid
      },
      { merge: true }
    );
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to update disciple "${cleanId}":`, error);
    return { ok: false, error: error.message || "Failed to save contact details." };
  }
}

export async function archiveDiscipleRecord(docId) {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, error: guard.message };
  const cleanId = cleanText(docId);
  if (!cleanId) return { ok: false, error: "Invalid member record ID." };

  try {
    await updateDoc(doc(db, COLLECTION_NAME, cleanId), {
      active: false,
      archivedAt: serverTimestamp(),
      archivedBy: auth.currentUser.uid
    });
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to archive disciple "${cleanId}":`, error);
    return { ok: false, error: error.message || "Failed to archive record." };
  }
}
