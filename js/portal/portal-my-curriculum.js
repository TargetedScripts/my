/**
 * Nama Script: js/portal/portal-my-curriculum.js
 * File Terkoneksi / Dipakai: ./portal-member-ui.js, ./portal-member-events.js, ./portal-my-curriculum-view.js, ./portal-my-curriculum-themes.js, ./portal-reflection-modal.js, ../db-portal.js, ../db-reflections.js, ../curriculum/curriculum-reflections.js, ../firebase-config.js
 * Tujuan Script: Mengontrol state, memuat 4 hari Daily Reflections & 2 bulan Weekly Themes Guideline secara hemat reads, menampilkan badge ketersediaan di header, serta memuat data penuh secara on-demand.
 */

import { db, APP_TIMEZONE } from "../firebase-config.js";
import { collection, getDocs, limit, orderBy, query, where } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as dbPortal from "../db-portal.js";
import { getDailyReflections, getDailyReflectionsWindow, getLatestDailyReflectionDate } from "../db-reflections.js";
import { formatDateDDMMYYYY } from "../curriculum/curriculum-data.js";
import { renderDailyReflectionsList, bindReflectionEvents, requestScrollToTodayReflection } from "../curriculum/curriculum-reflections.js";
import { getOrCreateMyPortalCurriculumPanel } from "./portal-my-curriculum-view.js";
import { renderMonthlySubtab, renderWeeklySubtab, bindMonthlyThemeEvents } from "./portal-my-curriculum-themes.js";
import { openReflectionEditModal } from "./portal-reflection-modal.js";

const currPanelState = {
  profile: null, monthlyItems: [], weeklyItems: [], dailyReflections: [],
  latestReflectionDate: "", latestWeeklyDate: "", allReflectionsLoaded: false,
  allWeeklyLoaded: false, activeSubtab: "monthly", editingMonthKey: null,
  yearFilter: "ALL", weeklyMonthFilter: "CURRENT_NEXT_2_MONTHS",
  reflectionMonthFilter: "NEXT_4_DAYS", reflectionSearch: "", bound: false
};

export function getCurrentAndNextMonthKeysAuckland() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit"
  }).formatToParts(new Date());
  const year = Number(parts.find((p) => p.type === "year")?.value || "2026");
  const month = Number(parts.find((p) => p.type === "month")?.value || "1");
  const curKey = `${year}-${String(month).padStart(2, "0")}`;
  const nextDate = new Date(Date.UTC(year, month, 1));
  const nextKey = `${nextDate.getUTCFullYear()}-${String(nextDate.getUTCMonth() + 1).padStart(2, "0")}`;
  return [curKey, nextKey];
}

function formatMonthYearLabel(rawVal = "") {
  const match = String(rawVal || "").trim().match(/^(\d{4})-(\d{2})/);
  if (!match) return "—";
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return "—";
  return new Intl.DateTimeFormat("en-NZ", {
    timeZone: APP_TIMEZONE,
    month: "long",
    year: "numeric"
  }).format(new Date(Date.UTC(year, monthIdx, 15)));
}

function updateAvailableBadge() {
  const badgeEl = document.getElementById("curr-ref-available-badge");
  if (badgeEl) {
    const formatted = currPanelState.latestReflectionDate ? formatDateDDMMYYYY(currPanelState.latestReflectionDate) : "—";
    badgeEl.textContent = `Available up to: ${formatted}`;
  }
  const weeklyBadgeEl = document.getElementById("curr-weekly-available-badge");
  if (weeklyBadgeEl) {
    weeklyBadgeEl.textContent = `Available up to: ${formatMonthYearLabel(currPanelState.latestWeeklyDate)}`;
  }
}

function normalizeReflectionItem(item = {}) {
  const dateKey = String(item.dateKey || item.reflection_date || item.devotion_date || item.tanggal || item.date || item.id || "").trim();
  const scripture = item.scripture || item.verse || [item.ayat1Ref, item.ayat2Ref].filter(Boolean).join(" • ") || "";
  const reflection = item.reflection || item.body || item.coreMessage || item.formattedText || [item.ayat1Teks, item.ayat2Teks, item.keterangan].filter(Boolean).join("\n\n") || "";
  const title = String(item.title || item.englishTitle || item.reflectionTitle || item.judulRefleksi || item.judul || item.temaMingguan || item.temaBulanan || "").trim() || (dateKey ? `Reflection ${dateKey}` : item.id || "");
  const prayer = item.prayer || item.doa || "";
  const reflectionQuestion = String(item.pertanyaanRefleksi || item.reflectionQuestion || item.reflection_question || "").trim();
  return { ...item, id: item.id || dateKey, dateKey, reflection_date: item.reflection_date || dateKey, title, scripture, reflection, prayer, pertanyaanRefleksi: reflectionQuestion, reflectionQuestion };
}

