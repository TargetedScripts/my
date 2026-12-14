/**
 * Nama Script: js/portal/portal-my-curriculum.js
 * File Terkoneksi / Dipakai: ./portal-member-ui.js, ./portal-member-events.js, ./portal-my-curriculum-view.js, ./portal-my-curriculum-themes.js, ./portal-reflection-modal.js, ../db-portal.js, ../db-reflections.js, ../curriculum/curriculum-reflections.js, ../firebase-config.js
 * Tujuan Script: Mengontrol state, memuat 4 hari Daily Reflections secara hemat reads, menampilkan tanggal terakhir tersedia di header, serta memuat data penuh secara on-demand.
 */

import { db } from "../firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as dbPortal from "../db-portal.js";
import { getDailyReflections, getDailyReflectionsWindow, getLatestDailyReflectionDate } from "../db-reflections.js";
import { formatDateDDMMYYYY } from "../curriculum/curriculum-data.js";
import { renderDailyReflectionsList, bindReflectionEvents, requestScrollToTodayReflection } from "../curriculum/curriculum-reflections.js";
import { getOrCreateMyPortalCurriculumPanel } from "./portal-my-curriculum-view.js";
import { renderMonthlySubtab, renderWeeklySubtab, bindMonthlyThemeEvents } from "./portal-my-curriculum-themes.js";
import { openReflectionEditModal } from "./portal-reflection-modal.js";

const currPanelState = {
  profile: null, monthlyItems: [], weeklyItems: [], dailyReflections: [],
  latestReflectionDate: "", allReflectionsLoaded: false, activeSubtab: "monthly",
  editingMonthKey: null, yearFilter: "ALL", weeklyMonthFilter: "ALL",
  reflectionMonthFilter: "NEXT_4_DAYS", reflectionSearch: "", bound: false
};

function updateAvailableBadge() {
  const badgeEl = document.getElementById("curr-ref-available-badge");
  if (!badgeEl) return;
  const formatted = currPanelState.latestReflectionDate ? formatDateDDMMYYYY(currPanelState.latestReflectionDate) : "—";
  badgeEl.textContent = `Available up to: ${formatted}`;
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

async function fetchWeeklyGuidelinesForPortal() {
  try {
    const snap = await getDocs(collection(db, "weekly_guidelines"));
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (rows.length > 0) return rows;
  } catch (err) {
    console.warn("[portal-my-curriculum] Weekly guidelines read fallback:", err);
  }
  return typeof dbPortal.getPublicWeeklyInsights === "function" ? await dbPortal.getPublicWeeklyInsights().catch(() => []) : [];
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
  }
}

async function reloadMyPortalCurriculumData(forceFull = false) {
  const [months, weeks, latestIso] = await Promise.all([
    typeof dbPortal.getPublicMonthlyThemes === "function" ? dbPortal.getPublicMonthlyThemes().catch(() => []) : Promise.resolve([]),
    fetchWeeklyGuidelinesForPortal(),
    currPanelState.latestReflectionDate ? Promise.resolve(currPanelState.latestReflectionDate) : getLatestDailyReflectionDate()
  ]);
  currPanelState.monthlyItems = Array.isArray(months) ? months : [];
  currPanelState.weeklyItems = Array.isArray(weeks) ? weeks : [];
  currPanelState.latestReflectionDate = latestIso || "";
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
    document.getElementById("curr-weekly-month-filter")?.addEventListener("change", () => renderWeeklySubtab(currPanelState));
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
