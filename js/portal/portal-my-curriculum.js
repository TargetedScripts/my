/**
 * Nama Script: js/portal/portal-my-curriculum.js
 * File Terkoneksi / Dipakai: ./portal-member-ui.js, ./portal-member-events.js, ./portal-my-curriculum-view.js, ./portal-my-curriculum-themes.js, ./portal-reflection-modal.js, ../db-portal.js, ../db-content.js, ../curriculum/curriculum-reflections.js, ../firebase-config.js
 * Tujuan Script: Mengontrol state, hak akses user, pemuatan data Firestore (termasuk weekly_guidelines), pergantian sub-tab Curriculum, dan pemicu popup edit renungan.
 */

import { db } from "../firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as dbPortal from "../db-portal.js";
import { getDailyReflections } from "../db-content.js";
import { renderDailyReflectionsList, bindReflectionEvents, requestScrollToTodayReflection } from "../curriculum/curriculum-reflections.js";
import { getOrCreateMyPortalCurriculumPanel } from "./portal-my-curriculum-view.js";
import { renderMonthlySubtab, renderWeeklySubtab, bindMonthlyThemeEvents } from "./portal-my-curriculum-themes.js";
import { openReflectionEditModal } from "./portal-reflection-modal.js";

const currPanelState = {
  profile: null, monthlyItems: [], weeklyItems: [], dailyReflections: [],
  activeSubtab: "monthly", editingMonthKey: null, yearFilter: "ALL",
  weeklyMonthFilter: "ALL", reflectionMonthFilter: "ALL", reflectionSearch: "",
  monthlyBound: false, bound: false
};

function getCurrentAucklandYearMonth() {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Pacific/Auckland", year: "numeric", month: "2-digit"
    }).formatToParts(new Date());
    const y = parts.find(p => p.type === "year")?.value || "";
    const m = parts.find(p => p.type === "month")?.value || "";
    return y && m ? `${y}-${m}` : "ALL";
  } catch (err) {
    console.warn("[portal-my-curriculum] Failed to get Auckland month:", err);
    return "ALL";
  }
}

function normalizeReflectionItem(item = {}) {
  const dateKey = String(
    item.dateKey || item.reflection_date || item.devotion_date || item.tanggal || item.date || item.id || ""
  ).trim();
  const scripture =
    item.scripture ||
    item.verse ||
    [item.ayat1Ref, item.ayat2Ref].filter(Boolean).join(" • ") ||
    "";
  const reflection =
    item.reflection ||
    item.body ||
    item.coreMessage ||
    item.formattedText ||
    [item.ayat1Teks, item.ayat2Teks, item.keterangan].filter(Boolean).join("\n\n") ||
    "";
  const title = String(
    item.title ||
      item.englishTitle ||
      item.reflectionTitle ||
      item.judulRefleksi ||
      item.judul ||
      item.temaMingguan ||
      item.temaBulanan ||
      ""
  ).trim() || (dateKey ? `Reflection ${dateKey}` : item.id || "");
  const prayer = item.prayer || item.doa || "";
  const reflectionQuestion = String(
    item.pertanyaanRefleksi || item.reflectionQuestion || item.reflection_question || ""
  ).trim();

  return {
    ...item,
    id: item.id || dateKey,
    dateKey,
    reflection_date: item.reflection_date || dateKey,
    title,
    scripture,
    reflection,
    prayer,
    pertanyaanRefleksi: reflectionQuestion,
    reflectionQuestion
  };
}

async function fetchWeeklyGuidelinesForPortal() {
  try {
    const snap = await getDocs(collection(db, "weekly_guidelines"));
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (rows.length > 0) return rows;
  } catch (err) {
    console.warn("[portal-my-curriculum] Weekly guidelines read fallback:", err);
  }
  return typeof dbPortal.getPublicWeeklyInsights === "function"
    ? await dbPortal.getPublicWeeklyInsights().catch(() => [])
    : [];
}

