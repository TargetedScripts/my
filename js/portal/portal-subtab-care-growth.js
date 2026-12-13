/**
 * Nama Script: js/portal/portal-subtab-care-growth.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-events.js, js/portal/portal-member-ui.js, js/portal/portal-care-attendance-ui.js, js/portal/portal-care-dj-progress-ui.js
 * Tujuan Script: Merender wadah sub-tab Care & Growth (Sunday Attendance, DJ Class Progress, iCare Connect) di dalam My Portal dan mengarahkan tampilan sesuai sub-tab aktif.
 */

import { renderSundayAttendancePanel } from "./portal-care-attendance-ui.js";
import { renderDjClassProgressPanel } from "./portal-care-dj-progress-ui.js";

const PANEL_ID = "myportal-care-growth-subpanel";

const CARE_TABS = [
  { key: "sunday-attendance", label: "✅ Sunday Attendance" },
  { key: "dj-progress", label: "🎓 DJ Class Progress" },
  { key: "icare-connect", label: "🏡 iCare Connect" }
];

export function getOrCreateCareGrowthPanel(memberBody) {
  let panel = document.getElementById(PANEL_ID);
  if (!panel && memberBody) {
    panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.className = "hidden space-y-4";
    memberBody.appendChild(panel);
  }
  return panel;
}

export function hideCareGrowthSubtab() {
  document.getElementById(PANEL_ID)?.classList.add("hidden");
}

function buildNavHtml(activeKey) {
  return `<div class="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-1.5">${CARE_TABS.map((t) => {
    const active = t.key === activeKey;
    const style = active
      ? "bg-slate-900 text-white"
      : "bg-slate-100 text-slate-700 hover:bg-slate-200";
    return `<button type="button" data-care-subtab="${t.key}" class="px-3 py-2 rounded-xl text-xs font-bold transition ${style}">${t.label}</button>`;
  }).join("")}</div>`;
}

export async function renderCareGrowthSubtab(panelEl, state) {
  if (!panelEl) return;
  const activeCareTab = state?.activeCareSubtab || "sunday-attendance";
  if (state) state.activeCareSubtab = activeCareTab;

  panelEl.innerHTML = `${buildNavHtml(activeCareTab)}<div id="care-growth-inner-body"></div>`;
  const innerBody = panelEl.querySelector("#care-growth-inner-body");

  if (!panelEl.dataset.careNavBound) {
    panelEl.dataset.careNavBound = "true";
    panelEl.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-care-subtab]");
      if (!btn) return;
      const nextTab = btn.dataset.careSubtab;
      if (!nextTab || nextTab === state.activeCareSubtab) return;
      state.activeCareSubtab = nextTab;
      await renderCareGrowthSubtab(panelEl, state);
    });
  }

  if (activeCareTab === "sunday-attendance") {
    await renderSundayAttendancePanel(innerBody, state);
  } else if (activeCareTab === "dj-progress") {
    renderDjClassProgressPanel(innerBody, state);
  } else if (activeCareTab === "icare-connect") {
    innerBody.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-slate-200 text-xs text-slate-600">iCare Connect section — ready for next step.</div>`;
  }
}