async function fetchLatestWeeklyGuidelineMarker(loadedRows = []) {
  if (db) {
    for (const field of ["service_date", "week_start", "date", "month_key"]) {
      try {
        const snap = await getDocs(query(collection(db, "weekly_guidelines"), orderBy(field, "desc"), limit(1)));
        if (!snap.empty) {
          const data = snap.docs[0].data() || {};
          const candidate = String(data[field] || data.service_date || data.week_start || data.month_key || snap.docs[0].id || "").trim();
          if (candidate) return candidate;
        }
      } catch (_) {}
    }
  }
  const sorted = [...loadedRows]
    .map((w) => String(w.service_date || w.week_start || w.month_key || w.id || "").trim())
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a));
  return sorted[0] || "";
}

async function fetchWeeklyGuidelinesForPortal(onlyTwoMonths = true) {
  try {
    const colRef = collection(db, "weekly_guidelines");
    if (onlyTwoMonths) {
      const twoMonths = getCurrentAndNextMonthKeysAuckland();
      const snap2m = await getDocs(query(colRef, where("month_key", "in", twoMonths)));
      if (!snap2m.empty) {
        return { rows: snap2m.docs.map((d) => ({ id: d.id, ...d.data() })), isFull: false };
      }
    }
    const snapAll = await getDocs(colRef);
    const rows = snapAll.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (rows.length > 0) return { rows, isFull: true };
  } catch (err) {
    console.warn("[portal-my-curriculum] Weekly guidelines read fallback:", err);
  }
  const fallbackRows = typeof dbPortal.getPublicWeeklyInsights === "function" ? await dbPortal.getPublicWeeklyInsights().catch(() => []) : [];
  return { rows: fallbackRows, isFull: true };
}

async function ensureWeeklyForFilter(filterVal, forceFull = false) {
  if (filterVal !== "CURRENT_NEXT_2_MONTHS" || forceFull) {
    if (!currPanelState.allWeeklyLoaded || forceFull) {
      const res = await fetchWeeklyGuidelinesForPortal(false);
      currPanelState.weeklyItems = Array.isArray(res.rows) ? res.rows : [];
      currPanelState.allWeeklyLoaded = true;
    }
    return;
  }
  if (!currPanelState.allWeeklyLoaded && !currPanelState.weeklyItems.length) {
    const res = await fetchWeeklyGuidelinesForPortal(true);
    currPanelState.weeklyItems = Array.isArray(res.rows) ? res.rows : [];
    currPanelState.allWeeklyLoaded = Boolean(res.isFull);
  }
}

async function ensureReflectionsForFilter(filterVal, forceFull = false) {
  if (filterVal !== "NEXT_4_DAYS" || forceFull) {
    if (!currPanelState.allReflectionsLoaded || forceFull) {
      const fullRows = await getDailyReflections().catch(() => []);
      currPanelState.dailyReflections = (Array.isArray(fullRows) ? fullRows : []).map(normalizeReflectionItem);
      currPanelState.allReflectionsLoaded = true;
    }
    return;
  }
  if (!currPanelState.allReflectionsLoaded) {
    const windowRows = await getDailyReflectionsWindow(3).catch(() => []);
    currPanelState.dailyReflections = (Array.isArray(windowRows) ? windowRows : []).map(normalizeReflectionItem);
  }
}

function switchInternalCurrSubtab(subtab) {
  const target = subtab || "monthly";
  currPanelState.activeSubtab = target;
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subtab").forEach((btn) => {
    const active = btn.dataset.currSubtab === target;
    btn.className = active ? "curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold" : "curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
  });
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subpanel").forEach((p) => {
    p.classList.toggle("hidden", p.id !== `curr-subpanel-${target}`);
  });
  if (target === "daily-reflection") {
    requestScrollToTodayReflection();
    renderDailyReflectionsList(currPanelState);
  } else if (target === "weekly") {
    renderWeeklySubtab(currPanelState);
  }
}

