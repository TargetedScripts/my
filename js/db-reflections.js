/*
Nama Script: js/db-reflections.js
File Terkoneksi / Dipakai: ./firebase-config.js, ./seed-devotions-nov2026.js, ./curriculum/curriculum-reflections.js, ./portal/portal-my-curriculum.js
Tujuan Script: Menangani normalisasi skema 2026/2027, query hemat reads untuk window 4 hari dan tanggal terakhir tersedia, serta operasi CRUD Daily Reflections.
*/

import { db } from "./firebase-config.js";
import { collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, deleteDoc, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { seedNov20toDec31Devotions } from "./seed-devotions-nov2026.js";

const NZ_TZ = "Pacific/Auckland";

export function getAucklandDatePlusDaysISO(offsetDays = 0) {
  const now = new Date();
  const aucklandNow = new Date(now.toLocaleString("en-US", { timeZone: NZ_TZ }));
  aucklandNow.setDate(aucklandNow.getDate() + Number(offsetDays || 0));
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: NZ_TZ, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(aucklandNow);
  const y = parts.find((p) => p.type === "year")?.value || "";
  const m = parts.find((p) => p.type === "month")?.value || "";
  const d = parts.find((p) => p.type === "day")?.value || "";
  return y && m && d ? `${y}-${m}-${d}` : ""; }  function normalizeReflectionDoc(docId = "", data = {}) { const dateKey = String(data.reflection_date \vert{}\vert{} data.devotion_date \vert{}\vert{} data.tanggal \vert{}\vert{} data.date \vert{}\vert{} docId \vert{}\vert{} "").trim(); const verse1Ref = String(data.ayat1Ref \vert{}\vert{} "").trim(); const verse1Text = String(data.ayat1Teks \vert{}\vert{} "").trim(); const verse2Ref = String(data.ayat2Ref \vert{}\vert{} "").trim(); const verse2Text = String(data.ayat2Teks \vert{}\vert{} "").trim(); const annualReading = String(data.bacaanAlkitab1Tahun \vert{}\vert{} data.annualReading \vert{}\vert{} "").trim(); const scripture = data.scripture \vert{}\vert{} data.verse \vert{}\vert{} [verse1Ref, verse2Ref].filter(Boolean).join(" • ") \vert{}\vert{} ""; const reflection = data.reflection \vert{}\vert{} data.body \vert{}\vert{} data.coreMessage \vert{}\vert{} data.formattedText \vert{}\vert{} data.keterangan \vert{}\vert{} ""; const title = data.title \vert{}\vert{} data.englishTitle \vert{}\vert{} data.temaMingguan \vert{}\vert{} data.temaBulanan \vert{}\vert{} (dateKey ? `Reflection ${dateKey}` : docId);
  const prayer = data.prayer || data.doa || "";
  return {
    id: docId, ...data, dateKey, reflection_date: dateKey, devotion_date: data.devotion_date || dateKey,
    title, scripture, verse1Ref, verse1Text, verse2Ref, verse2Text, annualReading, reflection, prayer
  };
}

export async function getDailyReflectionsWindow(daysAhead = 3) {
  const dates = Array.from({ length: Math.max(1, Number(daysAhead) + 1) }, (_, idx) => getAucklandDatePlusDaysISO(idx)).filter(Boolean);
  const results = [];
  for (const iso of dates) {
    let snap = await getDoc(doc(db, "daily_reflections", iso)).catch(() => null);
    if (!snap || !snap.exists()) {
      snap = await getDoc(doc(db, "daily_devotions", iso)).catch(() => null);
    }
    if (snap && snap.exists()) results.push(normalizeReflectionDoc(snap.id, snap.data()));
  }
  return results.sort((a, b) => String(a.dateKey || "").localeCompare(String(b.dateKey || "")));
}

export async function getLatestDailyReflectionDate() {
  try {
    const q = query(collection(db, "daily_reflections"), orderBy("reflection_date", "desc"), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return String(d.data()?.reflection_date || d.id || "").trim();
    }
  } catch (err) {
    console.warn("[db-reflections] Failed reading latest reflection date:", err);
  }
  return "";
}

export async function getDailyReflections() {
  const [refSnap, devSnap] = await Promise.all([
    getDocs(collection(db, "daily_reflections")).catch(() => null),
    getDocs(collection(db, "daily_devotions")).catch(() => null)
  ]);
  const byDate = new Map();
  if (devSnap) devSnap.docs.forEach((d) => { const norm = normalizeReflectionDoc(d.id, d.data()); if (norm.dateKey) byDate.set(norm.dateKey, norm); });
  if (refSnap) refSnap.docs.forEach((d) => { const norm = normalizeReflectionDoc(d.id, d.data()); if (norm.dateKey) byDate.set(norm.dateKey, norm); });
  return Array.from(byDate.values()).sort((a, b) => String(b.dateKey || b.reflection_date || "").localeCompare(String(a.dateKey || a.reflection_date || "")));
}

export async function saveDailyReflection(id, data) {
  const dateKey = String(data.reflection_date || data.devotion_date || id || "").trim();
  const docId = String(id || dateKey || "").trim();
  const payload = { ...data, reflection_date: dateKey, devotion_date: dateKey, status: data.status || "Published", updated_at: serverTimestamp() };
  if (!docId) return;
  await setDoc(doc(db, "daily_reflections", docId), payload, { merge: true });
  await setDoc(doc(db, "daily_devotions", docId), payload, { merge: true });
}

export async function saveBulkDailyReflections(entries = []) {
  const valid = entries.map((item) => ({
    dateKey: String(item.reflection_date || item.devotion_date || item.date || item.id || "").trim(),
    title: String(item.title || "").trim(), scripture: String(item.scripture || item.verse || "").trim(),
    reflection: String(item.reflection || item.body || "").trim(), prayer: String(item.prayer || "").trim(),
    status: item.status || "Published"
  })).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.dateKey) && (x.title || x.reflection));
  if (!valid.length) return 0;
  const batch = writeBatch(db);
  valid.forEach((item) => {
    const docPayload = {
      reflection_date: item.dateKey, devotion_date: item.dateKey, title: item.title || `Daily Reflection (${item.dateKey})`,
      scripture: item.scripture, reflection: item.reflection, prayer: item.prayer, status: item.status, updated_at: serverTimestamp()
    };
    batch.set(doc(db, "daily_reflections", item.dateKey), docPayload, { merge: true });
    batch.set(doc(db, "daily_devotions", item.dateKey), docPayload, { merge: true });
  });
  await batch.commit();
  return valid.length;
}

export async function deleteDailyReflection(id) {
  const targetId = String(id || "").trim();
  if (!targetId) return;
  const delCol = (colName) => deleteDoc(doc(db, colName, targetId)).catch((err) => console.warn(`[db-reflections] Delete failed (${colName}):`, err));
  await Promise.allSettled([delCol("daily_reflections"), delCol("daily_devotions")]);
}

export const getDailyDevotions = getDailyReflections;
export const saveDailyDevotion = saveDailyReflection;

export async function seedNov20toDec31Reflections() {
  const count = await seedNov20toDec31Devotions();
  const snap = await getDocs(collection(db, "daily_devotions"));
  await Promise.all(snap.docs.map((d) => {
    const data = d.data();
    const dateKey = String(data.reflection_date || data.devotion_date || d.id || "").trim();
    return setDoc(doc(db, "daily_reflections", dateKey), { ...data, reflection_date: dateKey, devotion_date: dateKey, status: data.status || "Published", updated_at: serverTimestamp() }, { merge: true });
  }));
  return count;
}
