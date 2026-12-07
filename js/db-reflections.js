/*
Nama Script: js/db-reflections.js
File Terkoneksi / Dipakai: ./firebase-config.js, ./seed-devotions-nov2026.js, ./curriculum/curriculum-reflections.js, ./portal/portal-my-curriculum.js
Tujuan Script: Menangani normalisasi skema 2026/2027 dan operasi Firestore CRUD untuk Daily Reflections.
*/

import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  addDoc,
  setDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { seedNov20toDec31Devotions } from "./seed-devotions-nov2026.js";

function normalizeReflectionDoc(docId = "", data = {}) {
  const dateKey = String(
    data.reflection_date || data.devotion_date || data.tanggal || data.date || docId || ""
  ).trim();

  const verse1Ref = String(data.ayat1Ref || "").trim();
  const verse1Text = String(data.ayat1Teks || "").trim();
  const verse2Ref = String(data.ayat2Ref || "").trim();
  const verse2Text = String(data.ayat2Teks || "").trim();
  const annualReading = String(data.bacaanAlkitab1Tahun || data.annualReading || "").trim();

  const scripture =
    data.scripture ||
    data.verse ||
    [verse1Ref, verse2Ref].filter(Boolean).join(" • ") ||
    "";

  const reflection =
    data.reflection ||
    data.body ||
    data.coreMessage ||
    data.formattedText ||
    data.keterangan ||
    "";

  const title =
    data.title ||
    data.englishTitle ||
    data.temaMingguan ||
    data.temaBulanan ||
    (dateKey ? `Reflection ${dateKey}` : docId);

  const prayer = data.prayer || data.doa || "";

  return {
    id: docId,
    ...data,
    dateKey,
    reflection_date: dateKey,
    devotion_date: data.devotion_date || dateKey,
    title,
    scripture,
    verse1Ref,
    verse1Text,
    verse2Ref,
    verse2Text,
    annualReading,
    reflection,
    prayer
  };
}

export async function getDailyReflections() {
  const [refSnap, devSnap] = await Promise.all([
    getDocs(collection(db, "daily_reflections")).catch((err) => {
      console.warn("[db-reflections] Failed reading daily_reflections:", err);
      return null;
    }),
    getDocs(collection(db, "daily_devotions")).catch((err) => {
      console.warn("[db-reflections] Failed reading daily_devotions:", err);
      return null;
    })
  ]);

  const byDate = new Map();

  if (devSnap) {
    devSnap.docs.forEach((d) => {
      const norm = normalizeReflectionDoc(d.id, d.data());
      if (norm.dateKey) byDate.set(norm.dateKey, norm);
    });
  }

  if (refSnap) {
    refSnap.docs.forEach((d) => {
      const norm = normalizeReflectionDoc(d.id, d.data());
      if (norm.dateKey) byDate.set(norm.dateKey, norm);
    });
  }

  return Array.from(byDate.values()).sort((a, b) =>
    String(b.dateKey || b.reflection_date || "").localeCompare(
      String(a.dateKey || a.reflection_date || "")
    )
  );
}

export async function saveDailyReflection(id, data) {
  const dateKey = String(data.reflection_date || data.devotion_date || id || "").trim();
  const docId = String(id || dateKey || "").trim() || undefined;
  const payload = {
    ...data,
    reflection_date: dateKey,
    devotion_date: dateKey,
    status: data.status || "Published",
    updated_at: serverTimestamp()
  };

  if (docId) {
    await setDoc(doc(db, "daily_reflections", docId), payload, { merge: true });
    await setDoc(doc(db, "daily_devotions", docId), payload, { merge: true });
  } else {
    payload.created_at = serverTimestamp();
    await addDoc(collection(db, "daily_reflections"), payload);
  }
}

export async function saveBulkDailyReflections(entries = []) {
  const valid = entries
    .map((item) => {
      const dateKey = String(item.reflection_date || item.devotion_date || item.date || item.id || "").trim();
      return {
        dateKey,
        title: String(item.title || "").trim(),
        scripture: String(item.scripture || item.verse || "").trim(),
        reflection: String(item.reflection || item.body || "").trim(),
        prayer: String(item.prayer || "").trim(),
        status: item.status || "Published"
      };
    })
    .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.dateKey) && (x.title || x.reflection));

  if (!valid.length) return 0;

  const batch = writeBatch(db);
  valid.forEach((item) => {
    const docPayload = {
      reflection_date: item.dateKey,
      devotion_date: item.dateKey,
      title: item.title || `Daily Reflection (${item.dateKey})`,
      scripture: item.scripture,
      reflection: item.reflection,
      prayer: item.prayer,
      status: item.status,
      updated_at: serverTimestamp()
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

  const delWithTimeout = (colName) =>
    Promise.race([
      deleteDoc(doc(db, colName, targetId)),
      new Promise((_, reject) => setTimeout(() => reject(new Error(`Timeout: ${colName}`)), 8000))
    ]).catch((err) => {
      console.warn(`[db-reflections] Delete failed (${colName}/${targetId}):`, err);
    });

  await Promise.allSettled([delWithTimeout("daily_reflections"), delWithTimeout("daily_devotions")]);
}

export const getDailyDevotions = getDailyReflections;
export const saveDailyDevotion = saveDailyReflection;

export async function seedNov20toDec31Reflections() {
  const count = await seedNov20toDec31Devotions();
  const snap = await getDocs(collection(db, "daily_devotions"));
  await Promise.all(
    snap.docs.map((d) => {
      const data = d.data();
      const dateKey = String(data.reflection_date || data.devotion_date || d.id || "").trim();
      return setDoc(
        doc(db, "daily_reflections", dateKey),
        {
          ...data,
          reflection_date: dateKey,
          devotion_date: dateKey,
          status: data.status || "Published",
          updated_at: serverTimestamp()
        },
        { merge: true }
      );
    })
  );
  return count;
}
