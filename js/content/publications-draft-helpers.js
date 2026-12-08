/**
 * Nama Script: js/content/publications-draft-helpers.js
 * File Terkoneksi / Dipakai: ../firebase-config.js, ../media-publications-tab.js
 * Tujuan Script: Menyediakan helper DOM/format, generator draf The Annual Anchor & The Monthly Compass, dan pembacaan pembicara roster.
 */

import { db } from "../firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const MONTH_NAMES_ID = {
  "01": "Januari", "02": "Februari", "03": "Maret", "04": "April",
  "05": "Mei", "06": "Juni", "07": "Juli", "08": "Agustus",
  "09": "September", "10": "Oktober", "11": "November", "12": "Desember"
};

const MONTH_SHORT = {
  "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "Mei", "06": "Jun",
  "07": "Jul", "08": "Agu", "09": "Sep", "10": "Okt", "11": "Nov", "12": "Des"
};

export const esc = (v = "") => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export const setVal = (el, v = "") => { if (el) el.value = v; };
export function showEl(el, visible) {
  if (!el) return;
  el.classList.toggle("hidden", !visible);
  el.style.display = visible ? "block" : "none";
}

function fmtShortDate(d = "") {
  const p = String(d).split("-");
  return p.length === 3 ? `${Number(p[2])} ${MONTH_SHORT[p[1]] || p[1]}` : d;
}

function yearMeta(yr, docs) {
  if (yr === "2026") return { annualTitle: "THE ANNUAL ANCHOR 2026 - ALIGN IN PROMISE", subtitle: "Menyelaraskan Hidup dalam Janji, Pemulihan, dan Kesetiaan Tuhan", bookOrSeries: "Kitab Kejadian", focusLabel: "ALIGN IN PROMISE" };
  if (yr === "2027") return { annualTitle: "THE ANNUAL ANCHOR 2027 - ALIGN IN PURPOSE", subtitle: "Menyelaraskan Langkah dalam Panggilan, Ketaatan, dan Hadirat Tuhan", bookOrSeries: "Kitab Keluaran", focusLabel: "ALIGN IN PURPOSE" };
  const first = docs[0] || {};
  const bookOrSeries = (first.phase || first.book || `Perjalanan Firman Tuhan ${yr}`).trim();
  const focusLabel = (first.topic || `ALIGN IN FAITH ${yr}`).trim().toUpperCase();
  return { annualTitle: `THE ANNUAL ANCHOR ${yr} - ${focusLabel}`, subtitle: `Menyelaraskan Langkah, Iman, dan Panggilan Tuhan Sepanjang Tahun ${yr}`, bookOrSeries, focusLabel };
}

export function generateAnnualAnchorDraft(yearStr, monthlyDocs) {
  const yr = String(yearStr);
  const sorted = [...monthlyDocs].sort((a, b) => String(a.monthKey || a.month_key || "").localeCompare(String(b.monthKey || b.month_key || "")));
  const meta = yearMeta(yr, sorted);
  const firstM = sorted[0] || { title: "Awal yang Teguh" };
  const lastM = sorted[sorted.length - 1] || { title: "Buah Kesetiaan" };

  const prologue = yr === "2026"
    ? `Setiap tahun membawa musim, tantangan, dan pergumulannya sendiri. Di tengah dunia yang terus berubah, jemaat IFGF Palmerston North memerlukan jangkar yang kokoh melalui ${meta.bookOrSeries}—mengingatkan bahwa janji Allah tidak pernah berubah dan kesetiaan-Nya selalu menopang umat-Nya.`
    : yr === "2027"
    ? `Setelah menelusuri bagaimana Allah meneguhkan janji-Nya sepanjang Kitab Kejadian, The Annual Anchor 2027 mengajak kita melangkah lebih jauh ke dalam ${meta.bookOrSeries}. Melalui tiga fase utama—SEE, WALK, dan DWELL—tahun ${yr} dirancang untuk membentuk kepekaan mata rohani, ketekunan melangkah dalam iman, serta kerinduan untuk hidup senantiasa dalam hadirat Tuhan.`
    : `Tahun ${yr} membuka lembaran baru dengan arah yang jelas: hidup yang selaras dengan kehendak dan tujuan Allah. Melalui ${meta.bookOrSeries}, perjalanan 12 bulan di tahun ${yr} menuntun kita bertumbuh dari "${firstM.title || "Awal"}" hingga "${lastM.title || "Akhir"}" dengan hati yang tertambat pada Allah.`;

  const welcome = yr === "2027"
    ? `Selamat datang di The Annual Anchor 2027. Sepanjang tahun ini, kita mendalami ${meta.bookOrSeries} dengan fokus ${meta.focusLabel}: mengenali bagaimana Allah melihat, memanggil, menuntun, dan berdiam di tengah umat-Nya.`
    : `Selamat datang di The Annual Anchor ${yr}. Sepanjang tahun ini, kita mendalami ${meta.bookOrSeries} dengan fokus ${meta.focusLabel} agar setiap langkah pelayanan, keluarga, dan pekerjaan kita selaras dengan rencana Tuhan.`;

  const months = Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, "0");
    const monthKey = `${yr}-${mm}`;
    const monthName = MONTH_NAMES_ID[mm] || `Bulan ${idx + 1}`;
    const found = sorted.find(d => String(d.monthKey || d.month_key || d.id || "") === monthKey) || {};
    const theme = String(found.title || found.theme || `Tema ${monthName} ${yr}`).trim();
    const focus = String(found.topic || found.pillar || found.focus || "Alignment").trim();
    const reading = String(found.passages || found.scripture || found.reading || "Firman Tuhan").trim();
    const rawSum = String(found.subtitle || found.synopsis || found.narrative || "").trim();
    const summary = rawSum ? rawSum.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 2).join(" ") : `Fokus bulan ${monthName} mengarahkan kita pada "${theme}" melalui ${reading}.`;
    return { monthNumber: idx + 1, monthKey, monthName, theme, focus, reading, summary };
  });

  const annualReflection = yr === "2027"
    ? `Tujuan Allah bagi kita bukan sekadar melepaskan kita dari tekanan, melainkan membawa kita masuk ke dalam persekutuan yang hidup dengan-Nya dan mengutus kita menjadi berkat. Di sepanjang perjalanan 2027, di dalam Kristus Allah melihat pergumulan kita, menebus hidup kita, dan berdiam di tengah kita.`
    : `Sepanjang tahun ${yr}, Tuhan tidak pernah meninggalkan umat-Nya berjalan sendirian. Setiap musim membentuk karakter dan meneguhkan iman kita di dalam Kristus agar tetap berakar dalam firman-Nya dan menjadi berkat.`;

  return { year: yr, annualTitle: meta.annualTitle, subtitle: meta.subtitle, prologue, greeting: "Shalom,", welcome, months, annualReflection, closing: "Kiranya Tuhan Yesus memberkati.", published: true };
}

