// Nama Script: js/services/media-publications-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/services/my-portal-access.js, dan js/utils/format-utils.js; dipakai oleh sub-tab Media & Services di My Portal.
// Tujuan Script: Memuat, membuat draf, menyinkronkan pembicara roster, dan menyimpan data The Monthly Compass serta The Annual Anchor ke Firestore dengan pengecekan izin peran.

import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../config/firebase-config.js";
import { canManageMyPortalSubtab } from "./my-portal-access.js";
import { cleanText, formatDateAuckland } from "../utils/format-utils.js";

const MODULE_TAG = "[media-publications-service]";
const MONTH_LABELS = Object.freeze({
  "01": "January", "02": "February", "03": "March", "04": "April",
  "05": "May", "06": "June", "07": "July", "08": "August",
  "09": "September", "10": "October", "11": "November", "12": "December"
});

export async function fetchRosterSpeakerMap() {
  const speakerMap = {};
  for (const colName of ["rosters", "sunday_rosters", "roster_assignments"]) {
    try {
      const snap = await getDocs(collection(db, colName));
      snap.forEach((docSnap) => {
        const d = docSnap.data() || {};
        const dateKey = cleanText(d.serviceDate || d.date || docSnap.id || "");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
        const slotMatch = Array.isArray(d.slots)
          ? d.slots.find((s) => /speaker|preacher|khotbah/i.test(cleanText(s.role || s.roleName || "")))
          : null;
        const speaker = cleanText(
          d.speaker || d.preacher || d.speakerName || d.preacherName ||
          d.assignments?.speaker || d.assignments?.preacher ||
          slotMatch?.assigneeName || slotMatch?.memberName || ""
        );
        if (speaker && !speakerMap[dateKey]) speakerMap[dateKey] = speaker;
      });
    } catch (err) {
      console.warn(`${MODULE_TAG} Skipped roster collection ${colName}:`, err?.message || err);
    }
  }
  return speakerMap;
}

export async function loadCurriculumSourceForMedia() {
  try {
    const [mSnap, wSnap] = await Promise.all([
      getDocs(collection(db, "monthly_themes")),
      getDocs(collection(db, "weekly_insights"))
    ]);
    return {
      ok: true,
      monthlyThemes: mSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      weeklyInsights: wSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
    };
  } catch (err) {
    console.error(`${MODULE_TAG} Failed to load curriculum sources:`, err);
    return { ok: false, monthlyThemes: [], weeklyInsights: [], error: err.message || "Failed to load curriculum." };
  }
}

export function buildMonthlyCompassDraft(monthKey, monthDoc = {}, weeklyDocs = [], speakerMap = {}) {
  const [yr, mm] = cleanText(monthKey).split("-");
  const monthLabel = `${MONTH_LABELS[mm] || mm || monthKey} ${yr || ""}`.trim();
  const themeTitle = cleanText(monthDoc?.title || `${monthLabel} Theme`);
  const focusText = cleanText(monthDoc?.subtitle || monthDoc?.focus || monthDoc?.topic || "");
  const synopsis = cleanText(monthDoc?.synopsis || "");

  const intro = synopsis
    ? `This ${monthLabel}, we enter "${themeTitle}"${focusText ? ` (${focusText})` : ""}. ${synopsis}`
    : `This ${monthLabel}, we focus on "${themeTitle}"${focusText ? ` — ${focusText}` : ""}. Stay rooted in God's Word and responsive to His Spirit.`;

  const weeks = [...weeklyDocs]
    .sort((a, b) => cleanText(a.serviceDate || a.date || a.id).localeCompare(cleanText(b.serviceDate || b.date || b.id)))
    .map((w, idx) => {
      const isoDate = cleanText(w.serviceDate || w.date || w.id || "");
      const rosterSpeaker = isoDate && speakerMap[isoDate] ? speakerMap[isoDate] : "";
      const guidelineSpeaker = cleanText(w.speakerGuideline || w.speaker || "");
      const speaker = rosterSpeaker || guidelineSpeaker || "TBA";
      const speakerSource = rosterSpeaker ? "roster" : (guidelineSpeaker ? "guideline" : "manual");
      const rawNote = cleanText(w.winningPoint || w.connectionToMonthlyTheme || w.flowPosition || "");
      return {
        date: isoDate,
        dateDisplay: /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? formatDateAuckland(isoDate) : "",
        weekLabel: cleanText(w.weekLabel || `Week ${idx + 1}`),
        title: cleanText(w.title || `Sunday Message ${idx + 1}`),
        speaker,
        speakerSource,
        narrative: rawNote || `Weekly focus on "${cleanText(w.title || `Week ${idx + 1}`)}" aligned with ${themeTitle}.`
      };
    });

  return {
    monthKey,
    year: yr || "",
    monthThemeTitle: themeTitle,
    greeting: "Shalom,",
    intro,
    weeks,
    reflection: `May ${monthLabel} draw us closer to God's promise and purpose through "${themeTitle}".`,
    closing: "God bless you richly.",
    published: true
  };
}

