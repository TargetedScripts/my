/**
 * Nama Script: js/curriculum/curriculum-reflections-range.js
 * File Terkoneksi / Dipakai: ./curriculum-reflections.js, ./curriculum-reflections-events.js
 * Tujuan Script: Menghitung preset rentang 7 hari (Senin-Minggu berikutnya di zona waktu Pacific/Auckland)
 *                serta memvalidasi rentang tanggal custom untuk kebutuhan newsletter mingguan.
 */

const NZ_TZ = "Pacific/Auckland";

function formatDateToAucklandIso(dateObj) {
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
 * @returns {{ startIso: string, endIso: string }}
 */
export function getNextWeekMonToSunRange() {
  const nzNow = new Date(new Date().toLocaleString("en-US", { timeZone: NZ_TZ }));
  const dayOfWeek = nzNow.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const daysUntilNextMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  const startDt = new Date(nzNow);
  startDt.setDate(nzNow.getDate() + daysUntilNextMonday);
  const endDt = new Date(startDt);
  endDt.setDate(startDt.getDate() + 6);
  return {
    startIso: formatDateToAucklandIso(startDt),
    endIso: formatDateToAucklandIso(endDt)
  };
}

/**
 * Mengecek apakah tanggal ISO berada dalam rentang startIso..endIso (inklusif).
 * @param {string} isoDate
 * @param {string} startIso
 * @param {string} endIso
 * @returns {boolean}
 */
export function isIsoInCustomRange(isoDate = "", startIso = "", endIso = "") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  if (startIso && isoDate < startIso) return false;
  if (endIso && isoDate > endIso) return false;
  return true;
}
