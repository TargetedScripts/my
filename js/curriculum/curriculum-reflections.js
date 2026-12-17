/**
 * Nama Script: js/curriculum/curriculum-reflections.js
 * File Terkoneksi / Dipakai: ./curriculum-data.js, ./curriculum-reflections-events.js, ./curriculum-reflections-range.js, ../portal/portal-my-curriculum.js
 * Tujuan Script: Merender daftar renungan harian (default awal 4 hari Today s.d. Today + 3, lalu bebas pilih bulan, All Periods, atau rentang tanggal / 7 hari Senin-Minggu).
 */

import { formatDateDDMMYYYY } from "./curriculum-data.js";
import { bindReflectionEvents, setReflectionStatus, resetReflectionForm } from "./curriculum-reflections-events.js";
import { isIsoInCustomRange } from "./curriculum-reflections-range.js";

export { bindReflectionEvents, setReflectionStatus, resetReflectionForm };

let pendingTodayScrollForMonth = "";
const NZ_TZ = "Pacific/Auckland";

export function requestScrollToTodayReflection() {
  const { yearMonth } = getAucklandTodayParts();
  pendingTodayScrollForMonth = yearMonth || "CURRENT";
}

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function getAucklandTodayParts() {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: NZ_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value || "";
    const m = parts.find((p) => p.type === "month")?.value || "";
    const d = parts.find((p) => p.type === "day")?.value || "";
    return { iso: y && m && d ? `${y}-${m}-${d}` : "", yearMonth: y && m ? `${y}-${m}` : "" };
  } catch (err) {
    console.warn("[curriculum-reflections] Failed to resolve Auckland date:", err);
    return { iso: "", yearMonth: "" };
  }
}

