// Nama Script: js/services/roster-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; dipanggil oleh js/main.js atau modul layanan/UI roster.
// Tujuan Script: Menangani kueri dan pembaruan jadwal pelayanan, ketidaktersediaan volunteer, dan departemen/peran di Firestore tanpa manipulasi DOM, dengan tanggal dd/mm/yyyy dan mata uang NZD.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "../config/firebase-config.js";
import {
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate,
  parseDisplayDateToIso,
  sanitizeText
} from "../utils/format-utils.js";

const MODULE_TAG = "[roster-service]";

function ensureAuthenticated() {
  if (!db) {
    console.error(`${MODULE_TAG} Firestore instance is not available.`);
    return { ok: false, error: "Database service is unavailable." };
  }
  if (!auth || !auth.currentUser) {
    console.warn(`${MODULE_TAG} Blocked Firestore access because user is not signed in.`);
    return { ok: false, error: "Please sign in first to access roster data." };
  }
  return { ok: true };
}

function normalizeAssignment(docId, raw = {}) {
  const isoDate = sanitizeText(raw.serviceDate || raw.date || getAucklandIsoDate(raw.createdAt || new Date()));
  const allowanceNum = typeof raw.allowance === "number" ? raw.allowance : 0;
  return {
    id: docId,
    serviceDateIso: isoDate,
    serviceDateDisplay: formatDateAuckland(isoDate),
    serviceName: sanitizeText(raw.serviceName || raw.service || "Sunday Service"),
    department: sanitizeText(raw.department || raw.deptName || "General"),
    roleName: sanitizeText(raw.roleName || raw.role || "Volunteer"),
    memberUid: sanitizeText(raw.memberUid || raw.uid || ""),
    memberName: sanitizeText(raw.memberName || raw.volunteerName || "Unassigned"),
    status: sanitizeText(raw.status || "Scheduled"),
    allowance: allowanceNum,
    allowanceDisplay: formatCurrencyNZD(allowanceNum)
  };
}

function normalizeUnavailability(docId, raw = {}) {
  const isoDate = sanitizeText(raw.date || raw.unavailableDate || getAucklandIsoDate());
  return {
    id: docId,
    uid: sanitizeText(raw.uid || raw.memberUid || ""),
    dateIso: isoDate,
    dateDisplay: formatDateAuckland(isoDate),
    reason: sanitizeText(raw.reason || "Unavailable")
  };
}

async function safeReadCollection(colName) {
  try {
    const snap = await getDocs(collection(db, colName));
    return { ok: true, docs: snap.docs, error: null };
  } catch (error) {
    console.warn(`${MODULE_TAG} Failed reading collection "${colName}":`, error);
    return { ok: false, docs: [], error: error.message || `Failed to read ${colName}` };
  }
}

export async function fetchRosterBundle() {
  const guard = ensureAuthenticated();
  if (!guard.ok) {
    return { ok: false, assignments: [], unavailability: [], departments: [], error: guard.error };
  }

  const [assignPrimary, assignAlt, unavailRes, deptRes] = await Promise.all([
    safeReadCollection("roster_assignments"),
    safeReadCollection("assignments"),
    safeReadCollection("volunteer_unavailability"),
    safeReadCollection("departments")
  ]);

  const rawAssignments = [
    ...assignPrimary.docs.map((d) => normalizeAssignment(d.id, d.data())),
    ...assignAlt.docs.map((d) => normalizeAssignment(d.id, d.data()))
  ].sort((a, b) => a.serviceDateIso.localeCompare(b.serviceDateIso));

  const unavailability = unavailRes.docs
    .map((d) => normalizeUnavailability(d.id, d.data()))
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso));

  const departments = deptRes.docs.map((d) => {
    const data = d.data() || {};
    const budgetNum = typeof data.budget === "number" ? data.budget : 0;
    return {
      id: d.id,
      name: sanitizeText(data.name || data.title || d.id),
      leadUid: sanitizeText(data.leadUid || data.headUid || ""),
      budget: budgetNum,
      budgetDisplay: formatCurrencyNZD(budgetNum)
    };
  });

  return {
    ok: assignPrimary.ok || assignAlt.ok || unavailRes.ok || deptRes.ok,
    assignments: rawAssignments,
    unavailability,
    departments,
    error: assignPrimary.ok || assignAlt.ok ? null : assignPrimary.error || assignAlt.error
  };
}

export async function addUnavailableDate(dateInput, reason = "Unavailable") {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, error: guard.error };

  const normalizedIso = parseDisplayDateToIso(dateInput) || sanitizeText(dateInput);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedIso)) {
    console.warn(`${MODULE_TAG} Invalid date supplied for unavailability:`, dateInput);
    return { ok: false, error: "Please enter a valid date (dd/mm/yyyy)." };
  }

  try {
    await addDoc(collection(db, "volunteer_unavailability"), {
      uid: auth.currentUser.uid,
      date: normalizedIso,
      reason: sanitizeText(reason || "Unavailable"),
      createdAt: serverTimestamp()
    });
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to add unavailable date:`, error);
    return { ok: false, error: error.message || "Failed to save unavailable date." };
  }
}

export async function removeUnavailableDate(docId) {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, error: guard.error };
  if (!sanitizeText(docId)) return { ok: false, error: "Invalid unavailability record ID." };

  try {
    await deleteDoc(doc(db, "volunteer_unavailability", docId));
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to remove unavailable date "${docId}":`, error);
    return { ok: false, error: error.message || "Failed to remove unavailable date." };
  }
}

export async function updateAssignmentStatus(docId, nextStatus, collectionName = "roster_assignments") {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, error: guard.error };
  if (!sanitizeText(docId)) return { ok: false, error: "Invalid assignment ID." };

  const targetCol = collectionName === "assignments" ? "assignments" : "roster_assignments";
  try {
    await updateDoc(doc(db, targetCol, docId), {
      status: sanitizeText(nextStatus || "Confirmed"),
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser.uid
    });
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to update assignment "${docId}":`, error);
    return { ok: false, error: error.message || "Failed to update assignment status." };
  }
}
