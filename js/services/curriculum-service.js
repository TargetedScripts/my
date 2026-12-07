/*
Nama Script: js/services/curriculum-service.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-monthly-form.js, js/ui/curriculum-tab.js, dan js/ui/curriculum-actions.js
Tujuan Script: Menangani penyimpanan, pembacaan, dan penghapusan dokumen Monthly Themes ke Firestore dengan penyesuaian field.
*/

import { db } from "../firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL_MONTHLY = "monthly_themes";
const YEAR_CYCLE_2026_2029 =
  "2026: Align in Promise | 2027: Align in Purpose | 2028: Align in Principle | 2029: Align in Power";

function splitMainTopicAndVerse(mainTopicInput, scriptureInput) {
  const raw = String(mainTopicInput || "").trim();
  const match = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const topic = match ? match[1].trim() : raw;
  const scripture = String(scriptureInput || (match ? match[2].trim() : "")).trim();
  return { topic, scripture };
}

export function buildMonthlyThemeDocument(monthKey, raw = {}) {
  const key = String(monthKey || raw.month_key || "").trim();
  const yearCode = key.slice(0, 4);
  const { topic, scripture } = splitMainTopicAndVerse(
    raw.main_topic || raw.topic || "",
    raw.scripture || ""
  );

  // Default annual theme follows the 2026-2029 cycle when not explicitly provided.
  const defaultAnnualTheme =
    yearCode === "2027"
      ? "Align in Purpose"
      : yearCode === "2028"
      ? "Align in Principle"
      : yearCode === "2029"
      ? "Align in Power"
      : "Align in Promise";

  const defaultBook = yearCode === "2027" ? "Exodus" : yearCode === "2026" ? "Genesis" : "";

  return {
    month_key: key,
    month_name: String(raw.month_name || "").trim(),
    annual_theme: String(raw.annual_theme || defaultAnnualTheme).trim(),
    year_themes_2026_2029: YEAR_CYCLE_2026_2029,
    book: String(raw.book || defaultBook).trim(),
    phase: String(raw.phase || "").trim(),
    title: String(raw.title || "").trim(),
    subtitle: String(raw.subtitle || "").trim(),
    passages: String(raw.passages || "").trim(),
    scripture,
    main_topic: topic,
    topic,
    synopsis: String(raw.synopsis || "").trim(),
    preacher_guide: String(raw.preacher_guide || "").trim(),
    keyword: String(raw.keyword || "").trim(),
    notable_events: String(raw.notable_events || "").trim(),
    status: String(raw.status || "Published").trim()
  };
}

export async function fetchMonthlyThemes() {
  try {
    const snap = await getDocs(collection(db, COL_MONTHLY));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("[curriculum-service] Failed to fetch monthly themes:", err);
    return [];
  }
}

export async function saveMonthlyThemeDoc(monthKey, rawData) {
  const key = String(monthKey || "").trim();
  if (!/^\d{4}-\d{2}$/.test(key)) {
    throw new Error("Invalid month key format. Expected YYYY-MM.");
  }
  const docData = buildMonthlyThemeDocument(key, rawData);
  await setDoc(
    doc(db, COL_MONTHLY, key),
    {
      ...docData,
      updated_at: serverTimestamp()
    },
    { merge: true }
  );
  return docData;
}

export async function deleteMonthlyThemeDoc(monthKey) {
  const key = String(monthKey || "").trim();
  if (!/^\d{4}-\d{2}$/.test(key)) {
    throw new Error("Invalid month key format. Expected YYYY-MM.");
  }
  await deleteDoc(doc(db, COL_MONTHLY, key));
}