async function fetchReflectionsForCurriculum() {
  const byDate = new Map();

  if (typeof dbPortal.getPublicDailyReflections === "function") {
    const pubItems = await dbPortal.getPublicDailyReflections().catch(() => []);
    (Array.isArray(pubItems) ? pubItems : []).forEach((raw) => {
      const norm = normalizeReflectionItem(raw);
      if (norm.dateKey) byDate.set(norm.dateKey, norm);
    });
  }

  const directItems = await getDailyReflections().catch(() => []);
  (Array.isArray(directItems) ? directItems : []).forEach((raw) => {
    const norm = normalizeReflectionItem(raw);
    if (!norm.dateKey) return;
    const prev = byDate.get(norm.dateKey);
    byDate.set(
      norm.dateKey,
      prev
        ? {
            ...prev,
            ...norm,
            title: norm.title || prev.title,
            reflection: norm.reflection || prev.reflection,
            scripture: norm.scripture || prev.scripture,
            prayer: norm.prayer || prev.prayer,
            pertanyaanRefleksi: norm.pertanyaanRefleksi || prev.pertanyaanRefleksi
          }
        : norm
    );
  });

  return Array.from(byDate.values());
}

function switchInternalCurrSubtab(subtab) {
  const target = subtab || "monthly";
  currPanelState.activeSubtab = target;
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subtab").forEach((btn) => {
    const active = btn.dataset.currSubtab === target;
    btn.className = active
      ? "curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold"
      : "curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
  });
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subpanel").forEach((p) => {
    p.classList.toggle("hidden", p.id !== `curr-subpanel-${target}`);
  });
  if (target === "reflections") {
    requestScrollToTodayReflection();
    renderDailyReflectionsList(currPanelState);
  }
}

async function reloadMyPortalCurriculumData() {
  const [months, weeks, reflections] = await Promise.all([
    typeof dbPortal.getPublicMonthlyThemes === "function" ? dbPortal.getPublicMonthlyThemes().catch(() => []) : Promise.resolve([]),
    fetchWeeklyGuidelinesForPortal(),
    fetchReflectionsForCurriculum()
  ]);

  currPanelState.monthlyItems = Array.isArray(months) ? months : [];
  currPanelState.weeklyItems = Array.isArray(weeks) ? weeks : [];
  currPanelState.dailyReflections = Array.isArray(reflections) ? reflections : [];
  if (currPanelState.reflectionMonthFilter === "ALL") {
    currPanelState.reflectionMonthFilter = getCurrentAucklandYearMonth();
  }

  renderMonthlySubtab(currPanelState);
  renderWeeklySubtab(currPanelState);
  renderDailyReflectionsList(currPanelState);
}

function findReflectionByKeyOrCard(editBtn, explicitKey = "") {
  const key = String(
    explicitKey || editBtn.dataset.currKey || editBtn.dataset.editReflection || editBtn.dataset.dateKey || ""
  ).trim();
  if (key) {
    const exact = currPanelState.dailyReflections.find(
      (row) => String(row.id || "") === key || String(row.dateKey || "") === key || String(row.reflection_date || "") === key
    );
    if (exact) return exact;
  }
  const card = editBtn.closest(".bg-white.p-3\\.5, article, .bg-white");
  const dmy = (card ? card.textContent : "").match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
  if (dmy) {
    const iso = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    const byDate = currPanelState.dailyReflections.find(
      (row) => String(row.dateKey || row.id || row.reflection_date || "") === iso
    );
    if (byDate) return byDate;
  }
  return { dateKey: key };
}

function bindReflectionModalTriggers(panel) {
  panel.addEventListener("click", (e) => {
    const editBtn = e.target.closest('[data-curr-action="edit-reflection"], [data-edit-reflection], .btn-edit-reflection');
    if (!editBtn) return;
    const key = String(editBtn.dataset.currKey || "").trim();
    const item = findReflectionByKeyOrCard(editBtn, key);
    openReflectionEditModal(item, reloadMyPortalCurriculumData);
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
    bindMonthlyThemeEvents(currPanelState, reloadMyPortalCurriculumData);
    bindReflectionEvents(currPanelState, reloadMyPortalCurriculumData);
    bindReflectionModalTriggers(panel);
  }

  await reloadMyPortalCurriculumData();
  switchInternalCurrSubtab(currPanelState.activeSubtab);
}

export function hideMyPortalCurriculumSubtab() {
  document.getElementById("myportal-curriculum-subpanel")?.classList.add("hidden");
}
