/**
 * Nama Script: js/portal/portal-my-dj-syllabus.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/db-dj-class.js, js/portal/portal-helpers.js
 * Tujuan Script: Merender daftar bab silabus DJ (Come, Grow, Serve, Lead) secara read-only di My Portal.
 */
import { DJ_LEVEL_ORDER, normalizeDjKey, extractDjSyllabusByLevel } from "../db-dj-class.js";
import { esc } from "./portal-helpers.js";

let selectedSyllabusLevel = null;

function resolveDefaultLevel(discipleDoc = {}, allEnrollments = []) {
  for (const lvl of DJ_LEVEL_ORDER) {
    const status = String(discipleDoc?.dj_progress?.[lvl] || "").trim().toLowerCase();
    if (status === "in progress") return lvl;
  }
  const hasEnrolled = Array.isArray(allEnrollments)
    ? allEnrollments.find(e => e.disciple_id === discipleDoc?.id && String(e.status || "").toLowerCase() !== "completed")
    : null;
  if (hasEnrolled) return normalizeDjKey(hasEnrolled.class_key || hasEnrolled.class_name);
  for (const lvl of DJ_LEVEL_ORDER) {
    const status = String(discipleDoc?.dj_progress?.[lvl] || "").trim().toLowerCase();
    if (status !== "completed") return lvl;
  }
  return "come";
}

export function renderMyDjSyllabusReadOnly(state) {
  const discipleDoc = state?.profile?.discipleDoc;
  if (!discipleDoc || discipleDoc._isAdminFallback) return "";

  const activeLevel = selectedSyllabusLevel || resolveDefaultLevel(discipleDoc, state?.allDjEnrollments);
  const chapters = extractDjSyllabusByLevel(activeLevel, state?.djOfferings);

  const tabsHtml = DJ_LEVEL_ORDER.map(lvl => {
    const count = extractDjSyllabusByLevel(lvl, state?.djOfferings).length;
    const isActive = lvl === activeLevel;
    return `<button type="button" data-dj-syllabus-tab="${esc(lvl)}" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${isActive ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}">${esc(lvl.toUpperCase())} (${count})</button>`;
  }).join("");

  const chaptersHtml = chapters.length
    ? chapters.map(ch => `<li class="px-3 py-2 rounded-lg bg-white border border-slate-200 flex items-start justify-between gap-2 text-xs"><div class="space-y-0.5"><p class="font-semibold text-slate-800">${esc(ch.title)}</p>${ch.focus ? `<p class="text-[11px] text-slate-500">${esc(ch.focus)}</p>` : ""}</div><span class="text-[10px] font-mono text-slate-400 shrink-0">#${esc(String(ch.chapter_no))}</span></li>`).join("")
    : `<li class="text-xs text-slate-500">No chapters available for this DJ level yet.</li>`;

  return `<div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"><div class="flex items-center justify-between gap-2 flex-wrap"><div><p class="text-xs font-bold text-slate-900">Class Syllabus Overview (Read-Only)</p><p class="text-[11px] text-slate-500">Preview chapters by DJ level before joining or preparing for class</p></div><div class="flex items-center gap-1.5 flex-wrap">${tabsHtml}</div></div><ul class="space-y-1.5">${chaptersHtml}</ul></div>`;
}

export function bindMyDjSyllabusEvents(containerEl, onLevelChange) {
  if (!containerEl || containerEl.dataset.syllabusBound === "1") return;
  containerEl.dataset.syllabusBound = "1";
  containerEl.addEventListener("click", event => {
    const btn = event.target.closest("[data-dj-syllabus-tab]");
    if (!btn) return;
    const lvl = normalizeDjKey(btn.getAttribute("data-dj-syllabus-tab"));
    if (lvl === selectedSyllabusLevel) return;
    selectedSyllabusLevel = lvl;
    if (typeof onLevelChange === "function") {
      try { onLevelChange(); } catch (err) { console.error("[portal-my-dj-syllabus] Failed to re-render syllabus:", err); }
    }
  });
}
