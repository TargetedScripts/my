/**
 * Nama Script: js/portal/portal-care-attendance-service.js
 * File Terkoneksi / Dipakai: js/portal/portal-care-attendance-ui.js, js/portal/portal-helpers.js, js/firebase-config.js
 * Tujuan Script: Menangani aturan tanggal Pacific/Auckland (otomatis kunci hari Minggu berjalan bila hari ini Minggu), mengambil judul khotbah utama dari Media / Sunday Service Archive (sundayServices), hak akses, serta baca/simpan rekap kehadiran Minggu (termasuk adjustment +/-) ke Firestore.
 */

import { db } from "../firebase-config.js";
import { doc, getDoc, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAucklandTodayISO } from "../db-dj-class.js";
import { hasPortalPermission } from "./portal-helpers.js";

const NZ_TZ = "Pacific/Auckland";
const COLLECTION_NAME = "sunday_attendance";

export function isAucklandSundayISO(isoDate = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || "").trim());
  if (!m) return false;
  const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00+12:00`);
  if (Number.isNaN(dt.getTime())) return false;
  return new Intl.DateTimeFormat("en-NZ", { timeZone: NZ_TZ, weekday: "short" }).format(dt) === "Sun";
}

export function canEditSundayAttendance(profile) {
  return (
    hasPortalPermission(profile, "sunday_attendance") ||
    hasPortalPermission(profile, "care") ||
    hasPortalPermission(profile, "disciples")
  );
}

function extractArchiveTitle(item = {}) {
  return String(
    item?.sermon_title || item?.title || item?.message_title || item?.topic || ""
  ).trim();
}

export function findServiceTitleForDate(state = {}, serviceDate = "") {
  const target = String(serviceDate || "").trim();
  if (!target) return "";
  const archiveMatch = (state.sundayServices || []).find(
    (s) => String(s?.service_date || s?.date || "").trim() === target
  );
  const archiveTitle = extractArchiveTitle(archiveMatch);
  if (archiveTitle) return archiveTitle;

  const weekMatch = (state.weeks || []).find(
    (w) => String(w?.service_date || "").trim() === target
  );
  return extractArchiveTitle(weekMatch);
}

export function getSundayDateOptions(state = {}) {
  const todayISO = getAucklandTodayISO();
  const isTodaySun = isAucklandSundayISO(todayISO);
  if (isTodaySun) {
    const lockedTitle = findServiceTitleForDate(state, todayISO);
    return {
      isTodaySunday: true,
      lockedDate: todayISO,
      lockedTitle,
      options: [{ iso: todayISO, title: lockedTitle }]
    };
  }

  const map = new Map();
  (state.sundayServices || []).forEach((s) => {
    const iso = String(s?.service_date || s?.date || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && isAucklandSundayISO(iso)) {
      map.set(iso, extractArchiveTitle(s));
    }
  });
  (state.weeks || []).forEach((w) => {
    const iso = String(w?.service_date || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && isAucklandSundayISO(iso) && !map.has(iso)) {
      map.set(iso, extractArchiveTitle(w));
    }
  });

  if (!map.size) {
    const base = new Date(`${todayISO}T12:00:00+12:00`);
    for (let i = -30; i <= 30; i++) {
      const cand = new Date(base.getTime() + i * 86400000);
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: NZ_TZ,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(cand);
      if (isAucklandSundayISO(parts)) map.set(parts, findServiceTitleForDate(state, parts));
    }
  }

  const options = Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([iso, title]) => ({ iso, title: title || findServiceTitleForDate(state, iso) }));

  return { isTodaySunday: false, lockedDate: "", lockedTitle: "", options };
}

export async function loadSundayAttendanceRecord(serviceDate = "") {
  const iso = String(serviceDate || "").trim();
  if (!iso) return { presentIds: [], visitors: 0, kids: 0, adjustment: 0, notes: "" };
  const snap = await getDoc(doc(db, COLLECTION_NAME, iso)).catch(() => null);
  if (!snap || !snap.exists()) return { presentIds: [], visitors: 0, kids: 0, adjustment: 0, notes: "" };
  const data = snap.data() || {};
  return {
    presentIds: Array.isArray(data.present_ids) ? data.present_ids.map(String) : [],
    visitors: Math.max(0, Number(data.visitors) || 0),
    kids: Math.max(0, Number(data.kids) || 0),
    adjustment: Math.trunc(Number(data.adjustment) || 0),
    notes: String(data.notes || "")
  };
}

export async function saveSundayAttendanceRecord(payload = {}) {
  const iso = String(payload.serviceDate || "").trim();
  if (!iso) throw new Error("Service date is required.");
  const presentIds = Array.from(new Set((payload.presentIds || []).map(String).filter(Boolean)));
  const visitors = Math.max(0, Number(payload.visitors) || 0);
  const kids = Math.max(0, Number(payload.kids) || 0);
  const adjustment = Math.trunc(Number(payload.adjustment) || 0);
  const membersCount = presentIds.length;
  const total = Math.max(0, membersCount + visitors + kids + adjustment);
  await setDoc(
    doc(db, COLLECTION_NAME, iso),
    {
      service_date: iso,
      service_title: String(payload.serviceTitle || "").trim(),
      present_ids: presentIds,
      members_count: membersCount,
      visitors,
      kids,
      adjustment,
      total,
      notes: String(payload.notes || "").trim(),
      updated_by: String(payload.updatedBy || "").trim(),
      updated_at: serverTimestamp()
    },
    { merge: true }
  );
  return { presentIds, membersCount, visitors, kids, adjustment, total };
}
