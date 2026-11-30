/*
Nama Script: js/utils/format-utils.js
File Terkoneksi / Dipakai: Diimpor oleh js/services/content-service.js, js/ui/content-view.js, dan js/main.js.
Tujuan Script: Menyediakan utilitas sanitasi teks, format tanggal dd/mm/yyyy pada zona waktu Pacific/Auckland, dan format mata uang NZD.
*/

const TIMEZONE = "Pacific/Auckland";
const LOCALE = "en-NZ";

export function sanitizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .trim();
}

function toValidDate(input) {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  if (typeof input === "object" && typeof input.toDate === "function") {
    const d = input.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const str = String(input).trim();
  if (!str) return null;

  const isoDateOnly = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateOnly) {
    const d = new Date(Date.UTC(Number(isoDateOnly[1]), Number(isoDateOnly[2]) - 1, Number(isoDateOnly[3]), 12, 0, 0));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getAucklandIsoDate(input) {
  const dateObj = toValidDate(input);
  if (!dateObj) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(dateObj);
    const y = parts.find((p) => p.type === "year")?.value || "";
    const m = parts.find((p) => p.type === "month")?.value || "";
    const d = parts.find((p) => p.type === "day")?.value || "";
    return y && m && d ? `${y}-${m}-${d}` : "";
  } catch {
    return "";
  }
}

export function formatDateAuckland(input) {
  const dateObj = toValidDate(input);
  if (!dateObj) return "";
  try {
    const parts = new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).formatToParts(dateObj);
    const day = parts.find((p) => p.type === "day")?.value || "";
    const month = parts.find((p) => p.type === "month")?.value || "";
    const year = parts.find((p) => p.type === "year")?.value || "";
    return day && month && year ? `${day}/${month}/${year}` : "";
  } catch {
    return "";
  }
}

export function formatCurrencyNZD(amount) {
  const numeric = Number(amount);
  const safeAmount = Number.isFinite(numeric) ? numeric : 0;
  try {
    return new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: "NZD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(safeAmount);
  } catch {
    return `NZ$${safeAmount.toFixed(2)}`;
  }
}
