/**
 * Nama Script: js/services/public-portal-service.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui/public-portal-view.js; memakai js/firebase-config.js
 * Tujuan Script: Mengambil data koleksi publik dari Firestore dengan mempertahankan koneksi db dan mengembalikan detail error saat gagal.
 */

import { db } from "../firebase-config.js";
import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const PUBLIC_COLLECTIONS = [
  "monthly_themes",
  "weekly_insights",
  "dj_classes",
  "daily_reflections",
  "media_publications"
];

async function readCollectionWithStatus(colName) {
  try {
    const snap = await getDocs(collection(db, colName));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return { items, error: null };
  } catch (err) {
    const message = err?.message || String(err);
    // Catat kegagalan koleksi tertentu agar mudah dilacak di konsol tanpa menyembunyikan error
    console.warn(`[public-portal-service] Unable to read "${colName}":`, err);
    return { items: [], error: `${colName}: ${message}` };
  }
}

export async function fetchPublicPortalBundle() {
  try {
    const results = await Promise.all(
      PUBLIC_COLLECTIONS.map((colName) => readCollectionWithStatus(colName))
    );

    const [monthlyRes, weeklyRes, djRes, reflectionsRes, mediaRes] = results;
    const errors = results.map((entry) => entry.error).filter(Boolean);

    return {
      monthlyThemes: monthlyRes.items,
      weeklyInsights: weeklyRes.items,
      djClasses: djRes.items,
      dailyReflections: reflectionsRes.items,
      mediaItems: mediaRes.items,
      errors
    };
  } catch (err) {
    const message = err?.message || String(err);
    console.error("[public-portal-service] Failed to load public portal data:", err);
    return {
      monthlyThemes: [],
      weeklyInsights: [],
      djClasses: [],
      dailyReflections: [],
      mediaItems: [],
      errors: [message]
    };
  }
}
