/**
 * Nama Script: js/services/curriculum-service.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-tab.js; memakai ./firebase-config.js, ./db-content.js, dan ../data/curriculum-defaults.js
 * Tujuan Script: Menangani operasi Firestore (fetch, save, delete, batch seed) untuk kurikulum bulanan/mingguan, DJ classes, dan daily reflections.
 */

import { db } from "../firebase-config.js";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getDailyReflections,
  saveDailyReflection,
  saveBulkDailyReflections,
  deleteDailyReflection,
  seedNov20toDec31Reflections
} from "../db-content.js";
import {
  DJ_CLASSES_DEFAULT,
  MONTHLY_THEMES_2026,
  MONTHS_2027,
  WEEKLY_THEMES_GUIDELINES
} from "../data/curriculum-defaults.js";

export const COLLECTION_MONTHLY = "monthly_themes";
export const COLLECTION_WEEKLY = "weekly_insights";
export const COLLECTION_DJ_CLASSES = "dj_classes";

export {
  saveDailyReflection,
  saveBulkDailyReflections,
  deleteDailyReflection,
  seedNov20toDec31Reflections
};

function getSundaysOf2027() {
  const sundays = [];
  const cursor = new Date(Date.UTC(2027, 0, 3));
  while (cursor.getUTCFullYear() === 2027) {
    sundays.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  return sundays;
}

export async function fetchAllCurriculumData() {
  try {
    const [mSnap, wSnap, refList, djSnap] = await Promise.all([
      getDocs(collection(db, COLLECTION_MONTHLY)).catch(() => null),
      getDocs(collection(db, COLLECTION_WEEKLY)).catch(() => null),
      getDailyReflections().catch(() => []),
      getDocs(collection(db, COLLECTION_DJ_CLASSES)).catch(() => null)
    ]);

    const dailyReflections = (Array.isArray(refList) ? refList : []).map((item) => {
      const dateKey = String(item.reflection_date || item.devotion_date || item.id || "").slice(0, 10);
      return {
        id: item.id || dateKey,
        dateKey,
        title: item.title || "",
        scripture: item.scripture || item.verse || "",
        reflection: item.reflection || item.body || "",
        prayer: item.prayer || ""
      };
    });

    return {
      monthlyItems: mSnap ? mSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
      weeklyItems: wSnap ? wSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
      djClasses: djSnap ? djSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
      dailyReflections
    };
  } catch (err) {
    console.warn("[curriculum-service] Failed to load curriculum collections:", err);
    return { monthlyItems: [], weeklyItems: [], djClasses: [], dailyReflections: [] };
  }
}

export async function saveMonthlyThemeDoc(monthKey, payload) {
  try {
    await setDoc(doc(db, COLLECTION_MONTHLY, monthKey), { ...payload, updated_at: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.error("[curriculum-service] Failed to save monthly theme:", err);
    throw err;
  }
}

export async function deleteMonthlyThemeDoc(monthKey) {
  try {
    await deleteDoc(doc(db, COLLECTION_MONTHLY, monthKey));
  } catch (err) {
    console.error("[curriculum-service] Failed to delete monthly theme:", err);
    throw err;
  }
}

export async function saveWeeklyGuidelineDoc(serviceDate, payload) {
  try {
    await setDoc(doc(db, COLLECTION_WEEKLY, serviceDate), { ...payload, updated_at: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.error("[curriculum-service] Failed to save weekly guideline:", err);
    throw err;
  }
}

export async function deleteWeeklyGuidelineDoc(serviceDate) {
  try {
    await deleteDoc(doc(db, COLLECTION_WEEKLY, serviceDate));
  } catch (err) {
    console.error("[curriculum-service] Failed to delete weekly guideline:", err);
    throw err;
  }
}

export async function saveDjClassChapters(classPayload) {
  try {
    await setDoc(
      doc(db, COLLECTION_DJ_CLASSES, classPayload.class_key),
      { ...classPayload, updated_at: serverTimestamp() },
      { merge: true }
    );
  } catch (err) {
    console.error("[curriculum-service] Failed to save DJ class chapters:", err);
    throw err;
  }
}

export async function seed2026MonthlyThemesBatch() {
  try {
    const batch = writeBatch(db);
    MONTHLY_THEMES_2026.forEach((item) => {
      batch.set(doc(db, COLLECTION_MONTHLY, item.month_key), { ...item, updated_at: serverTimestamp() }, { merge: true });
    });
    await batch.commit();
    return MONTHLY_THEMES_2026.length;
  } catch (err) {
    console.error("[curriculum-service] Failed to seed 2026 monthly themes:", err);
    throw err;
  }
}

export async function seedNovDec2026WeeklyBatch() {
  try {
    const batch = writeBatch(db);
    const targetWeeks = WEEKLY_THEMES_GUIDELINES.filter(
      (w) => w.month_key === "2026-11" || w.month_key === "2026-12"
    );
    targetWeeks.forEach((w) => {
      batch.set(doc(db, COLLECTION_WEEKLY, w.service_date), { ...w, updated_at: serverTimestamp() }, { merge: true });
    });
    await batch.commit();
    return targetWeeks.length;
  } catch (err) {
    console.error("[curriculum-service] Failed to seed Nov-Dec 2026 weekly guidelines:", err);
    throw err;
  }
}

export async function seed2027CurriculumBatch() {
  try {
    const batch = writeBatch(db);
    const monthMap = Object.fromEntries(MONTHS_2027.map((m) => [m.month_key, m]));
    const curatedJan2027 = Object.fromEntries(
      WEEKLY_THEMES_GUIDELINES.filter((w) => w.month_key === "2027-01").map((w) => [w.service_date, w])
    );

    MONTHS_2027.forEach((m) => {
      batch.set(doc(db, COLLECTION_MONTHLY, m.month_key), { ...m, updated_at: serverTimestamp() }, { merge: true });
    });

    const sundays = getSundaysOf2027();
    sundays.forEach((dateStr, idx) => {
      const monthKey = dateStr.slice(0, 7);
      const mInfo = monthMap[monthKey] || MONTHS_2027[0];
      if (curatedJan2027[dateStr]) {
        batch.set(doc(db, COLLECTION_WEEKLY, dateStr), { ...curatedJan2027[dateStr], updated_at: serverTimestamp() }, { merge: true });
        return;
      }
      batch.set(
        doc(db, COLLECTION_WEEKLY, dateStr),
        {
          service_date: dateStr,
          month_key: monthKey,
          week_label: `Week ${idx + 1} • 2027`,
          speaker_guideline: "",
          monthly_focus: mInfo.subtitle,
          flow_position: "",
          title: `${mInfo.title} (Part ${(idx % 4) + 1})`,
          key_verse: mInfo.scripture,
          scripture_reading: mInfo.scripture,
          connection_to_monthly: mInfo.subtitle,
          winning_point: "",
          status: "Scheduled",
          updated_at: serverTimestamp()
        },
        { merge: true }
      );
    });

    await batch.commit();
    return { months: MONTHS_2027.length, weeks: sundays.length };
  } catch (err) {
    console.error("[curriculum-service] Failed to seed 2027 curriculum:", err);
    throw err;
  }
}

export async function seedDefaultDJClassesBatch() {
  try {
    const batch = writeBatch(db);
    DJ_CLASSES_DEFAULT.forEach((cls) => {
      batch.set(doc(db, COLLECTION_DJ_CLASSES, cls.class_key), { ...cls, updated_at: serverTimestamp() }, { merge: true });
    });
    await batch.commit();
    return DJ_CLASSES_DEFAULT.length;
  } catch (err) {
    console.error("[curriculum-service] Failed to seed default DJ classes:", err);
    throw err;
  }
}
