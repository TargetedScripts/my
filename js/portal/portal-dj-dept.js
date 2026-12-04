/*
Nama Script: js/portal/portal-dj-dept.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-helpers.js
Tujuan Script: Merender tampilan DJ Classes kumulatif, panel Department Roster Control untuk Head of Dept, dan panel DJ Facilitator.
*/

import { esc as escPortal, formatDisplayDate as formatPortalDate, getCumulativeDjProgress, getDiscipleDjStage } from "./portal-helpers.js";

const DJ_STAGES = [
  { key: "come", label: "DJ 1: Come" },
  { key: "grow", label: "DJ 2: Grow" },
  { key: "serve", label: "DJ 3: Serve" },
  { key: "lead", label: "DJ 4: Lead" }
];

function djBadgeClass(val) {
  if (val === "Completed") return "bg-emerald-100 text-emerald-800";
  if (val === "In Progress") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-600";
}

function resolveDeptName(departments = [], deptId = "") {
  const found = (departments || []).find(d => d.id === deptId);
  return found?.name || deptId || "-";
}

export function renderDjClassesSection(state) {
  const box = document.getElementById("portal-dj-classes");
  if (!box) return;
  const progress = getCumulativeDjProgress(state.profile || {});
  const stageCards = DJ_STAGES.map(st => {
    const val = progress[st.key] || "Not Started";
    return `<div class="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between text-xs"><span class="font-bold text-slate-900">${st.label}</span><span class="px-2.5 py-0.5 rounded-full font-semibold ${djBadgeClass(val)}">${escPortal(val)}</span></div>`;
  }).join("");
  const classesHtml = state.djClasses.length
    ? state.djClasses.map(c => `<div class="p-3 rounded-xl border border-slate-200 bg-white text-xs space-y-1"><div class="flex justify-between"><span class="font-bold text-slate-900">${escPortal(c.title || "DJ Class")}</span><span class="font-mono text-slate-500">${escPortal(formatPortalDate(c.class_date || c.date))}</span></div>${c.facilitator ? `<p class="text-slate-600">Facilitator: ${escPortal(c.facilitator)}</p>` : ""}</div>`).join("")
    : `<p class="text-xs text-slate-500">No upcoming DJ class sessions scheduled.</p>`;
  box.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">${stageCards}</div><div class="space-y-2">${classesHtml}</div>`;
}

export function renderHeadOfDeptPanel(state) {
  const panel = document.getElementById("portal-head-dept-panel");
  const listEl = document.getElementById("portal-dept-roster-list");
  if (!panel || !listEl) return;
  const sysRole = String(state.profile?.system_role || state.currentUser?.system_role || "").toLowerCase();
  const email = String(state.currentUser?.email || "").trim().toLowerCase();
  const managedDepts = state.departments.filter(d => String(d.lead_emails ?? d.lead_email ?? d.head_email ?? "")
    .split(/[,;\n]+/).map(s => s.trim().toLowerCase()).includes(email));
  const isHead = sysRole.includes("head") || sysRole.includes("admin") || managedDepts.length > 0;
  panel.classList.toggle("hidden", !isHead);
  if (!isHead) return;
  const deptIds = new Set(managedDepts.map(d => d.id));
  const deptRows = deptIds.size ? state.rosters.filter(r => deptIds.has(r.department_id)) : state.rosters;
  listEl.innerHTML = deptRows.length
    ? deptRows.slice(0, 15).map(r => `<div class="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"><div><span class="font-mono font-bold">${escPortal(formatPortalDate(r.service_date || r.date))}</span> • <span class="font-semibold">${escPortal(r.member_name || r.full_name || "-")}</span> <span class="text-slate-500">(${escPortal(r.role_name || r.role || "-")})</span></div><span class="text-[11px] text-slate-500">${escPortal(resolveDeptName(state.departments, r.department_id))}</span></div>`).join("")
    : `<p class="text-xs text-slate-500">No department roster entries found.</p>`;
}

export function renderDjFacilitatorPanel(state) {
  const panel = document.getElementById("portal-dj-facilitator-panel");
  const listEl = document.getElementById("portal-dj-facilitator-list");
  if (!panel || !listEl) return;
  const sysRole = String(state.profile?.system_role || state.currentUser?.system_role || "").toLowerCase();
  const isFacilitator = sysRole.includes("facilitator") || sysRole.includes("admin") || sysRole.includes("pastor");
  panel.classList.toggle("hidden", !isFacilitator);
  if (!isFacilitator) return;
  listEl.innerHTML = state.disciples.length
    ? state.disciples.slice(0, 20).map(d => `<div class="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"><span class="font-semibold text-slate-900">${escPortal(d.full_name || "Member")}</span><span class="text-[11px] font-semibold text-indigo-700">${escPortal(getDiscipleDjStage(d))}</span></div>`).join("")
    : `<p class="text-xs text-slate-500">No disciples records available.</p>`;
}
