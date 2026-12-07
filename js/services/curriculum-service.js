/*
Nama Script: js/services/curriculum-service.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-monthly-form.js dan js/ui/curriculum-tab.js; memakai ../firebase-config.js
Tujuan Script: Menangani pembacaan dan penyimpanan dokumen Monthly Themes ke Firestore dengan field yang disesuaikan.
*/

import { db } from "../firebase-config.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL_MONTHLY = "monthly_themes";
const YEAR_CYCLE_LABEL =
  "2026: Align in Promise | 2027: Align in Purpose | 2028: Align in Principle | 2029: Align in Power";

function parseTopicAndScripture(mainTopicRaw, explicitScripture) {
  const raw = String(mainTopicRaw || "").trim();
  const match = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const topic = match ? match[1].trim() : raw;
  const scripture = String(explicitScripture || (match ? match[2].trim() : "")).trim();
  return { topic, scripture };
}

export function normalizeMonthlyThemePayload(monthKey, raw = {}) {
  const key = String(monthKey || raw.month_key || "").trim();
  const yearPrefix = key.slice(0, 4);
  const { topic, scripture } = parseTopicAndScripture(
    raw.main_topic || raw.topic || "",
    raw.scripture || ""
  );

  const annualTheme =
    raw.annual_theme ||
    (yearPrefix === "2027"
      ? "Align in Purpose"
      : yearPrefix === "2028"
      ? "Align in Principle"
      : yearPrefix === "2029"
      ? "Align in Power"
      : "Align in Promise");

  const book = raw.book || (yearPrefix === "2027" ? "Exodus" : "Genesis");

  return {
    month_key: key,
    month_name: String(raw.month_name || "").trim(),
    annual_theme: annualTheme,
    year_themes_cycle: String(raw.year_themes_cycle || YEAR_CYCLE_LABEL).trim(),
    phase: String(raw.phase || (yearPrefix === "2027" ? "2027 • EXODUS" : "")).trim(),
    book,
    title: String(raw.title || "").trim(),
    subtitle: String(raw.subtitle || `${book} • ${annualTheme}`).trim(),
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

export async function getMonthlyThemeByKey(monthKey) {
  try {
    const snap = await getDoc(doc(db, COL_MONTHLY, monthKey));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch (err) {
    console.error("[curriculum-service] Failed to read monthly theme:", err);
    return null;
  }
}

export async function saveMonthlyThemeDoc(monthKey, rawData) {
  const key = String(monthKey || "").trim();
  const payload = normalizeMonthlyThemePayload(key, rawData);
  await setDoc(
    doc(db, COL_MONTHLY, key),
    {
      ...payload,
      updated_at: serverTimestamp()
    },
    { merge: true }
  );
  return payload;
}

export async function deleteMonthlyThemeDoc(monthKey) {
  await deleteDoc(doc(db, COL_MONTHLY, String(monthKey || "").trim()));
}
