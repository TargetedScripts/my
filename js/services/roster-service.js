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
  cleanText,
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate
} from "../utils/format-utils.js";

const MODULE_TAG = "[roster-service]";

function toIsoDateFromAny(value) {
  if (!value) return "";
  const str = String(value).trim();
  const nzMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (nzMatch) {
    const [, day, month, year] = nzMatch;
    return `${year}-${month}-${day}`;
  }
  return getAucklandIsoDate(value);
}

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

function normalizeAssignment(docId, raw = {}, sourceCollection = "roster_assignments") {
  const rawDate = raw.serviceDate || raw.date || raw.createdAt || new Date();
  const isoDate = cleanText(toIsoDateFromAny(rawDate) || getAucklandIsoDate(new Date()));
  const allowanceNum = typeof raw.allowance === "number" && Number.isFinite(raw.allowance) ? raw.allowance : 0;

  return {
    id: docId,
    sourceCollection,
    serviceDateIso: isoDate,
    serviceDateDisplay: formatDateAuckland(isoDate),
    serviceName: cleanText(raw.serviceName || raw.service || "Sunday Service"),
    department: cleanText(raw.department || raw.deptName || "General"),
    roleName: cleanText(raw.roleName || raw.role || "Volunteer"),
    memberUid: cleanText(raw.memberUid || raw.uid || ""),
    memberName: cleanText(raw.memberName || raw.volunteerName || "Unassigned"),
    status: cleanText(raw.status || "Scheduled"),
    allowance: allowanceNum,
    allowanceDisplay: formatCurrencyNZD(allowanceNum)
  };
}

function normalizeUnavailability(docId, raw = {}) {
  const isoDate = cleanText(toIsoDateFromAny(raw.date || raw.unavailableDate) || getAucklandIsoDate(new Date()));
  return {
    id: docId,
    uid: cleanText(raw.uid || raw.memberUid || ""),
    dateIso: isoDate,
    dateDisplay: formatDateAuckland(isoDate),
    reason: cleanText(raw.reason || "Unavailable")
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

  // Gabungkan dua koleksi penugasan tanpa menimpa dokumen yang kebetulan memiliki ID sama antar koleksi
  const rawAssignments = [
    ...assignPrimary.docs.map((d) => normalizeAssignment(d.id, d.data(), "roster_assignments")),
    ...assignAlt.docs.map((d) => normalizeAssignment(d.id, d.data(), "assignments"))
  ].sort((a, b) => a.serviceDateIso.localeCompare(b.serviceDateIso));

  const unavailability = unavailRes.docs
    .map((d) => normalizeUnavailability(d.id, d.data()))
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso));

  const departments = deptRes.docs.map((d) => {
    const data = d.data() || {};
    const budgetNum = typeof data.budget === "number" && Number.isFinite(data.budget) ? data.budget : 0;
    return {
      id: d.id,
      name: cleanText(data.name || data.title || d.id),
      leadUid: cleanText(data.leadUid || data.headUid || ""),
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

  const normalizedIso = toIsoDateFromAny(dateInput);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedIso)) {
    console.warn(`${MODULE_TAG} Invalid date supplied for unavailability:`, dateInput);
    return { ok: false, error: "Please enter a valid date (dd/mm/yyyy)." };
  }

  try {
    await addDoc(collection(db, "volunteer_unavailability"), {
      uid: auth.currentUser.uid,
      date: normalizedIso,
      reason: cleanText(reason || "Unavailable"),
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
  const cleanId = cleanText(docId);
  if (!cleanId) return { ok: false, error: "Invalid unavailability record ID." };

  try {
    await deleteDoc(doc(db, "volunteer_unavailability", cleanId));
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to remove unavailable date "${cleanId}":`, error);
    return { ok: false, error: error.message || "Failed to remove unavailable date." };
  }
}

export async function updateAssignmentStatus(docId, nextStatus, collectionName = "roster_assignments") {
  const guard = ensureAuthenticated();
  if (!guard.ok) return { ok: false, error: guard.error };
  const cleanId = cleanText(docId);
  if (!cleanId) return { ok: false, error: "Invalid assignment ID." };

  const targetCol = collectionName === "assignments" ? "assignments" : "roster_assignments";
  try {
    await updateDoc(doc(db, targetCol, cleanId), {
      status: cleanText(nextStatus || "Confirmed"),
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser.uid
    });
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to update assignment "${cleanId}":`, error);
    return { ok: false, error: error.message || "Failed to update assignment status." };
  }
}
