/*
Nama Script: js/curriculum/curriculum-data.js
File Terkoneksi / Dipakai: ../firebase-config.js, ../data/curriculum-defaults.js, ./curriculum-dj-classes.js, ../portal/portal-my-curriculum.js
Tujuan Script: Menyediakan konstanta koleksi, fungsi seed Firestore, dan penggabungan data Monthly Themes berdasarkan data bawaan di curriculum-defaults.js.
*/

import { db } from "../firebase-config.js";
import { doc, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  DJ_CLASSES_DEFAULT,
  MONTHLY_THEMES_2026,
  MONTHS_2027,
  WEEKLY_THEMES_GUIDELINES
} from "../data/curriculum-defaults.js";

export const COLLECTION_MONTHLY = "monthly_themes";
export const COLLECTION_WEEKLY = "weekly_insights";
export const COLLECTION_DJ_CLASSES = "dj_classes";
export { DJ_CLASSES_DEFAULT };

function getSundaysOf2027() {
  const sundays = [];
  const cursor = new Date(Date.UTC(2027, 0, 3));
  while (cursor.getUTCFullYear() === 2027) {
    sundays.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  return sundays;
}

export function formatDateDDMMYYYY(isoDate = "") {
  const m = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(isoDate || "");
}

export function getMergedMonthlyThemes(storedMonths = []) {
  const pool = new Map();
  [...MONTHLY_THEMES_2026, ...MONTHS_2027].forEach(m => {
    pool.set(m.month_key, { ...m });
  });
  (Array.isArray(storedMonths) ? storedMonths : []).forEach(m => {
    const key = m.month_key || m.id;
    if (key) pool.set(key, { ...pool.get(key), ...m, month_key: key });
  });
  return Array.from(pool.values()).sort((a, b) =>
    String(a.month_key || "").localeCompare(String(b.month_key || ""))
  );
}

export async function seed2026MonthlyThemes() {
  const batch = writeBatch(db);
  MONTHLY_THEMES_2026.forEach(item => {
    batch.set(
      doc(db, COLLECTION_MONTHLY, item.month_key),
      { ...item, updated_at: serverTimestamp() },
      { merge: true }
    );
  });
  await batch.commit();
  return MONTHLY_THEMES_2026.length;
}

export async function seedNovDec2026WeeklyGuidelines() {
  const batch = writeBatch(db);
  const targets = WEEKLY_THEMES_GUIDELINES.filter(
    w => w.month_key === "2026-11" || w.month_key === "2026-12"
  );
  targets.forEach(w => {
    batch.set(
      doc(db, COLLECTION_WEEKLY, w.service_date),
      { ...w, updated_at: serverTimestamp() },
      { merge: true }
    );
  });
  await batch.commit();
  return targets.length;
}

export async function seed2027FullCurriculum() {
  const batch = writeBatch(db);
  const monthMap = Object.fromEntries(MONTHS_2027.map(m => [m.month_key, m]));
  const curatedJan = Object.fromEntries(
    WEEKLY_THEMES_GUIDELINES.filter(w => w.month_key === "2027-01").map(w => [w.service_date, w])
  );

  MONTHS_2027.forEach(m => {
    batch.set(
      doc(db, COLLECTION_MONTHLY, m.month_key),
      { ...m, updated_at: serverTimestamp() },
      { merge: true }
    );
  });

  const sundays = getSundaysOf2027();
  sundays.forEach((dateStr, idx) => {
    const monthKey = dateStr.slice(0, 7);
    const mInfo = monthMap[monthKey] || MONTHS_2027[0];
    const baseDoc = curatedJan[dateStr] || {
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
      status: "Scheduled"
    };
    batch.set(
      doc(db, COLLECTION_WEEKLY, dateStr),
      { ...baseDoc, updated_at: serverTimestamp() },
      { merge: true }
    );
  });

  await batch.commit();
  return { months: MONTHS_2027.length, weeks: sundays.length };
}

export async function seedDefaultDJClasses() {
  const batch = writeBatch(db);
  DJ_CLASSES_DEFAULT.forEach(cls => {
    batch.set(
      doc(db, COLLECTION_DJ_CLASSES, cls.class_key),
      { ...cls, updated_at: serverTimestamp() },
      { merge: true }
    );
  });
  await batch.commit();
  return DJ_CLASSES_DEFAULT.length;
}
