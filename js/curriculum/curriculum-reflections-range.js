/**
 * Nama Script: js/curriculum/curriculum-reflections-range.js
 * File Terkoneksi / Dipakai: ./curriculum-reflections.js, ./curriculum-reflections-events.js
 * Tujuan Script: Menghitung rentang tanggal custom dan preset Senin-Minggu berikutnya (7 hari)
 *                berdasarkan zona waktu Pacific/Auckland untuk kebutuhan newsletter mingguan.
 */

const NZ_TZ = "Pacific/Auckland";

function formatPartsToIso(dateObj) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: NZ_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(dateObj);
  const y = parts.find((p) => p.type === "year")?.value || "";
  const m = parts.find((p) => p.type === "month")?.value || "";
  const d = parts.find((p) => p.type === "day")?.value || "";
  return y && m && d ? `${y}-${m}-${d}` : "";
}

/**
 * Menghitung rentang 7 hari mulai hari Senin berikutnya (Pacific/Auckland).
 * Contoh: Kamis 17/12/2026 -> Senin 21/12/2026 s/d Minggu 27/12/2026.
 */
export function getNextWeekMonToSunRange() {
  const nzNow = new Date(new Date().toLocaleString("en-US", { timeZone: NZ_TZ }));
  const day = nzNow.getDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  const daysUntilNextMonday = day === 0 ? 1 : 8 - day;
  const startDt = new Date(nzNow);
  startDt.setDate(nzNow.getDate() + daysUntilNextMonday);
  const endDt = new Date(startDt);
  endDt.setDate(startDt.getDate() + 6);
  return {
    startIso: formatPartsToIso(startDt),
    endIso: formatPartsToIso(endDt)
  };
}

export function isIsoInRange(isoDate = "", startIso = "", endIso = "") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  if (startIso && isoDate < startIso) return false;
  if (endIso && isoDate > endIso) return false;
  return true;
}
