/**
 * Nama Script: js/portal/portal-subtab-dj-syllabus.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/db-dj-class.js, js/portal/portal-helpers.js
 * Tujuan Script: Membuat dan merender panel sub-tab DJ Syllabus (Come, Grow, Serve, Lead) dari koleksi Firestore dj_classes secara read-only.
 */
import { DJ_LEVEL_ORDER, normalizeDjKey, getDefaultDjChapters, getDjClassesSyllabus, isDjLevelCompleted } from "../db-dj-class.js";
import { esc } from "./portal-helpers.js";

let activeSyllabusLevel = "come";
let userPickedLevel = false;
let syllabusCache = null;
let loadingSyllabus = false;

function getSyllabusMap() {
  if (syllabusCache) return syllabusCache;
  return {
    come: getDefaultDjChapters("come"),
    grow: getDefaultDjChapters("grow"),
    serve: getDefaultDjChapters("serve"),
    lead: getDefaultDjChapters("lead")
  };
}

function resolveDefaultLevel(discipleDoc = {}, allEnrollments = []) {
  for (const lvl of DJ_LEVEL_ORDER) {
    const prog = String(discipleDoc?.dj_progress?.[lvl] || "").trim().toLowerCase();
    if (prog === "in progress") return lvl;
  }
  const activeEnr = Array.isArray(allEnrollments)
    ? allEnrollments.find(e => e.disciple_id === discipleDoc?.id && String(e.status || "").toLowerCase() !== "completed")
    : null;
  if (activeEnr) return normalizeDjKey(activeEnr.class_key || activeEnr.class_name);
  for (const lvl of DJ_LEVEL_ORDER) {
    if (!isDjLevelCompleted(discipleDoc, lvl, allEnrollments)) return lvl;
  }
  return "come";
}

export function getOrCreateDjSyllabusPanel(bodyEl) {
  let panel = document.getElementById("my-portal-dj-syllabus-panel");
  if (!panel && bodyEl) {
    panel = document.createElement("section");
    panel.id = "my-portal-dj-syllabus-panel";
    bodyEl.appendChild(panel);
  }
  return panel;
}

export function renderDjSyllabusSubtab(panelEl, state) {
  if (!panelEl) return;
  const discipleDoc = state?.profile?.discipleDoc || {};
  const allEnrollments = state?.allDjEnrollments || [];

  if (!userPickedLevel) {
    activeSyllabusLevel = resolveDefaultLevel(discipleDoc, allEnrollments);
  }

  if (!syllabusCache && !loadingSyllabus) {
    loadingSyllabus = true;
    getDjClassesSyllabus()
      .then(data => {
        syllabusCache = data;
        loadingSyllabus = false;
        if (!panelEl.classList.contains("hidden")) renderDjSyllabusSubtab(panelEl, state);
      })
      .catch(err => {
        loadingSyllabus = false;
        console.error("[portal-subtab-dj-syllabus] Failed to fetch dj_classes:", err);
      });
  }

  const map = getSyllabusMap();
  const chapters = map[activeSyllabusLevel] || [];

  const tabsHtml = DJ_LEVEL_ORDER.map(lvl => {
    const count = (map[lvl] || []).length;
    const isDone = isDjLevelCompleted(discipleDoc, lvl, allEnrollments);
    const isActive = lvl === activeSyllabusLevel;
    return `<button type="button" data-dj-subtab-level="${esc(lvl)}" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${isActive ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}">${esc(lvl.toUpperCase())} (${count})${isDone ? " ✓" : ""}</button>`;
  }).join("");

  const chaptersHtml = chapters.length
    ? chapters.map(ch => {
        const metaParts = [ch.page ? `Page ${ch.page}` : "", ch.notes ? ch.notes : ""].filter(Boolean).join(" • ");
        return `<li class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"><div class="space-y-1"><p class="text-xs font-bold text-slate-900">${esc(ch.title)}</p>${ch.summary ? `<p class="text-[11px] text-slate-600">${esc(ch.summary)}</p>` : ""}${metaParts ? `<p class="text-[10px] text-slate-500">${esc(metaParts)}</p>` : ""}</div><span class="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] font-semibold text-slate-600 shrink-0">Ch. ${esc(String(ch.chapter_no))}</span></li>`;
      }).join("")
    : `<li class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">No chapters available for this DJ class yet.</li>`;

  panelEl.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"><div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3"><div><h2 class="text-sm font-bold text-slate-900">📖 Discipleship Journey (DJ) Class Syllabus</h2><p class="text-[11px] text-slate-500">Read-only chapter overview for Come, Grow, Serve, and Lead classes</p></div><div class="flex items-center gap-1.5 flex-wrap">${tabsHtml}</div></div><ul class="space-y-2">${chaptersHtml}</ul></div>`;

  if (panelEl.dataset.djSyllabusBound !== "1") {
    panelEl.dataset.djSyllabusBound = "1";
    panelEl.addEventListener("click", event => {
      const btn = event.target.closest("[data-dj-subtab-level]");
      if (!btn) return;
      userPickedLevel = true;
      activeSyllabusLevel = normalizeDjKey(btn.getAttribute("data-dj-subtab-level"));
      try {
        renderDjSyllabusSubtab(panelEl, state);
      } catch (err) {
        console.error("[portal-subtab-dj-syllabus] Failed to switch DJ level:", err);
      }
    });
  }
}
