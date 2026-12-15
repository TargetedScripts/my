/**
 * Nama Script: js/portal/portal-member-dj.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-member-duties.js, js/portal/portal-helpers.js, js/portal/portal-public-ui.js, js/db-dj-class.js
 * Tujuan Script: Merender ringkasan progres level DJ anggota dan daftar kelas DJ yang tersedia di My Portal.
 */

import { DJ_LEVEL_ORDER, normalizeDjKey, getAucklandTodayISO, isRegistrationOpen, isDjLevelCompleted, getHighestCompletedDjLevel } from "../db-dj-class.js";
import { esc, formatDisplayDate, getFacilitatorDisplayName } from "./portal-helpers.js";
import { getVisibleDjOfferings } from "./portal-public-ui.js";

export function renderMyDjClassesSection(state) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  let container = document.getElementById("my-portal-dj-classes-card");
  if (!container) { container = document.createElement("div"); container.id = "my-portal-dj-classes-card"; bodyEl.appendChild(container); }
  const discipleDoc = state.profile?.discipleDoc;
  if (!discipleDoc || discipleDoc._isAdminFallback) { container.innerHTML = ""; return; }
  const todayISO = getAucklandTodayISO();
  const highestCompleted = getHighestCompletedDjLevel(discipleDoc, state.allDjEnrollments);
  const highestIdx = highestCompleted ? DJ_LEVEL_ORDER.indexOf(highestCompleted) : -1;
  const progressBadgesHtml = DJ_LEVEL_ORDER.map((lvl, idx) => {
    const isDone = isDjLevelCompleted(discipleDoc, lvl, state.allDjEnrollments) || highestIdx >= idx;
    const statusText = isDone ? "Completed" : (String(discipleDoc?.dj_progress?.[lvl] || "").trim() || "Not Started");
    const badgeStyle = isDone ? "bg-emerald-100 text-emerald-900 border-emerald-200" : statusText.toLowerCase() === "in progress" ? "bg-amber-100 text-amber-900 border-amber-200" : "bg-slate-100 text-slate-600 border-slate-200";
    return `<div class="p-2.5 rounded-xl border ${badgeStyle} text-center"><p class="text-[10px] font-extrabold uppercase tracking-wider">DJ ${idx + 1}: ${esc(lvl.toUpperCase())}</p><p class="text-xs font-bold mt-0.5">${esc(statusText)}</p></div>`;
  }).join("");
  const myEnrollments = (state.allDjEnrollments || []).filter((e) => e.disciple_id === discipleDoc.id);
  const visibleOfferings = getVisibleDjOfferings(state);
  const offeringsHtml = visibleOfferings.length ? visibleOfferings.map((o) => {
    const levelKey = normalizeDjKey(o.class_key || o.class_name || "come");
    const levelLabel = o.class_name || (levelKey.charAt(0).toUpperCase() + levelKey.slice(1));
    const isOpen = isRegistrationOpen(o, todayISO);
    const isDone = String(o.status || "").toLowerCase() === "completed";
    const myEnr = myEnrollments.find((e) => e.offering_id === o.id);
    const statusTag = myEnr ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900">${esc(myEnr.status || "Enrolled")}</span>` : isOpen ? `<button type="button" onclick="window.enrollDjFromMyPortal('${esc(o.id)}')" class="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[10px]">Enroll</button>` : `<span class="text-[10px] text-slate-400 font-semibold">${isDone ? "Completed" : "Closed"}</span>`;
    return `<div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"><div class="space-y-0.5"><div class="flex items-center gap-2 flex-wrap"><span class="font-bold text-slate-900">${esc(o.class_title || `${levelLabel} Class`)}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800">DJ: ${esc(levelLabel)}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isDone ? "bg-slate-200 text-slate-700" : isOpen ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}">${isDone ? "COMPLETED" : isOpen ? "OPEN" : "CLOSED"}</span></div><p class="text-[11px] text-slate-600">Facilitator: <strong>${esc(getFacilitatorDisplayName(o, state.allDisciples))}</strong>${(o.registration_open_date || o.registration_close_date) ? ` • Reg: ${esc(formatDisplayDate(o.registration_open_date || ""))} → ${esc(formatDisplayDate(o.registration_close_date || ""))}` : ""}</p></div><div class="shrink-0">${statusTag}</div></div>`;
  }).join("") : `<p class="text-xs text-slate-500">No visible DJ classes published yet.</p>`;
  container.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3"><div class="flex items-center justify-between gap-2 flex-wrap"><div><h3 class="font-bold text-sm text-slate-900">🎓 My Discipleship Journey (DJ) Progress & Classes</h3><p class="text-[11px] text-slate-500">Your completed levels and published DJ classes with facilitator details</p></div>${highestCompleted === "lead" ? `<span class="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900">🏆 ALL DJ LEVELS COMPLETED</span>` : ""}</div><div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${progressBadgesHtml}</div><div class="space-y-2 pt-1">${offeringsHtml}</div></div>`;
}
