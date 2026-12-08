/**
 * Nama Script: js/content/annual-anchor-monthly-sync.js
 * File Terkoneksi / Dipakai: ../firebase-config.js, ../media-publications-tab.js
 * Tujuan Script: Menyinkronkan data 12-Month Pathway secara dua arah antara koleksi monthly_themes dan annual_anchors.
 */

import { db } from "../firebase-config.js";
import { collection, doc, getDocs, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL_MONTHLY = "monthly_themes";

export async function fetchMonthlyThemesMap() {
  const map = new Map();
  const snap = await getDocs(collection(db, COL_MONTHLY));
  snap.forEach(d => {
    const raw = d.data() || {};
    const key = String(raw.month_key || raw.monthKey || d.id || "").trim();
    if (/^\d{4}-\d{2}$/.test(key)) map.set(key, { id: d.id, month_key: key, ...raw });
  });
  return map;
}

export function mergeMonthsWithCurriculum(baseMonths = [], yearStr = "", monthlyMap = new Map(), monthNames = {}) {
  const yr = String(yearStr || "").trim();
  return Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, "0");
    const monthKey = `${yr}-${mm}`;
    const fb = baseMonths[idx] || {};
    const mDoc = monthlyMap.get(monthKey);
    if (!mDoc) {
      return {
        monthNumber: idx + 1, monthKey,
        monthName: fb.monthName || monthNames[mm] || `Bulan ${idx + 1}`,
        theme: fb.theme || `Tema ${monthNames[mm] || `Bulan ${idx + 1}`} ${yr}`,
        focus: fb.focus || "Alignment", reading: fb.reading || "Firman Tuhan", summary: fb.summary || ""
      };
    }
    return {
      monthNumber: idx + 1, monthKey,
      monthName: String(mDoc.month_name || fb.monthName || monthNames[mm] || `Bulan ${idx + 1}`).trim(),
      theme: String(mDoc.title ?? mDoc.theme ?? fb.theme ?? "").trim(),
      focus: String(mDoc.topic ?? mDoc.pillar ?? mDoc.focus ?? fb.focus ?? "").trim(),
      reading: String(mDoc.passages ?? mDoc.scripture ?? mDoc.reading ?? fb.reading ?? "").trim(),
      summary: String(mDoc.subtitle ?? mDoc.synopsis ?? mDoc.narrative ?? fb.summary ?? "").trim()
    };
  });
}

export async function syncMonthsToMonthlyThemes(months = [], monthlyMap = new Map()) {
  const tasks = (months || [])
    .filter(m => /^\d{4}-\d{2}$/.test(String(m.monthKey || "").trim()))
    .map(m => {
      const key = String(m.monthKey).trim();
      const prev = monthlyMap.get(key) || {};
      const payload = {
        month_key: key,
        title: String(m.theme || "").trim(),
        topic: String(m.focus || "").trim(),
        passages: String(m.reading || "").trim(),
        subtitle: String(m.summary || "").trim(),
        updated_at: serverTimestamp()
      };
      if (!prev.month_name && m.monthName) payload.month_name = String(m.monthName).trim();
      monthlyMap.set(key, { ...prev, ...payload });
      return setDoc(doc(db, COL_MONTHLY, key), payload, { merge: true });
    });
  await Promise.all(tasks);
}
