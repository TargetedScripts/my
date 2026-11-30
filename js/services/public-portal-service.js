/**
 * Nama Script: js/services/public-portal-service.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui/public-portal-view.js; memakai js/firebase-config.js
 * Tujuan Script: Mengambil data koleksi publik (monthly_themes, weekly_insights, dj_classes, daily_reflections, media_publications) dari Firestore.
 */

import { db } from "../firebase-config.js";
import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

async function safeReadCollection(colName) {
  try {
    const snap = await getDocs(collection(db, colName));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn(`[public-portal-service] Unable to read "${colName}":`, err);
    return [];
  }
}

export async function fetchPublicPortalBundle() {
  try {
    const [monthlyThemes, weeklyInsights, djClasses, dailyReflections, mediaItems] = await Promise.all([
      safeReadCollection("monthly_themes"),
      safeReadCollection("weekly_insights"),
      safeReadCollection("dj_classes"),
      safeReadCollection("daily_reflections"),
      safeReadCollection("media_publications")
    ]);

    return {
      monthlyThemes,
      weeklyInsights,
      djClasses,
      dailyReflections,
      mediaItems
    };
  } catch (err) {
    console.error("[public-portal-service] Failed to load public portal data:", err);
    return {
      monthlyThemes: [],
      weeklyInsights: [],
      djClasses: [],
      dailyReflections: [],
      mediaItems: []
    };
  }
}
