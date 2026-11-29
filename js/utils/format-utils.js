// Nama Script: Utilitas Format Tanggal, Zona Waktu Auckland, Mata Uang NZD, dan String
// File Terkoneksi / Dipakai: Dipakai oleh modul state (js/state/*), UI (js/ui/*), dan entry point (js/main.js).
// Tujuan Script: Menyediakan fungsi helper murni untuk memformat tanggal ke dd/mm/yyyy berbasis Pacific/Auckland, mata uang NZD, serta sanitasi/validasi nilai dasar tanpa manipulasi DOM atau I/O eksternal.

const MODULE_TAG = "[format-utils]";
export const DEFAULT_TIMEZONE = "Pacific/Auckland";
export const DEFAULT_LOCALE = "en-NZ";
export const DEFAULT_CURRENCY = "NZD";

function toValidDate(value) {
  if (!value && value !== 0) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "object" && typeof value.toDate === "function") {
    const converted = value.toDate();
    return converted instanceof Date && !Number.isNaN(converted.getTime()) ? converted : null;
  }
  if (typeof value === "number") {
    const numDate = new Date(value);
    return Number.isNaN(numDate.getTime()) ? null : numDate;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (isoDateOnly) {
      const utcNoon = new Date(Date.UTC(Number(isoDateOnly[1]), Number(isoDateOnly[2]) - 1, Number(isoDateOnly[3]), 12, 0, 0));
      return Number.isNaN(utcNoon.getTime()) ? null : utcNoon;
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function formatDateAuckland(value, fallback = "-") {
  const dateObj = toValidDate(value);
  if (!dateObj) {
    if (value !== undefined && value !== null && value !== "") {
      console.warn(`${MODULE_TAG} Unrecognized date value, returning fallback:`, value);
    }
    return fallback;
  }
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: DEFAULT_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  return formatter.format(dateObj);
}

export function formatDateTimeAuckland(value, fallback = "-") {
  const dateObj = toValidDate(value);
  if (!dateObj) return fallback;
  const datePart = formatDateAuckland(dateObj, fallback);
  if (datePart === fallback) return fallback;
  const timePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: DEFAULT_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(dateObj);
  return `${datePart} ${timePart}`;
}

export function getAucklandIsoDate(value = new Date()) {
  const dateObj = toValidDate(value) || new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  return formatter.format(dateObj);
}

export function parseDisplayDateToIso(ddMmYyyy) {
  if (typeof ddMmYyyy !== "string") return null;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(ddMmYyyy.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const checkDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() !== month - 1 ||
    checkDate.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function formatCurrencyNZD(amount, fallback = "NZ$0.00") {
  const numeric = typeof amount === "number" ? amount : Number(String(amount ?? "").replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(numeric)) {
    if (amount !== undefined && amount !== null && amount !== "") {
      console.warn(`${MODULE_TAG} Invalid NZD currency value, returning fallback:`, amount);
    }
    return fallback;
  }
  return new Intl.NumberFormat(DEFAULT_LOCALE, {
    style: "currency",
    currency: DEFAULT_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(numeric);
}

export function sanitizeText(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
}

export function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function normalizeHashtags(input) {
  const rawList = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(/[\s,]+/)
      : [];
  const cleaned = rawList
    .map((item) => String(item).trim().replace(/^#+/, "").toLowerCase())
    .filter((tag) => tag.length > 0)
    .map((tag) => `#${tag}`);
  return [...new Set(cleaned)];
}
