/**
 * Nama Script: js/content/annual-anchor-monthly-sync.js
 * File Terkoneksi / Dipakai: js/media-publications-tab.js, ../firebase-config.js
 * Tujuan Script: Menyinkronkan data 12-Month Pathway antara koleksi Firestore monthly_themes dan The Annual Anchor (annual_anchors) secara dua arah.
 */

import { db } from "../firebase-config.js";
import { collection, doc, getDocs, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COLLECTION_MONTHLY = "monthly_themes";

export async function fetchMonthlyThemesMap() {
  const map = new Map();
  const snap = await getDocs(collection(db, COLLECTION_MONTHLY));
  snap.forEach(docSnap => {
    const data = docSnap.data() || {};
    const key = String(data.month_key || data.monthKey || docSnap.id || "").trim();
    if (/^\d{4}-\d{2}$/.test(key)) {
      map.set(key, { id: docSnap.id, month_key: key, ...data });
    }
  });
  return map;
}

export function mergeMonthsWithCurriculum(baseMonths = [], yearStr = "", monthlyMap = new Map(), monthNames = {}) {
  const yr = String(yearStr || "").trim();
  return Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, "0");
    const monthKey = `${yr}-${mm}`;
    const fallback = baseMonths[idx] || {};
    const docData = monthlyMap.get(monthKey);

    if (!docData) {
      return {
        monthNumber: idx + 1,
        monthKey,
        monthName: fallback.monthName || monthNames[mm] || `Bulan ${idx + 1}`,
        theme: fallback.theme || `Tema ${monthNames[mm] || `Bulan ${idx + 1}`} ${yr}`,
        focus: fallback.focus || "Alignment",
        reading: fallback.reading || "Firman Tuhan",
        summary: fallback.summary || ""
      };
    }

    const theme = String(docData.title ?? docData.theme ?? fallback.theme ?? "").trim();
    const focus = String(docData.topic ?? docData.pillar ?? docData.focus ?? fallback.focus ?? "").trim();
    const reading = String(docData.passages ?? docData.scripture ?? docData.reading ?? fallback.reading ?? "").trim();
    const summary = String(docData.subtitle ?? docData.synopsis ?? docData.narrative ?? fallback.summary ?? "").trim();

    return {
      monthNumber: idx + 1,
      monthKey,
      monthName: String(docData.month_name || fallback.monthName || monthNames[mm] || `Bulan ${idx + 1}`).trim(),
      theme,
      focus,
      reading,
      summary
    };
  });
}

export async function syncMonthsToMonthlyThemes(months = [], monthlyMap = new Map()) {
  const writes = (months || [])
    .filter(m => /^\d{4}-\d{2}$/.test(String(m.monthKey || "").trim()))
    .map(m => {
      const key = String(m.monthKey).trim();
      const existing = monthlyMap.get(key) || {};
      const payload = {
        month_key: key,
        title: String(m.theme || "").trim(),
        topic: String(m.focus || "").trim(),
        passages: String(m.reading || "").trim(),
        subtitle: String(m.summary || "").trim(),
        updated_at: serverTimestamp()
      };
      if (!existing.month_name && m.monthName) payload.month_name = String(m.monthName).trim();
      if (!existing.phase && existing.phase !== "") {
        // Pertahankan field lain yang sudah ada di dokumen monthly_themes
      }
      monthlyMap.set(key, { ...existing, ...payload });
      return setDoc(doc(db, COLLECTION_MONTHLY, key), payload, { merge: true });
    });

  await Promise.all(writes);
}
