/*
Nama Script: js/db-content.js
File Terkoneksi / Dipakai: ./firebase-config.js, ./db-reflections.js, ./seed-devotions-nov2026.js, ./curriculum/*, ./portal/*
Tujuan Script: Menyediakan akses Firestore CRUD untuk konten utama (insights, sunday services, themes, weekly, sermons, media) serta re-export reflections.
*/

import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  addDoc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { seedNov20toDec31Devotions } from "./seed-devotions-nov2026.js";
export {
  getDailyReflections,
  saveDailyReflection,
  saveBulkDailyReflections,
  deleteDailyReflection,
  getDailyDevotions,
  saveDailyDevotion,
  seedNov20toDec31Reflections
} from "./db-reflections.js";
export { seedNov20toDec31Devotions };

const cleanDashUrl = (val = "") => {
  const t = String(val || "").trim();
  return !t || t === "-" ? "" : t;
};

async function upsertDoc(colName, id, data, fallbackIdField = "") {
  const docId = String(id || (fallbackIdField ? data[fallbackIdField] : "") || "").trim();
  const payload = { ...data, updated_at: serverTimestamp() };
  if (docId) {
    await setDoc(doc(db, colName, docId), payload, { merge: true });
    return docId;
  }
  payload.created_at = serverTimestamp();
  const ref = await addDoc(collection(db, colName), payload);
  return ref.id;
}

export async function getEditorsInsights() {
  const snap = await getDocs(collection(db, "editors_insights"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.start_date || b.id || "").localeCompare(a.start_date || a.id || ""));
}

export async function saveEditorsInsight(id, data) {
  return upsertDoc("editors_insights", id, {
    ...data,
    start_date: String(data.start_date || "").trim(),
    edition_no: String(data.edition_no || "").trim().toUpperCase(),
    date_label: String(data.date_label || "").trim().toUpperCase(),
    header_date: String(data.header_date || "").trim().toUpperCase(),
    status: data.status || "Published"
  }, "start_date");
}

export async function deleteEditorsInsight(id) {
  if (id) await deleteDoc(doc(db, "editors_insights", id));
}

export async function getSundayServices() {
  const snap = await getDocs(collection(db, "sunday_services"));
  return snap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        service_date: String(data.service_date || d.id || "").trim(),
        title: String(data.title || "Sunday Service").trim(),
        speaker: String(data.speaker || "").trim(),
        poster_url: cleanDashUrl(data.poster_url),
        youtube_url: cleanDashUrl(data.youtube_url),
        post_url: cleanDashUrl(data.post_url),
        published: data.published !== undefined ? Boolean(data.published) : true
      };
    })
    .sort((a, b) => (b.service_date || b.id || "").localeCompare(a.service_date || a.id || ""));
}

export async function saveSundayService(id, data) {
  const serviceDate = String(data.service_date || id || "").trim();
  return upsertDoc("sunday_services", id || serviceDate, {
    service_date: serviceDate,
    title: String(data.title || "Sunday Service").trim(),
    speaker: String(data.speaker || "").trim(),
    poster_url: cleanDashUrl(data.poster_url),
    youtube_url: cleanDashUrl(data.youtube_url),
    post_url: cleanDashUrl(data.post_url),
    published: data.published !== undefined ? Boolean(data.published) : true
  });
}

export async function deleteSundayService(id) {
  if (id) await deleteDoc(doc(db, "sunday_services", id));
}

export async function seedSundayServicesFromList(items = []) {
  let count = 0;
  for (const item of items) {
    const docId = String(item.service_date || "").trim();
    if (!docId) continue;
    await saveSundayService(docId, item);
    count += 1;
  }
  return count;
}

export async function getMonthlyThemes() {
  const snap = await getDocs(collection(db, "monthly_themes"));
  return snap.docs
    .map((d) => {
      const data = d.data();
      const monthKey = String(data.month_key || data.monthKey || d.id || "").trim();
      return {
        id: d.id,
        ...data,
        month_key: monthKey,
        title: data.title || data.theme_title || data.name || d.id,
        scripture: data.scripture || data.verse || "",
        narrative: data.narrative || data.description || data.focus || ""
      };
    })
    .sort((a, b) => (a.month_key || "").localeCompare(b.month_key || ""));
}

export async function saveMonthlyTheme(id, data) {
  return upsertDoc("monthly_themes", id, {
    ...data,
    month_key: String(data.month_key || id || "").trim()
  }, "month_key");
}

export async function deleteMonthlyTheme(id) {
  if (id) await deleteDoc(doc(db, "monthly_themes", id));
}

export async function getWeeklyInsights() {
  const snap = await getDocs(collection(db, "weekly_insights"));
  return snap.docs
    .map((d) => {
      const data = d.data();
      const serviceDate = String(data.service_date || data.date || data.week_date || d.id || "").trim();
      return {
        id: d.id,
        ...data,
        service_date: serviceDate,
        month_key: String(data.month_key || data.monthKey || serviceDate.slice(0, 7) || "").trim(),
        week_label: data.week_label || data.week || "",
        title: data.title || data.theme || data.weekly_theme || serviceDate,
        key_verse: data.key_verse || data.verse || "",
        speaker: data.speaker || data.preacher || ""
      };
    })
    .sort((a, b) => (a.service_date || "").localeCompare(b.service_date || ""));
}

export async function saveWeeklyInsight(id, data) {
  const docId = String(id || data.service_date || "").trim();
  return upsertDoc("weekly_insights", docId, {
    ...data,
    service_date: String(data.service_date || docId || "").trim(),
    month_key: String(data.month_key || docId.slice(0, 7) || "").trim()
  });
}

export async function deleteWeeklyInsight(id) {
  if (id) await deleteDoc(doc(db, "weekly_insights", id));
}

export async function getSermonArchives() {
  const snap = await getDocs(collection(db, "sermon_archives"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.service_date || "").localeCompare(a.service_date || ""));
}

export async function saveSermonArchive(id, data) {
  const serviceDate = String(data.service_date || "").trim();
  return upsertDoc("sermon_archives", id, {
    service_date: serviceDate,
    service_time: String(data.service_time || "").trim(),
    service_type: String(data.service_type || "Sunday Service").trim(),
    title: String(data.title || "").trim(),
    speaker: String(data.speaker || "").trim(),
    youtube_url: cleanDashUrl(data.youtube_url),
    post_url: cleanDashUrl(data.post_url),
    poster_url: cleanDashUrl(data.poster_url),
    linked_week_date: String(data.linked_week_date || "").trim(),
    notes: String(data.notes || "").trim()
  });
}

export async function deleteSermonArchive(id) {
  if (id) await deleteDoc(doc(db, "sermon_archives", id));
}

export async function getMediaGalleries() {
  const snap = await getDocs(collection(db, "media_galleries"));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.event_date || "").localeCompare(a.event_date || ""));
}

export async function saveMediaGallery(id, data) {
  return upsertDoc("media_galleries", id, data);
}

export async function deleteContentItem(colName, id) {
  if (colName && id) await deleteDoc(doc(db, colName, id));
}
