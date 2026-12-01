/**
 * Nama Script: js/ui/portal-public-dj.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui/portal-public-sections.js; memakai ../utils/format-helpers.js dan ../db-dj-class.js
 * Tujuan Script: Merender daftar kelas publik Discipleship Journey (DJ) pada Church Portal dengan format tanggal dd/mm/yyyy.
 */

import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";
import {
  DJ_LEVEL_ORDER,
  normalizeDjKey,
  getAucklandTodayISO,
  isDjOfferingDisabled,
  isDjOfferingHidden,
  isRegistrationOpen
} from "../db-dj-class.js";

function getDjLevelBadgeClass(levelKey) {
  const l = normalizeDjKey(levelKey);
  if (l === "lead") return "bg-purple-100 text-purple-900 border-purple-200";
  if (l === "serve") return "bg-blue-100 text-blue-900 border-blue-200";
  if (l === "grow") return "bg-emerald-100 text-emerald-900 border-emerald-200";
  return "bg-amber-100 text-amber-900 border-amber-200";
}

function getPrereqLabel(levelKey) {
  const idx = DJ_LEVEL_ORDER.indexOf(normalizeDjKey(levelKey));
  return idx <= 0 ? "None" : DJ_LEVEL_ORDER[idx - 1].toUpperCase();
}

function getFacilitatorName(offering, allDisciples) {
  if (String(offering?.facilitator_name || "").trim()) return String(offering.facilitator_name).trim();
  const facId = String(offering?.facilitator_id || "").trim();
  const facEmail = String(offering?.facilitator_email || "").trim().toLowerCase();
  const matched = (allDisciples || []).find(
    d => (facId && d.id === facId) || (facEmail && String(d.email || "").trim().toLowerCase() === facEmail)
  );
  return matched?.full_name || facEmail || "TBA";
}

export function renderPublicDjClasses({ djOfferings = [], allDjEnrollments = [], allDisciples = [], discipleDoc = null, errorMessage = "" }) {
  const container = document.getElementById("public-dj-classes-section");
  if (!container) return;
  if (errorMessage) {
    container.innerHTML = `<div class="bg-white p-4 rounded-2xl border border-red-200 text-xs text-red-700">Error: ${escapeHtml(errorMessage)}</div>`;
    return;
  }

  const todayISO = getAucklandTodayISO();
  const isMember = Boolean(discipleDoc?.id) && !discipleDoc?._isAdminFallback;
  const visible = djOfferings.filter(o => !isDjOfferingHidden(o) && !isDjOfferingDisabled(o));

  const cardsHtml = visible.length
    ? visible.map(o => {
        const isOpen = isRegistrationOpen(o, todayISO);
        const isDone = String(o.status || "").toLowerCase() === "completed";
        const chapters = Array.isArray(o.chapters) ? o.chapters : [];
        const doneCount = chapters.filter(c => c.completed === true).length;
        const enrolledCount = allDjEnrollments.filter(e => e.offering_id === o.id).length;
        const levelKey = normalizeDjKey(o.class_key || o.class_name || "come");
        const levelLabel = o.class_name || (levelKey.charAt(0).toUpperCase() + levelKey.slice(1));
        const alreadyEnrolled = isMember && allDjEnrollments.some(e => e.offering_id === o.id && e.disciple_id === discipleDoc.id);
        const actionHtml = alreadyEnrolled
          ? `<span class="text-[11px] text-blue-700 font-semibold">Enrolled in this class</span>`
          : isOpen
          ? `<button type="button" data-enroll-dj="${escapeHtml(o.id)}" class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px]">Enroll Class</button>`
          : `<span class="text-[11px] text-slate-400 font-medium">${isDone ? "Class finished" : "Registration closed"}</span>`;

        const openLabel = o.registration_open_date ? formatDateAuckland(o.registration_open_date, "-") : "-";
        const closeLabel = o.registration_close_date ? formatDateAuckland(o.registration_close_date, "-") : "-";
        const statusCls = isDone ? "bg-slate-200 text-slate-700" : isOpen ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800";
        const statusTxt = isDone ? "COMPLETED" : isOpen ? "OPEN" : "CLOSED";

        return `
          <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded-full border font-bold text-[10px] ${getDjLevelBadgeClass(levelKey)}">DJ: ${escapeHtml(levelLabel)}</span>
              <span class="px-2 py-0.5 rounded-full font-extrabold text-[10px] ${statusCls}">${statusTxt}</span>
            </div>
            <h4 class="font-bold text-sm text-slate-900">${escapeHtml(o.class_title || `${levelLabel} Class`)}</h4>
            <p class="text-[11px] text-slate-700">Facilitator: <strong>${escapeHtml(getFacilitatorName(o, allDisciples))}</strong></p>
            <p class="text-[11px] text-slate-600">Prereq: <strong>${escapeHtml(getPrereqLabel(levelKey))}</strong> • Chapters: <strong>${doneCount}/${chapters.length}</strong> • Enrolled: <strong>${enrolledCount}</strong></p>
            <p class="text-[10px] font-mono text-slate-500">Reg: ${escapeHtml(openLabel)} → ${escapeHtml(closeLabel)}</p>
            <div class="pt-1">${actionHtml}</div>
          </div>
        `;
      }).join("")
    : `<p class="text-xs text-slate-500 col-span-full">No visible DJ classes currently published.</p>`;

  container.innerHTML = `
    <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-bold text-sm text-slate-900">Discipleship Journey (DJ) Classes</h3>
          <p class="text-[11px] text-slate-500">Sequential path: ${DJ_LEVEL_ORDER.map(k => k.toUpperCase()).join(" → ")}</p>
        </div>
        <span class="text-[11px] font-semibold text-slate-500">${visible.length} visible</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${cardsHtml}</div>
    </div>
  `;
}
