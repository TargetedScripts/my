/**
 * Nama Script: js/portal/portal-care-dj-progress-ui.js
 * File Terkoneksi / Dipakai: js/portal/portal-subtab-care-growth.js, js/portal/portal-helpers.js, js/db-dj-class.js, js/firebase-config.js
 * Tujuan Script: Merender matriks monitoring DJ Class Progress (Come, Grow, Serve, Lead) untuk seluruh jemaat aktif dengan filter status, perhitungan Traffic Light akurat, dan pembaruan Firestore bagi petugas berwenang.
 */

import { db } from "../firebase-config.js";
import { doc, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { DJ_LEVEL_ORDER, getAucklandTodayISO, isDjLevelCompleted, getHighestCompletedDjLevel } from "../db-dj-class.js";
import { esc, formatDisplayDate, hasPortalPermission } from "./portal-helpers.js";

const uiState = { searchQuery: "", filterStatus: "all", statusMsg: "" };

function canEditDjProgress(profile) {
  return (
    hasPortalPermission(profile, "dj_facilitator") ||
    hasPortalPermission(profile, "disciples") ||
    hasPortalPermission(profile, "care")
  );
}

function evaluateDiscipleDjSummary(disciple = {}, allEnrollments = []) {
  const highest = getHighestCompletedDjLevel(disciple, allEnrollments);
  const highestIdx = highest ? DJ_LEVEL_ORDER.indexOf(highest) : -1;
  const progress = disciple?.dj_progress && typeof disciple.dj_progress === "object" ? disciple.dj_progress : {};
  const dates = disciple?.dj_completed_dates && typeof disciple.dj_completed_dates === "object" ? disciple.dj_completed_dates : {};

  const levels = DJ_LEVEL_ORDER.map((lvl, idx) => {
    const completed = isDjLevelCompleted(disciple, lvl, allEnrollments) || highestIdx >= idx;
    const raw = String(progress[lvl] || "").trim().toLowerCase();
    const inProgress = !completed && raw === "in progress";
    const completedDate = String(dates[lvl] || disciple?.[`dj_${lvl}_date`] || "").trim();
    return { key: lvl, label: lvl.toUpperCase(), completed, inProgress, completedDate };
  });

  const completedCount = levels.filter((l) => l.completed).length;
  const anyInProgress = levels.some((l) => l.inProgress);

  let category = "not_started";
  let trafficLabel = "🔴 Not Started";
  let trafficClass = "bg-rose-100 text-rose-800 border-rose-200";
  let trafficColor = "red";

  if (completedCount === DJ_LEVEL_ORDER.length) {
    category = "completed";
    trafficLabel = "🟢 All Completed";
    trafficClass = "bg-emerald-100 text-emerald-800 border-emerald-200";
    trafficColor = "green";
  } else if (completedCount > 0 || anyInProgress) {
    category = "in_progress";
    const currentStage = levels.find((l) => l.inProgress) || levels.filter((l) => l.completed).slice(-1)[0];
    trafficLabel = `🟡 ${currentStage ? currentStage.label : "In Progress"} (${completedCount}/4)`;
    trafficClass = "bg-amber-100 text-amber-900 border-amber-200";
    trafficColor = "amber";
  }

  return { levels, completedCount, category, trafficLabel, trafficClass, trafficColor };
}

async function persistDiscipleDjStage(disciple, levelKey, checked, dateISO, allEnrollments) {
  const nextProgress = { ...(disciple.dj_progress || {}) };
  const nextDates = { ...(disciple.dj_completed_dates || {}) };
  if (checked) {
    nextProgress[levelKey] = "Completed";
    nextDates[levelKey] = dateISO || nextDates[levelKey] || getAucklandTodayISO();
  } else {
    nextProgress[levelKey] = "Not Started";
    delete nextDates[levelKey];
  }
  const preview = { ...disciple, dj_progress: nextProgress, dj_completed_dates: nextDates };
  const summary = evaluateDiscipleDjSummary(preview, allEnrollments);

  await updateDoc(doc(db, "disciples", disciple.id), {
    dj_progress: nextProgress,
    dj_completed_dates: nextDates,
    dj_traffic_light: summary.trafficColor,
    updated_at: serverTimestamp()
  });

  disciple.dj_progress = nextProgress;
  disciple.dj_completed_dates = nextDates;
  disciple.dj_traffic_light = summary.trafficColor;
}

export function renderDjClassProgressPanel(container, state) {
  if (!container) return;
  const canEdit = canEditDjProgress(state?.profile);
  const allEnrollments = state?.allDjEnrollments || [];
  const activeDisciples = [...(state?.allDisciples || [])]
    .filter((d) => (d.status || "Active") === "Active")
    .sort((a, b) => String(a.full_name || "").localeCompare(String(b.full_name || "")));

  const enriched = activeDisciples.map((d) => ({ disciple: d, summary: evaluateDiscipleDjSummary(d, allEnrollments) }));
  const counts = {
    all: enriched.length,
    completed: enriched.filter((x) => x.summary.category === "completed").length,
    in_progress: enriched.filter((x) => x.summary.category === "in_progress").length,
    not_started: enriched.filter((x) => x.summary.category === "not_started").length
  };

  const q = uiState.searchQuery.trim().toLowerCase();
  const visible = enriched.filter(({ disciple, summary }) => {
    if (uiState.filterStatus !== "all" && summary.category !== uiState.filterStatus) return false;
    if (!q) return true;
    return `${disciple.full_name || ""} ${disciple.member_id || ""}`.toLowerCase().includes(q);
  });

  const filterButtons = [
    { key: "all", label: `All (${counts.all})` },
    { key: "not_started", label: `🔴 Not Started (${counts.not_started})` },
    { key: "in_progress", label: `🟡 In Progress (${counts.in_progress})` },
    { key: "completed", label: `🟢 All Completed (${counts.completed})` }
  ];

  const rowsHtml = visible.length
    ? visible
        .map(({ disciple, summary }) => {
          const cells = summary.levels
            .map((lv) => {
              const dateHint = lv.completedDate ? formatDisplayDate(lv.completedDate) : lv.inProgress ? "In Progress" : "Not yet";
              const boxClass = lv.completed
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : lv.inProgress
                  ? "bg-amber-50 border-amber-200 text-amber-900"
                  : "bg-slate-50 border-slate-200 text-slate-500";
              return `<td class="px-2.5 py-2.5 text-center">
                <label class="inline-flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-xl border ${boxClass} ${canEdit ? "cursor-pointer" : "cursor-default"}">
                  <input type="checkbox" data-dj-disciple-id="${esc(disciple.id)}" data-dj-level="${esc(lv.key)}" ${lv.completed ? "checked" : ""} ${canEdit ? "" : "disabled"} class="rounded border-slate-300 text-emerald-600" />
                  <span class="text-[10px] font-mono font-semibold">${esc(dateHint)}</span>
                </label>
              </td>`;
            })
            .join("");

          return `<tr class="border-t border-slate-100 hover:bg-slate-50/70">
            <td class="px-4 py-3"><p class="text-xs font-bold text-slate-900">${esc(disciple.full_name || "Member")}</p><p class="text-[11px] font-mono text-slate-500">${esc(disciple.member_id || "-")}</p></td>
            ${cells}
            <td class="px-4 py-3 text-right"><span class="inline-block px-2.5 py-1 rounded-full border text-[11px] font-bold ${summary.trafficClass}">${esc(summary.trafficLabel)}</span></td>
          </tr>`;
        })
        .join("")
    : `<tr><td colspan="6" class="px-4 py-6 text-center text-xs text-slate-500">No matching disciples found.</td></tr>`;

  container.innerHTML = `<div class="space-y-4">
    <div class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><h3 class="font-bold text-sm text-slate-900">Discipleship Journey (DJ 1–4) Matrix</h3><p class="text-[11px] text-slate-500">Monitor who has completed or not yet joined Come, Grow, Serve, and Lead classes.</p></div>
        <input id="care-dj-search" type="text" value="${esc(uiState.searchQuery)}" placeholder="Search disciple..." class="w-full sm:w-64 px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap gap-1.5">${filterButtons
          .map((fb) => `<button type="button" data-dj-filter="${fb.key}" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${uiState.filterStatus === fb.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}">${fb.label}</button>`)
          .join("")}</div>
        <span class="text-xs font-semibold text-emerald-700">${esc(uiState.statusMsg)}</span>
      </div>
    </div>
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
      <table class="w-full text-left border-collapse min-w-[680px]">
        <thead><tr class="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-600"><th class="px-4 py-3">Disciple</th><th class="px-2.5 py-3 text-center">DJ 1: Come</th><th class="px-2.5 py-3 text-center">DJ 2: Grow</th><th class="px-2.5 py-3 text-center">DJ 3: Serve</th><th class="px-2.5 py-3 text-center">DJ 4: Lead</th><th class="px-4 py-3 text-right">Traffic Light</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>`;

  if (!container.dataset.djMatrixBound) {
    container.dataset.djMatrixBound = "true";
    container.addEventListener("input", (e) => {
      if (e.target.id !== "care-dj-search") return;
      uiState.searchQuery = e.target.value || "";
      renderDjClassProgressPanel(container, state);
      const nextInput = container.querySelector("#care-dj-search");
      if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length); }
    });

    container.addEventListener("click", (e) => {
      const filterBtn = e.target.closest("button[data-dj-filter]");
      if (!filterBtn) return;
      uiState.filterStatus = filterBtn.dataset.djFilter || "all";
      renderDjClassProgressPanel(container, state);
    });

    container.addEventListener("change", async (e) => {
      const cb = e.target.closest("input[type='checkbox'][data-dj-disciple-id]");
      if (!cb || !canEdit) return;
      const dId = cb.dataset.djDiscipleId;
      const lvl = cb.dataset.djLevel;
      const disciple = (state.allDisciples || []).find((d) => String(d.id) === String(dId));
      if (!disciple || !lvl) return;
      cb.disabled = true;
      try {
        await persistDiscipleDjStage(disciple, lvl, cb.checked, getAucklandTodayISO(), state.allDjEnrollments || []);
        uiState.statusMsg = `Updated ${disciple.full_name || "member"} (${lvl.toUpperCase()}).`;
        renderDjClassProgressPanel(container, state);
      } catch (err) {
        console.error("[portal-care-dj-progress-ui] Failed to update DJ progress:", err);
        cb.checked = !cb.checked;
        cb.disabled = false;
      }
    });
  }
}