function getNextFourAucklandDatesSet() {
  const set = new Set();
  for (let i = 0; i <= 3; i++) {
    const dt = new Date(new Date().toLocaleString("en-US", { timeZone: NZ_TZ }));
    dt.setDate(dt.getDate() + i);
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: NZ_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(dt);
    const iso = `${parts.find((p) => p.type === "year")?.value || ""}-${parts.find((p) => p.type === "month")?.value || ""}-${parts.find((p) => p.type === "day")?.value || ""}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) set.add(iso);
  }
  return set;
}

function toIsoFromCandidate(raw) {
  if (!raw) return "";
  if (typeof raw === "object" && typeof raw.toDate === "function") {
    return raw.toDate().toISOString().slice(0, 10);
  }
  const s = String(raw).trim();
  const iso = s.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (iso) return `${iso[1]}-${String(Number(iso[2])).padStart(2, "0")}-${String(Number(iso[3])).padStart(2, "0")}`;
  const dmy = s.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b/);
  if (dmy) return `${dmy[3]}-${String(Number(dmy[2])).padStart(2, "0")}-${String(Number(dmy[1])).padStart(2, "0")}`;
  const compact = s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  return "";
}

function extractIsoDate(item = {}) {
  const candidates = [item.dateKey, item.reflection_date, item.devotion_date, item.tanggal, item.date, item.id];
  for (const raw of candidates) {
    const iso = toIsoFromCandidate(raw);
    if (iso) return iso;
  }
  return "";
}

function formatFullWeekdayDate(isoDate = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || "").trim());
  if (!m) return "";
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString("en-NZ", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
  });
}

function extractYearMonth(item = {}) {
  const iso = extractIsoDate(item);
  if (iso) return iso.slice(0, 7);
  const candidates = [item.dateKey, item.reflection_date, item.devotion_date, item.tanggal, item.date, item.id].filter(Boolean);
  for (const raw of candidates) {
    const ym = String(raw).trim().match(/\b(\d{4}-\d{2})\b/);
    if (ym) return ym[1];
  }
  return "";
}

function formatMonthLabel(ym = "") {
  const [y, m] = String(ym || "").split("-");
  const yearNum = Number(y);
  const monthIdx = Number(m) - 1;
  if (!yearNum || monthIdx < 0 || monthIdx > 11) return ym;
  return new Date(Date.UTC(yearNum, monthIdx, 1)).toLocaleDateString("en-NZ", { month: "long", year: "numeric", timeZone: "UTC" });
}

function syncReflectionMonthOptions(currState) {
  const selectEl = document.getElementById("curr-ref-month-filter");
  if (!selectEl) return;
  const months = Array.from(new Set((currState.dailyReflections || []).map(extractYearMonth).filter((ym) => /^\d{4}-\d{2}$/.test(ym)))).sort();
  const currentVal = currState.reflectionMonthFilter || selectEl.value || "NEXT_4_DAYS";
  const optionsHtml = [
    `<option value="NEXT_4_DAYS">Next 4 Days (Today + 3)</option>`,
    `<option value="CUSTOM_RANGE">Custom Date Range</option>`,
    `<option value="ALL">All Periods</option>`,
    ...months.map((ym) => `<option value="${esc(ym)}">${esc(formatMonthLabel(ym))}</option>`)
  ].join("");
  if (selectEl.innerHTML !== optionsHtml) selectEl.innerHTML = optionsHtml;
  selectEl.value = Array.from(selectEl.options).some((o) => o.value === currentVal) ? currentVal : "NEXT_4_DAYS";
}

function syncRangeInputs(currState) {
  const fromEl = document.getElementById("curr-ref-date-from");
  const toEl = document.getElementById("curr-ref-date-to");
  const badgeEl = document.getElementById("curr-ref-active-range");
  if (fromEl && fromEl.value !== (currState.reflectionRangeStart || "")) fromEl.value = currState.reflectionRangeStart || "";
  if (toEl && toEl.value !== (currState.reflectionRangeEnd || "")) toEl.value = currState.reflectionRangeEnd || "";
  if (badgeEl) {
    const hasRange = Boolean(currState.reflectionRangeStart || currState.reflectionRangeEnd);
    badgeEl.textContent = hasRange
      ? `Range: ${formatDateDDMMYYYY(currState.reflectionRangeStart || "") || "Start"} → ${formatDateDDMMYYYY(currState.reflectionRangeEnd || "") || "End"}`
      : "";
  }
}

function buildScriptureBlocks(item = {}, fullDateLabel = "") {
  const blocks = [];
  if (item.scripture) blocks.push(`<div class="text-amber-800 font-semibold">${esc(item.scripture)}</div>`);
  if (fullDateLabel) blocks.push(`<div class="text-xs font-semibold text-slate-800 mt-1 mb-2">${esc(fullDateLabel)}</div>`);
  const v1Ref = String(item.verse1Ref || item.ayat1Ref || "").trim();
  const v1Text = String(item.verse1Text || item.ayat1Teks || "").trim();
  const v2Ref = String(item.verse2Ref || item.ayat2Ref || "").trim();
  const v2Text = String(item.verse2Text || item.ayat2Teks || "").trim();
  const yearReading = String(item.annualReading || item.bacaanAlkitab1Tahun || "").trim();
  if (v1Ref || v1Text) blocks.push(`<div class="bg-amber-50/70 border border-amber-200/70 rounded-lg p-2 mt-1">${v1Ref ? `<div class="font-semibold text-amber-900">Verse 1 (TB): ${esc(v1Ref)}</div>` : ""}${v1Text ? `<p class="text-slate-700 mt-0.5 whitespace-pre-line">${esc(v1Text)}</p>` : ""}</div>`);
  if (v2Ref || v2Text) blocks.push(`<div class="bg-amber-50/70 border border-amber-200/70 rounded-lg p-2">${v2Ref ? `<div class="font-semibold text-amber-900">Verse 2 (TB): ${esc(v2Ref)}</div>` : ""}${v2Text ? `<p class="text-slate-700 mt-0.5 whitespace-pre-line">${esc(v2Text)}</p>` : ""}</div>`);
  if (yearReading) blocks.push(`<div class="text-[11px] text-slate-600"><span class="font-semibold">1-Year Bible Reading:</span> ${esc(yearReading)}</div>`);
  return blocks.join("");
}

function buildReflectionCardHtml(item) {
  const key = item.id || item.dateKey || "";
  const isoDate = extractIsoDate(item);
  const dispDate = formatDateDDMMYYYY(isoDate || item.dateKey || item.id);
  const fullDateLabel = formatFullWeekdayDate(isoDate);
  const scriptureHtml = buildScriptureBlocks(item, fullDateLabel);
  const questionText = String(item.pertanyaanRefleksi || item.reflectionQuestion || item.reflection_question || "").trim();
  const questionHtml = questionText ? `<p class="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg p-2.5"><span class="font-semibold text-slate-900">💭 Reflection Question:</span> ${esc(questionText)}</p>` : "";
  return `<div data-ref-date="${esc(isoDate)}" class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs"><div class="flex items-start justify-between gap-2"><div><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(dispDate)}</span><h5 class="font-bold text-sm text-slate-900 mt-1">${esc(item.title || "")}</h5></div><div class="flex items-center gap-2 shrink-0"><button type="button" data-curr-action="edit-reflection" data-curr-key="${esc(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" data-curr-action="delete-reflection" data-curr-key="${esc(key)}" class="text-red-600 hover:underline font-semibold">Delete</button></div></div>${scriptureHtml}<p class="text-slate-700 whitespace-pre-line leading-relaxed">${esc(item.reflection || "")}</p>${questionHtml}${item.prayer ? `<p class="text-[11px] italic text-slate-600 pt-1 border-t border-slate-100">🙏 ${esc(item.prayer)}</p>` : ""}</div>`;
}

function scrollToTodayInCurrentMonth(listEl, monthFilter, search) {
  if (search) return;
  const { iso: todayIso, yearMonth: currentYm } = getAucklandTodayParts();
  if (!todayIso || !currentYm || (monthFilter !== currentYm && monthFilter !== "NEXT_4_DAYS")) return;
  if (pendingTodayScrollForMonth && pendingTodayScrollForMonth !== currentYm) return;
  const targetCard = Array.from(listEl.querySelectorAll("[data-ref-date]")).find((el) => el.getAttribute("data-ref-date") === todayIso);
  if (!targetCard) return;
  pendingTodayScrollForMonth = "";
  setTimeout(() => {
    requestAnimationFrame(() => {
      const rect = targetCard.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return;
      window.scrollTo({ top: Math.max(0, rect.top + window.scrollY - 120), behavior: "auto" });
    });
  }, 60);
}

export function renderDailyReflectionsList(currState) {
  const listEl = document.getElementById("curr-ref-list");
  if (!listEl) return;
  syncReflectionMonthOptions(currState);
  syncRangeInputs(currState);

  const rangeStart = String(currState.reflectionRangeStart || "").trim();
  const rangeEnd = String(currState.reflectionRangeEnd || "").trim();
  const hasCustomRange = Boolean(rangeStart || rangeEnd);

  let monthFilter = document.getElementById("curr-ref-month-filter")?.value || currState.reflectionMonthFilter || "NEXT_4_DAYS";
  if (hasCustomRange && monthFilter === "NEXT_4_DAYS") {
    monthFilter = "CUSTOM_RANGE";
    const selectEl = document.getElementById("curr-ref-month-filter");
    if (selectEl) selectEl.value = "CUSTOM_RANGE";
  }

  const search = (document.getElementById("curr-ref-search")?.value || currState.reflectionSearch || "").trim().toLowerCase();
  currState.reflectionMonthFilter = monthFilter;
  currState.reflectionSearch = search;
  const next4Set = !hasCustomRange && monthFilter === "NEXT_4_DAYS" ? getNextFourAucklandDatesSet() : null;

  const items = [...(currState.dailyReflections || [])]
    .sort((a, b) => String(extractIsoDate(a) || a.dateKey || a.reflection_date || "").localeCompare(String(extractIsoDate(b) || b.dateKey || b.reflection_date || "")))
    .filter((item) => {
      const iso = extractIsoDate(item);
      if (hasCustomRange) {
        if (!isIsoInCustomRange(iso, rangeStart, rangeEnd)) return false;
      } else {
        if (monthFilter === "NEXT_4_DAYS" && next4Set && !next4Set.has(iso)) return false;
        if (monthFilter !== "NEXT_4_DAYS" && monthFilter !== "CUSTOM_RANGE" && monthFilter !== "ALL" && extractYearMonth(item) !== monthFilter) return false;
      }
      if (!search) return true;
      return [item.dateKey, formatDateDDMMYYYY(iso || item.dateKey), formatFullWeekdayDate(iso), item.title, item.scripture, item.verse1Text, item.verse2Text, item.annualReading, item.reflection, item.pertanyaanRefleksi, item.reflectionQuestion, item.prayer].filter(Boolean).some((v) => String(v).toLowerCase().includes(search));
    });

  if (!items.length) {
    listEl.innerHTML = `<div class="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500 col-span-full">No Daily Reflections found for filter <strong>${esc(monthFilter)}</strong>${search ? ` matching "<strong>${esc(search)}</strong>"` : ""}.</div>`;
    return;
  }
  listEl.innerHTML = items.map(buildReflectionCardHtml).join("");
  scrollToTodayInCurrentMonth(listEl, monthFilter, search);
}
