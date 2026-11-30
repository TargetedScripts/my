// Nama Script: js/services/content-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/utils/format-utils.js; dipanggil oleh js/main.js.
// Tujuan Script: Mengambil dan menormalkan data konten portal, kelas DJ, serta angka ringkasan hub dari Firestore tanpa manipulasi DOM, dengan format tanggal dd/mm/yyyy dan mata uang NZD.

import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../config/firebase-config.js";
import {
  cleanText,
  formatCurrencyNZD,
  formatDateAuckland,
  getAucklandIsoDate
} from "../utils/format-utils.js";

const MODULE_TAG = "[content-service]";

function resolveRawDate(raw = {}) {
  return (
    raw.reflection_date ||
    raw.devotion_date ||
    raw.service_date ||
    raw.event_date ||
    raw.registration_open_date ||
    raw.start_date ||
    raw.date ||
    raw.publishedDate ||
    raw.createdAt ||
    new Date()
  );
}

function normalizeContentItem(colName, docId, raw = {}) {
  const rawDate = resolveRawDate(raw);
  const isoDate = cleanText(getAucklandIsoDate(rawDate) || raw.service_date || raw.date || "");
  const feeNum = typeof raw.fee === "number" ? raw.fee : typeof raw.cost === "number" ? raw.cost : 0;
  const facilitatorText = cleanText(raw.facilitator_name || raw.facilitator_email || "");
  const rawSummary =
    raw.reflection || raw.narrative || raw.summary || raw.excerpt || raw.description || raw.body || "";
  const summaryText = cleanText(rawSummary || (facilitatorText ? `Facilitator: ${facilitatorText}` : ""));
  const enrolledCount = Number.isFinite(Number(raw.enrolled_count)) ? Number(raw.enrolled_count) : 0;
  const chaptersTotal = Number.isFinite(Number(raw.chapters_total)) ? Number(raw.chapters_total) : 0;
  const chaptersCompleted = Number.isFinite(Number(raw.chapters_completed)) ? Number(raw.chapters_completed) : 0;

  return {
    id: docId,
    sourceCollection: colName,
    title: cleanText(raw.title || raw.class_title || raw.class_name || raw.theme || raw.name || "Untitled Item"),
    summary: summaryText,
    scripture: cleanText(raw.scripture || raw.verse || raw.key_verse || ""),
    speaker: cleanText(raw.speaker || raw.preacher || raw.facilitator_name || ""),
    authorName: cleanText(raw.posted_by || raw.author_name || raw.created_by || ""),
    category: cleanText(raw.category || raw.type || "General"),
    stage: cleanText(raw.stage || raw.track || ""),
    prerequisite: cleanText(raw.prerequisite || raw.prereq || "None"),
    seriesTitle: cleanText(raw.series_title || raw.series || ""),
    serviceTime: cleanText(raw.service_time || raw.time || ""),
    enrolledCount,
    chaptersCompleted,
    chaptersTotal,
    regStartDisplay: formatDateAuckland(raw.registration_open_date || raw.reg_start || ""),
    regEndDisplay: formatDateAuckland(raw.registration_close_date || raw.reg_end || ""),
    dateIso: isoDate,
    dateDisplay: formatDateAuckland(isoDate),
    feeAmount: feeNum,
    feeDisplay: formatCurrencyNZD(feeNum),
    mediaUrl: cleanText(raw.youtube_url || raw.post_url || raw.poster_url || raw.mediaUrl || raw.url || ""),
    posterUrl: cleanText(raw.poster_url || raw.posterUrl || ""),
    status: cleanText(raw.status || "Published"),
    pinned: raw.pinned === true || raw.is_pinned === true,
    hidden: raw.is_hidden === true,
    disabled: raw.is_disabled === true || raw.disabled === true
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
  const [sundayItems, sermonItems] = await Promise.all([
    fetchCollectionItems("sunday_services", 12),
    fetchCollectionItems("sermon_archives", 12)
  ]);

  return [...sundayItems, ...sermonItems]
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
    .slice(0, 8);
}

async function fetchVisibleDjClasses() {
  const offerings = await fetchCollectionItems("dj_offerings", 20);
  return offerings.filter((item) => !item.hidden && !item.disabled).slice(0, 6);
}

async function fetchHubSnapshot() {
  if (!db) {
    return { activeDisciples: 0, departmentsCount: 0, rolesCount: 0 };
  }
  try {
    const [discSnap, deptSnap, roleSnap] = await Promise.all([
      getDocs(collection(db, "disciples")).catch(() => null),
      getDocs(collection(db, "departments")).catch(() => null),
      getDocs(collection(db, "roles_reference")).catch(() => null)
    ]);

    const activeDisciples = discSnap
      ? discSnap.docs.filter((d) => (d.data().status || "Active") === "Active").length
      : 0;
    const departmentsCount = deptSnap
      ? deptSnap.docs.filter((d) => d.data().active !== false && d.data().is_active !== false).length
      : 0;
    const rolesCount = roleSnap
      ? roleSnap.docs.filter((d) => d.data().active !== false && d.data().is_active !== false).length
      : 0;

    return { activeDisciples, departmentsCount, rolesCount };
  } catch (error) {
    console.warn(`${MODULE_TAG} Failed to fetch hub snapshot:`, error);
    return { activeDisciples: 0, departmentsCount: 0, rolesCount: 0 };
  }
}

export async function fetchPortalContentBundle() {
  const [announcements, profileItems, reflections, archives, djClasses, snapshot] = await Promise.all([
    fetchCollectionItems("announcements", 6),
    fetchCollectionItems("church_profile", 3),
    fetchMergedReflections(),
    fetchMergedArchives(),
    fetchVisibleDjClasses(),
    fetchHubSnapshot()
  ]);

  return {
    announcements,
    churchProfile: profileItems,
    reflections,
    archives,
    djClasses,
    snapshot
  };
}
