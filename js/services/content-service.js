// Nama Script: js/services/content-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; dipanggil oleh js/main.js atau modul UI konten/overview.
// Tujuan Script: Menangani pengambilan data pengumuman, profil gereja, renungan, dan arsip/media dari Firestore tanpa manipulasi DOM, dengan format tanggal dd/mm/yyyy dan mata uang NZD.

import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../config/firebase-config.js";
import {
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate,
  sanitizeText
} from "../utils/format-utils.js";

const MODULE_TAG = "[content-service]";

function normalizeContentItem(colName, docId, raw = {}) {
  const isoDate = sanitizeText(
    raw.date || raw.publishedDate || raw.serviceDate || getAucklandIsoDate(raw.createdAt || new Date())
  );
  const feeNum = typeof raw.fee === "number" ? raw.fee : typeof raw.cost === "number" ? raw.cost : 0;

  return {
    id: docId,
    sourceCollection: colName,
    title: sanitizeText(raw.title || raw.name || raw.theme || "Untitled Item"),
    summary: sanitizeText(raw.summary || raw.excerpt || raw.description || raw.body || ""),
    dateIso: isoDate,
    dateDisplay: formatDateAuckland(isoDate),
    feeAmount: feeNum,
    feeDisplay: feeNum > 0 ? formatCurrencyNZD(feeNum) : "$0.00 NZD",
    mediaUrl: sanitizeText(raw.mediaUrl || raw.url || raw.fileUrl || "")
  };
}

async function fetchCollectionItems(colName, limitCount = 8) {
  if (!db) {
    console.warn(`${MODULE_TAG} Firestore instance unavailable when reading "${colName}".`);
    return [];
  }
  try {
    const snap = await getDocs(collection(db, colName));
    const items = snap.docs.map((d) => normalizeContentItem(colName, d.id, d.data()));
    items.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
    return items.slice(0, limitCount);
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to fetch collection "${colName}":`, error);
    return [];
  }
}

export async function fetchPortalContentBundle() {
  const [announcements, profileItems, reflections, archives] = await Promise.all([
    fetchCollectionItems("announcements", 6),
    fetchCollectionItems("church_profile", 3),
    fetchCollectionItems("daily_reflections", 6),
    fetchCollectionItems("sermon_archives", 6)
  ]);

  return {
    announcements,
    churchProfile: profileItems,
    reflections,
    archives
  };
}
