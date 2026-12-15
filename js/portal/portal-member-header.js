/**
 * Nama Script: js/portal/portal-member-header.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js, js/db-dj-class.js
 * Tujuan Script: Merender badge progress DJ di header, header profil anggota, serta checklist minat pelayanan.
 */

import { DJ_LEVEL_ORDER } from "../db-dj-class.js";
import { esc, isSystemAdminUser, canManageChurchPortal } from "./portal-helpers.js";

function buildHeaderDjProgressLabel(discipleDoc = {}, djColor = "red") {
  const progress = discipleDoc?.dj_progress && typeof discipleDoc.dj_progress === "object" ? discipleDoc.dj_progress : {};
  const allCompleted = DJ_LEVEL_ORDER.every((lvl) => String(progress[lvl] || "").trim().toLowerCase() === "completed");
  if (allCompleted && Object.keys(progress).length > 0) return `DJ: ${djColor.toUpperCase()} • ALL COMPLETED`;
  const activeItems = [];
  for (const lvl of DJ_LEVEL_ORDER) {
    const rawVal = String(progress[lvl] || "").trim();
    if (!rawVal) continue;
    const low = rawVal.toLowerCase();
    if (low === "in progress" || low === "completed") activeItems.push(`${lvl.toUpperCase()}: ${rawVal.toUpperCase()}`);
  }
  if (!activeItems.length) return `DJ: ${djColor.toUpperCase()} • COME: NOT STARTED`;
  const inProgressOnly = activeItems.filter((item) => item.endsWith(": IN PROGRESS"));
  const chosen = inProgressOnly.length ? inProgressOnly : activeItems.slice(-1);
  return `DJ: ${djColor.toUpperCase()} • ${chosen.join(" • ")}`;
}

export function renderMyProfileHeader(state, discipleDoc) {
  const djColor = String(discipleDoc?.dj_traffic_light || "red").toLowerCase();
  const headerDjStyle = djColor === "green" ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30" : djColor === "amber" ? "bg-amber-500/20 text-amber-300 border-amber-400/30" : "bg-red-500/20 text-red-300 border-red-400/30";
  const headerBadge = document.getElementById("header-dj-badge");
  if (headerBadge) {
    headerBadge.className = `text-[10px] px-2 py-0.5 rounded font-bold border ${headerDjStyle}`;
    headerBadge.textContent = buildHeaderDjProgressLabel(discipleDoc, djColor);
    headerBadge.classList.remove("hidden");
  }
  const nameEl = document.getElementById("my-profile-name");
  const metaEl = document.getElementById("my-profile-meta");
  if (!nameEl || !metaEl) return;
  const djBadgeClass = djColor === "green" ? "bg-emerald-100 text-emerald-800 border-emerald-200" : djColor === "amber" ? "bg-amber-100 text-amber-800 border-amber-200" : "bg-red-100 text-red-800 border-red-200";
  const confirmedCount = (state.myDuties || []).filter((d) => d.status === "Confirmed").length;
  const roleScopeBadge = isSystemAdminUser(state.profile) || canManageChurchPortal(state.profile)
    ? `<span class="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-900 text-amber-400">🛡️ SYSTEM ADMIN (ALL ROSTERS)</span>`
    : state.managedDepartments.length > 0 ? `<span class="px-2 py-0.5 rounded-full font-bold text-[10px] bg-blue-100 text-blue-900 border border-blue-200">👑 HEAD OF DEPT: ${esc(state.managedDepartments.map((d) => d.name).join(", "))}</span>` : "";
  nameEl.textContent = discipleDoc.full_name || "Member";
  metaEl.innerHTML = `<span class="inline-flex flex-wrap items-center gap-2 mt-1"><span class="font-mono font-semibold text-slate-700">${esc(discipleDoc.member_id || "Member")}</span><span>•</span><span>${esc(discipleDoc.email || "")}</span><span>•</span><span class="px-2 py-0.5 border rounded-full font-bold text-[10px] ${djBadgeClass}">DJ: ${esc(djColor.toUpperCase())}</span>${roleScopeBadge ? `<span>•</span>${roleScopeBadge}` : ""}<span>•</span><span class="font-semibold text-slate-700">Upcoming Duties: ${(state.myDuties || []).length} (${confirmedCount} Confirmed)</span></span>`;
}

export function renderMyInterestsChecklist(state, savedInterests = []) {
  const container = document.getElementById("my-interests-checklist");
  if (!container) return;
  if (!state.selectableRoles?.length) { container.innerHTML = `<p class="text-[11px] text-slate-500 col-span-full">No ministry roles available yet.</p>`; return; }
  const normalizedSaved = (Array.isArray(savedInterests) ? savedInterests : []).map((s) => String(s || "").trim().toLowerCase()).filter(Boolean);
  container.classList.remove("grid", "grid-cols-1", "sm:grid-cols-2");
  container.classList.add("space-y-3");
  const byDept = new Map();
  state.selectableRoles.forEach((r) => { const k = r._deptName || "General Ministry"; if (!byDept.has(k)) byDept.set(k, []); byDept.get(k).push(r); });
  container.innerHTML = Array.from(byDept.entries()).map(([deptName, deptRoles]) => `
    <div class="space-y-1.5"><p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${esc(deptName)}</p><div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${deptRoles.map((r) => r._isUniversal
      ? `<label class="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-100 rounded-lg border border-slate-200 cursor-not-allowed select-none opacity-85"><span class="flex items-center gap-2 min-w-0"><input type="checkbox" name="my-interest-role" value="${esc(r._label)}" checked disabled class="rounded border-slate-300 text-slate-500" /><span class="text-xs font-medium text-slate-600 truncate">${esc(r._label)}</span></span><span class="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded shrink-0">All</span></label>`
      : `<label class="flex items-center gap-2 px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 hover:border-slate-400 cursor-pointer select-none"><input type="checkbox" name="my-interest-role" value="${esc(r._label)}" ${normalizedSaved.includes(r._label.toLowerCase()) ? "checked" : ""} class="rounded border-slate-300 text-slate-900" /><span class="text-xs font-medium text-slate-800 truncate">${esc(r._label)}</span></label>`
    ).join("")}</div></div>
  `).join("");
}
