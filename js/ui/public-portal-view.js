/**
 * Nama Script: js/ui/public-portal-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai js/ui/public-portal-fallback.js
 * Tujuan Script: Merender Church Portal dari data cadangan lokal tanpa koneksi Firestore (zona waktu Pacific/Auckland, format tanggal dd/mm/yyyy).
 */

import { renderFallbackChurchPortal } from "./public-portal-fallback.js";

function getAucklandTodayDdMmYyyy() {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Pacific/Auckland",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).formatToParts(new Date());
    const day = parts.find((p) => p.type === "day")?.value || "30";
    const month = parts.find((p) => p.type === "month")?.value || "11";
    const year = parts.find((p) => p.type === "year")?.value || "2026";
    return `${day}/${month}/${year}`;
  } catch (err) {
    console.warn("[public-portal-view] Auckland date fallback error:", err);
    return "30/11/2026";
  }
}

export async function renderPublicPortal() {
  try {
    // Koneksi Firestore diputus sementara; render langsung dari data cadangan lokal
    renderFallbackChurchPortal();
    const todayAuckland = getAucklandTodayDdMmYyyy();
    console.info("[public-portal-view] Church Portal rendered (offline/fallback mode, Auckland date:", `${todayAuckland})`);
  } catch (err) {
    console.error("[public-portal-view] Failed to render Church Portal:", err);
  }
}