function weekNarrative(week, monthDoc, idx) {
  const title = (week.title || `Pesan Minggu ${idx + 1}`).trim();
  const winning = (week.winningPoint || week.winning_point || "").trim();
  const conn = (week.connectionToMonthlyTheme || week.connection_to_monthly || "").trim();
  if (winning) {
    const wPart = winning.split(/(?<=[.!?])\s+/).slice(0, 3).join(" ");
    return conn ? `${conn.split(/(?<=[.!?])\s+/).slice(0, 1).join(" ")} ${wPart}` : wPart;
  }
  const focus = (week.monthlyFocus || monthDoc?.subtitle || monthDoc?.focus || "").trim();
  return `Melalui "${title}"${focus ? ` (${focus})` : ""}, Tuhan menuntun kita untuk tetap percaya, melangkah selaras dengan firman-Nya, dan bertumbuh dalam ketaatan.`;
}

export function generateMonthlyCompassDraft(monthKey, monthDoc, weeklyDocs, rosterMap) {
  const [yr, mm] = String(monthKey).split("-");
  const monthName = MONTH_NAMES_ID[mm] || monthKey;
  const themeTitle = (monthDoc?.title || `Tema ${monthName} ${yr}`).trim();
  const focusText = (monthDoc?.subtitle || monthDoc?.focus || monthDoc?.topic || "").trim();
  const synopsis = (monthDoc?.synopsis || "").trim();

  const intro = synopsis
    ? `Bulan ${monthName} ini kita memasuki tema "${themeTitle}"${focusText ? `—dengan fokus: ${focusText}` : ""}. ${synopsis.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ")}`
    : `Bulan ${monthName} ini kita memasuki tema "${themeTitle}"${focusText ? `—dengan fokus: ${focusText}` : ""}. Mari menyelaraskan cara pandang dan iman kita dengan panggilan Tuhan.`;

  const weeks = [...weeklyDocs]
    .sort((a, b) => String(a.serviceDate || a.service_date || a.date || a.id || "").localeCompare(String(b.serviceDate || b.service_date || b.date || b.id || "")))
    .map((w, idx) => {
      const dateStr = String(w.serviceDate || w.service_date || w.date || w.id || "").trim();
      const shortD = fmtShortDate(dateStr);
      const rosterSpeaker = dateStr && rosterMap[dateStr] ? rosterMap[dateStr].trim() : "";
      const guideSpeaker = (w.speakerGuideline || w.speaker || "").trim();
      return {
        date: dateStr,
        weekLabel: shortD ? `Minggu ${idx + 1} (${shortD})` : (w.weekLabel || w.week_label || `Minggu ${idx + 1}`).trim(),
        title: (w.title || `Tema Minggu ${idx + 1}`).trim(),
        speaker: rosterSpeaker || guideSpeaker || "TBA",
        speakerSource: rosterSpeaker ? "roster" : (guideSpeaker ? "guideline" : "manual"),
        narrative: weekNarrative(w, monthDoc, idx)
      };
    });

  return {
    monthKey, year: yr, monthThemeTitle: themeTitle, greeting: "Shalom,", intro, weeks,
    reflection: `Sepanjang bulan ${monthName}, Tuhan bekerja menguatkan dan meluruskan langkah kita dalam tema "${themeTitle}". Tetap berakar, setia, dan percaya pada penyertaan-Nya.`,
    closing: "Kiranya Tuhan Yesus memberkati.", published: true
  };
}

export async function fetchRosterSpeakerMap() {
  const map = {};
  for (const colName of ["rosters", "sunday_rosters", "roster_assignments"]) {
    try {
      const snap = await getDocs(collection(db, colName));
      snap.forEach(docSnap => {
        const d = docSnap.data() || {};
        const key = String(d.serviceDate || d.service_date || d.date || docSnap.id || "").trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
        const speaker = d.speaker || d.preacher || d.speakerName || d.preacherName ||
          d.assignments?.speaker || d.assignments?.preacher || d.assignments?.Speaker || d.assignments?.Preacher || "";
        if (speaker && !map[key]) map[key] = String(speaker).trim();
      });
    } catch { /* abaikan koleksi yang tidak ada */ }
  }
  return map;
}