async function reloadMyPortalCurriculumData(forceFull = false) {
  const needFullWeekly = forceFull || currPanelState.weeklyMonthFilter !== "CURRENT_NEXT_2_MONTHS";
  const [months, weeklyRes, latestIso, latestWeekly] = await Promise.all([
    typeof dbPortal.getPublicMonthlyThemes === "function" ? dbPortal.getPublicMonthlyThemes().catch(() => []) : Promise.resolve([]),
    fetchWeeklyGuidelinesForPortal(!needFullWeekly),
    currPanelState.latestReflectionDate ? Promise.resolve(currPanelState.latestReflectionDate) : getLatestDailyReflectionDate(),
    currPanelState.latestWeeklyDate ? Promise.resolve(currPanelState.latestWeeklyDate) : fetchLatestWeeklyGuidelineMarker()
  ]);
  currPanelState.monthlyItems = Array.isArray(months) ? months : [];
  currPanelState.weeklyItems = Array.isArray(weeklyRes?.rows) ? weeklyRes.rows : [];
  currPanelState.allWeeklyLoaded = Boolean(weeklyRes?.isFull);
  currPanelState.latestReflectionDate = latestIso || "";
  currPanelState.latestWeeklyDate = latestWeekly || await fetchLatestWeeklyGuidelineMarker(currPanelState.weeklyItems);
  await ensureReflectionsForFilter(currPanelState.reflectionMonthFilter, forceFull);
  renderMonthlySubtab(currPanelState);
  renderWeeklySubtab(currPanelState);
  updateAvailableBadge();
  renderDailyReflectionsList(currPanelState);
}

function findReflectionByKeyOrCard(editBtn, explicitKey = "") {
  const key = String(explicitKey || editBtn.dataset.currKey || editBtn.dataset.editReflection || editBtn.dataset.dateKey || "").trim();
  if (key) {
    const exact = currPanelState.dailyReflections.find((row) => String(row.id || "") === key || String(row.dateKey || "") === key || String(row.reflection_date || "") === key);
    if (exact) return exact;
  }
  const card = editBtn.closest(".bg-white.p-3\\.5, article, .bg-white");
  const dmy = (card ? card.textContent : "").match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
  if (dmy) {
    const iso = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    const byDate = currPanelState.dailyReflections.find((row) => String(row.dateKey || row.id || row.reflection_date || "") === iso);
    if (byDate) return byDate;
  }
  return { dateKey: key };
}

function bindReflectionModalTriggers(panel) {
  panel.addEventListener("click", (e) => {
    const editBtn = e.target.closest('[data-curr-action="edit-reflection"], [data-edit-reflection], .btn-edit-reflection');
    if (!editBtn) return;
    openReflectionEditModal(findReflectionByKeyOrCard(editBtn, String(editBtn.dataset.currKey || "").trim()), () => reloadMyPortalCurriculumData(currPanelState.allReflectionsLoaded));
  });
  document.getElementById("curr-ref-month-filter")?.addEventListener("change", async (e) => {
    currPanelState.reflectionMonthFilter = e.target.value || "NEXT_4_DAYS";
    await ensureReflectionsForFilter(currPanelState.reflectionMonthFilter, false);
    renderDailyReflectionsList(currPanelState);
  });
}

export async function renderMyPortalCurriculumSubtab(bodyEl, profile = null) {
  if (profile) currPanelState.profile = profile;
  const panel = getOrCreateMyPortalCurriculumPanel(bodyEl);
  if (!panel) return;
  panel.classList.remove("hidden");
  if (!currPanelState.bound) {
    currPanelState.bound = true;
    panel.addEventListener("click", (e) => {
      const subBtn = e.target.closest(".curr-subtab");
      if (subBtn?.dataset.currSubtab) switchInternalCurrSubtab(subBtn.dataset.currSubtab);
    });
    document.getElementById("curr-weekly-month-filter")?.addEventListener("change", async (e) => {
      currPanelState.weeklyMonthFilter = e.target.value || "CURRENT_NEXT_2_MONTHS";
      await ensureWeeklyForFilter(currPanelState.weeklyMonthFilter, false);
      renderWeeklySubtab(currPanelState);
    });
    bindMonthlyThemeEvents(currPanelState, () => reloadMyPortalCurriculumData(currPanelState.allReflectionsLoaded));
    bindReflectionEvents(currPanelState, () => reloadMyPortalCurriculumData(true));
    bindReflectionModalTriggers(panel);
  }
  await reloadMyPortalCurriculumData(false);
  switchInternalCurrSubtab(currPanelState.activeSubtab);
}

export function hideMyPortalCurriculumSubtab() {
  document.getElementById("myportal-curriculum-subpanel")?.classList.add("hidden");
}