export function buildAnnualAnchorDraft(yearStr, monthlyDocs = []) {
  const yr = cleanText(yearStr);
  const is2026 = yr === "2026";
  const is2027 = yr === "2027";
  const months = Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, "0");
    const monthKey = `${yr}-${mm}`;
    const found = monthlyDocs.find((d) => cleanText(d.monthKey || d.month_key || d.id) === monthKey) || {};
    return {
      monthNumber: idx + 1,
      monthKey,
      monthName: MONTH_LABELS[mm] || `Month ${idx + 1}`,
      theme: cleanText(found.title || found.theme || `${MONTH_LABELS[mm]} ${yr}`),
      focus: cleanText(found.focus || found.topic || found.pillar || "Alignment"),
      reading: cleanText(found.passages || found.scripture || found.reading || "Scripture"),
      summary: cleanText(found.narrative || found.synopsis || found.subtitle || "")
    };
  });

  return {
    year: yr,
    annualTitle: is2026
      ? "THE ANNUAL ANCHOR 2026 - ALIGN IN PROMISE"
      : is2027
        ? "THE ANNUAL ANCHOR 2027 - ALIGN IN PURPOSE"
        : `THE ANNUAL ANCHOR ${yr}`,
    subtitle: is2026
      ? "Aligning Life in God's Promise, Restoration & Faithfulness (Genesis)"
      : is2027
        ? "Aligning Steps in Calling, Obedience & Presence (Exodus)"
        : `IFGF Palmerston North ${yr} Spiritual Roadmap`,
    prologue: `Annual spiritual compass for IFGF Palmerston North in ${yr}.`,
    greeting: "Shalom,",
    welcome: `Welcome to The Annual Anchor ${yr}.`,
    months,
    annualReflection: `Walking faithfully through ${yr} anchored in Christ.`,
    closing: "God bless you richly.",
    published: true
  };
}

export async function loadMonthlyCompassDoc(monthKey) {
  const key = cleanText(monthKey);
  if (!key) return { ok: false, error: "Month key is required." };
  try {
    const snap = await getDoc(doc(db, "monthly_compass", key));
    return { ok: true, exists: snap.exists(), data: snap.exists() ? { monthKey: key, ...snap.data() } : null };
  } catch (err) {
    console.error(`${MODULE_TAG} Failed to load monthly_compass/${key}:`, err);
    return { ok: false, error: err.message || "Failed to load Monthly Compass." };
  }
}

export async function saveMonthlyCompassDoc(authState, monthKey, payload = {}) {
  if (!canManageMyPortalSubtab(authState, "media-services")) {
    console.warn(`${MODULE_TAG} Unauthorized save attempt on monthly_compass/${monthKey}.`);
    return { ok: false, error: "You do not have permission to publish Monthly Compass." };
  }
  const key = cleanText(monthKey);
  if (!key) return { ok: false, error: "Month key is required." };
  try {
    await setDoc(doc(db, "monthly_compass", key), { ...payload, monthKey: key, updatedAt: serverTimestamp() }, { merge: true });
    return { ok: true };
  } catch (err) {
    console.error(`${MODULE_TAG} Failed to save monthly_compass/${key}:`, err);
    return { ok: false, error: err.message || "Failed to save Monthly Compass." };
  }
}

export async function loadAnnualAnchorDoc(yearStr) {
  const yr = cleanText(yearStr);
  if (!yr) return { ok: false, error: "Year is required." };
  try {
    const snap = await getDoc(doc(db, "annual_anchors", yr));
    return { ok: true, exists: snap.exists(), data: snap.exists() ? { year: yr, ...snap.data() } : null };
  } catch (err) {
    console.error(`${MODULE_TAG} Failed to load annual_anchors/${yr}:`, err);
    return { ok: false, error: err.message || "Failed to load Annual Anchor." };
  }
}

export async function saveAnnualAnchorDoc(authState, yearStr, payload = {}) {
  if (!canManageMyPortalSubtab(authState, "media-services")) {
    console.warn(`${MODULE_TAG} Unauthorized save attempt on annual_anchors/${yearStr}.`);
    return { ok: false, error: "You do not have permission to publish Annual Anchor." };
  }
  const yr = cleanText(yearStr);
  if (!yr) return { ok: false, error: "Year is required." };
  try {
    await setDoc(doc(db, "annual_anchors", yr), { ...payload, year: yr, updatedAt: serverTimestamp() }, { merge: true });
    return { ok: true };
  } catch (err) {
    console.error(`${MODULE_TAG} Failed to save annual_anchors/${yr}:`, err);
    return { ok: false, error: err.message || "Failed to save Annual Anchor." };
  }
}
