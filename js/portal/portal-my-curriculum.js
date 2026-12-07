/*
Nama Script: js/portal/portal-my-curriculum.js
File Terkoneksi / Dipakai: ./portal-member-ui.js, ./portal-member-events.js, ./portal-my-curriculum-view.js, ./portal-my-curriculum-themes.js, ../db-portal.js, ../db-content.js, ../curriculum/curriculum-reflections.js, ../firebase-config.js
Tujuan Script: Mengontrol state, hak akses user, pemuatan data Firestore (termasuk weekly_guidelines), dan pergantian sub-tab Curriculum di dalam My Portal.
*/

import { db } from "../firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as dbPortal from "../db-portal.js";
import { getDailyReflections, seedNov20toDec31Reflections } from "../db-content.js";
import { renderDailyReflectionsList, bindReflectionEvents } from "../curriculum/curriculum-reflections.js";
import { getOrCreateMyPortalCurriculumPanel } from "./portal-my-curriculum-view.js";
import { renderMonthlySubtab, renderWeeklySubtab, bindMonthlyThemeEvents } from "./portal-my-curriculum-themes.js";

const currPanelState = {
  profile: null, monthlyItems: [], weeklyItems: [], dailyReflections: [],
  activeSubtab: "monthly", editingMonthKey: null, yearFilter: "ALL",
  weeklyMonthFilter: "ALL", reflectionMonthFilter: "2026-12", reflectionSearch: "",
  monthlyBound: false, bound: false
};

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
  if (typeof dbPortal.getPublicDailyReflections === "function") {
    const items = await dbPortal.getPublicDailyReflections().catch(() => []);
    if (Array.isArray(items) && items.length > 0) return items;
  }
  if (typeof dbPortal.getPublicDailyDevotions === "function") {
    const items = await dbPortal.getPublicDailyDevotions().catch(() => []);
    if (Array.isArray(items) && items.length > 0) return items;
  }
  return await getDailyReflections().catch(() => []);
}

function normalizeReflectionItem(item = {}) {
  const dateKey = String(item.reflection_date || item.devotion_date || item.dateKey || item.id || "").trim();
  return { ...item, id: item.id || dateKey, dateKey };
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
}

async function reloadMyPortalCurriculumData() {
  let [months, weeks, reflections] = await Promise.all([
    typeof dbPortal.getPublicMonthlyThemes === "function" ? dbPortal.getPublicMonthlyThemes().catch(() => []) : Promise.resolve([]),
    fetchWeeklyGuidelinesForPortal(),
    fetchReflectionsForCurriculum()
  ]);

  if (!Array.isArray(reflections) || reflections.length === 0) {
    try {
      await seedNov20toDec31Reflections();
      reflections = await fetchReflectionsForCurriculum();
    } catch (err) {
      console.warn("[portal-my-curriculum] Auto-seed reflections skipped:", err);
    }
  }

  currPanelState.monthlyItems = Array.isArray(months) ? months : [];
  currPanelState.weeklyItems = Array.isArray(weeks) ? weeks : [];
  currPanelState.dailyReflections = (Array.isArray(reflections) ? reflections : []).map(normalizeReflectionItem);

  renderMonthlySubtab(currPanelState);
  renderWeeklySubtab(currPanelState);
  renderDailyReflectionsList(currPanelState);
}

export async function renderMyPortalCurriculumSubtab(bodyEl, profile = null) {
  if (profile) currPanelState.profile = profile;
  const panel = getOrCreateMyPortalCurriculumPanel(bodyEl);
  if (!panel) return;
  panel.classList.remove("hidden");
  switchInternalCurrSubtab(currPanelState.activeSubtab);

  if (!currPanelState.bound) {
    currPanelState.bound = true;
    panel.addEventListener("click", (e) => {
      const subBtn = e.target.closest(".curr-subtab");
      if (subBtn?.dataset.currSubtab) switchInternalCurrSubtab(subBtn.dataset.currSubtab);
    });
    document.getElementById("curr-weekly-month-filter")?.addEventListener("change", () => renderWeeklySubtab(currPanelState));
    bindMonthlyThemeEvents(currPanelState, reloadMyPortalCurriculumData);
    bindReflectionEvents(currPanelState, reloadMyPortalCurriculumData);
  }

  await reloadMyPortalCurriculumData();
}

export function hideMyPortalCurriculumSubtab() {
  document.getElementById("myportal-curriculum-subpanel")?.classList.add("hidden");
}
