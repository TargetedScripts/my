/**
 * Nama Script: js/utils/format-helpers.js
 * File Terkoneksi / Dipakai: Diimpor oleh modul js/ui/*, js/services/*, dan js/main.js
 * Tujuan Script: Utilitas murni format tanggal (dd/mm/yyyy), zona waktu Pacific/Auckland, dan mata uang NZD.
 */

export const DEFAULT_TIMEZONE = "Pacific/Auckland";
export const DEFAULT_CURRENCY = "NZD";

/**
 * Mengubah nilai tanggal (Date, Firestore Timestamp, ISO YYYY-MM-DD, atau string)
 * menjadi objek Date yang valid, atau null bila tidak valid.
 */
export function parseSafeDate(value) {
  if (!value) return null;

  // Mendukung objek Firestore Timestamp yang memiliki metode toDate()
  if (typeof value === "object" && typeof value.toDate === "function") {
    const parsed = value.toDate();
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;

    // Hindari pergeseran zona waktu pada format tanggal murni YYYY-MM-DD
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]) - 1;
      const day = Number(isoMatch[3]);
      const localDate = new Date(Date.UTC(year, month, day, 12, 0, 0));
      return Number.isNaN(localDate.getTime()) ? null : localDate;
    }

    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

/**
 * Memformat tanggal ke dd/mm/yyyy menggunakan zona waktu Pacific/Auckland.
 */
export function formatDateAuckland(value, fallback = "-") {
  const dateObj = parseSafeDate(value);
  if (!dateObj) return fallback;

  try {
    const parts = new Intl.DateTimeFormat("en-NZ", {
      timeZone: DEFAULT_TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).formatToParts(dateObj);

    const day = parts.find((part) => part.type === "day")?.value || "";
    const month = parts.find((part) => part.type === "month")?.value || "";
    const year = parts.find((part) => part.type === "year")?.value || "";

    if (!day || !month || !year) return fallback;
    return `${day}/${month}/${year}`;
  } catch (err) {
    console.warn("[format-helpers] Failed to format date in Pacific/Auckland:", err);
    return fallback;
  }
}

/**
 * Mengembalikan kunci tanggal ISO (YYYY-MM-DD) dalam zona waktu Pacific/Auckland
 * untuk penyimpanan atau pengurutan yang konsisten.
 */
export function toIsoDateAuckland(value) {
  const dateObj = parseSafeDate(value);
  if (!dateObj) return "";

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: DEFAULT_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(dateObj);

    const year = parts.find((part) => part.type === "year")?.value || "";
    const month = parts.find((part) => part.type === "month")?.value || "";
    const day = parts.find((part) => part.type === "day")?.value || "";

    return year && month && day ? `${year}-${month}-${day}` : "";
  } catch (err) {
    console.warn("[format-helpers] Failed to convert date to ISO:", err);
    return "";
  }
}

/**
 * Membandingkan dua nilai tanggal secara aman untuk array.sort().
 */
export function compareDatesAsc(a, b) {
  const dateA = parseSafeDate(a);
  const dateB = parseSafeDate(b);
  const timeA = dateA ? dateA.getTime() : Number.MAX_SAFE_INTEGER;
  const timeB = dateB ? dateB.getTime() : Number.MAX_SAFE_INTEGER;
  return timeA - timeB;
}

/**
 * Memformat angka nominal menjadi string mata uang NZD (contoh: NZ$150.00).
 */
export function formatCurrencyNZD(amount, fallback = "NZ$0.00") {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return fallback;

  try {
    return new Intl.NumberFormat("en-NZ", {
      style: "currency",
      currency: DEFAULT_CURRENCY,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numeric);
  } catch (err) {
    console.warn("[format-helpers] Failed to format NZD currency:", err);
    return `NZ$${numeric.toFixed(2)}`;
  }
}

/**
 * Melakukan escape karakter HTML agar aman saat menyusun template string UI.
 */
export function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
