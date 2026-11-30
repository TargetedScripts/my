/*
Nama Script: js/services/content-service.js
File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; dipanggil oleh js/main.js.
Tujuan Script: Mengambil dan menormalkan data konten portal dari Firestore sesuai struktur koleksi myifgfpalmy tanpa manipulasi DOM, dengan format tanggal dd/mm/yyyy dan mata uang NZD.
*/

import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../config/firebase-config.js";
import {
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate,
  sanitizeText
} from "../utils/format-utils.js";

const MODULE_TAG = "[content-service]";

function resolveRawDate(raw = {}) {
  return (
    raw.reflection_date ||
    raw.devotion_date ||
    raw.service_date ||
    raw.event_date ||
    raw.start_date ||
    raw.date ||
    raw.publishedDate ||
    raw.createdAt ||
    new Date()
  );
}

function normalizeContentItem(colName, docId, raw = {}) {
  const rawDate = resolveRawDate(raw);
  const isoDate = sanitizeText(getAucklandIsoDate(rawDate) || raw.service_date || raw.date || "");
  const feeNum = typeof raw.fee === "number" ? raw.fee : typeof raw.cost === "number" ? raw.cost : 0;

  return {
    id: docId,
    sourceCollection: colName,
    title: sanitizeText(raw.title || raw.theme || raw.theme_title || raw.name || "Untitled Item"),
    summary: sanitizeText(
      raw.reflection || raw.narrative || raw.summary || raw.excerpt || raw.description || raw.body || ""
    ),
    scripture: sanitizeText(raw.scripture || raw.verse || raw.key_verse || ""),
    speaker: sanitizeText(raw.speaker || raw.preacher || ""),
    dateIso: isoDate,
    dateDisplay: formatDateAuckland(isoDate),
    feeAmount: feeNum,
    feeDisplay: formatCurrencyNZD(feeNum),
    mediaUrl: sanitizeText(raw.youtube_url || raw.post_url || raw.poster_url || raw.mediaUrl || raw.url || ""),
    posterUrl: sanitizeText(raw.poster_url || raw.posterUrl || ""),
    status: sanitizeText(raw.status || "Published")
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

async function fetchMergedReflections() {
  // Menggabungkan daily_reflections dan daily_devotions seperti pada db-content.js agar entri tidak terlewat.
  const [refItems, devItems] = await Promise.all([
    fetchCollectionItems("daily_reflections", 20),
    fetchCollectionItems("daily_devotions", 20)
  ]);

  const byKey = new Map();
  for (const item of [...devItems, ...refItems]) {
    const key = item.dateIso || item.id;
    if (key) {
      byKey.set(key, item);
    }
  }

  return Array.from(byKey.values())
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
    .slice(0, 8);
}

async function fetchMergedArchives() {
  // Menggabungkan sunday_services dan sermon_archives agar arsip ibadah/media terbaca konsisten.
  const [sundayItems, sermonItems] = await Promise.all([
    fetchCollectionItems("sunday_services", 12),
    fetchCollectionItems("sermon_archives", 12)
  ]);

  return [...sundayItems, ...sermonItems]
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
    .slice(0, 8);
}

export async function fetchPortalContentBundle() {
  const [announcements, profileItems, reflections, archives] = await Promise.all([
    fetchCollectionItems("announcements", 6),
    fetchCollectionItems("church_profile", 3),
    fetchMergedReflections(),
    fetchMergedArchives()
  ]);

  return {
    announcements,
    churchProfile: profileItems,
    reflections,
    archives
  };
}
