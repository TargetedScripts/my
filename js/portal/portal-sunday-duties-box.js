/**
 * Nama Script: js/portal/portal-sunday-duties-box.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js, js/db-portal.js
 * Tujuan Script: Merender My Upcoming Sunday Duties sebagai kartu ringkas yang hanya tampil jika user terlibat pelayanan dan memiliki jadwal tugas pada hari Minggu (zona Pacific/Auckland).
 */

import { esc, formatDisplayDate } from "./portal-helpers.js";
import { respondToAssignment } from "../db-portal.js";

const BOX_ID = "myportal-sunday-duties-box";
const NZ_TZ = "Pacific/Auckland";

function isSundayInAuckland(isoDate = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || "").trim());
  if (!m) return false;
  const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00+12:00`);
  if (Number.isNaN(dt.getTime())) return false;
  const weekday = new Intl.DateTimeFormat("en-NZ", { timeZone: NZ_TZ, weekday: "short" }).format(dt);
  return weekday === "Sun";
}

function userHasMinistryInvolvement(state = {}, discipleDoc = {}) {
  if (Array.isArray(state?.myDuties) && state.myDuties.length > 0) return true;
  if (Array.isArray(state?.managedDepartments) && state.managedDepartments.length > 0) return true;
  const interests = discipleDoc?.ministry_interests;
  if (Array.isArray(interests) && interests.some((x) => String(x || "").trim().length > 0)) return true;
  const depts = discipleDoc?.departments || discipleDoc?.ministries;
  return Array.isArray(depts) && depts.length > 0;
}

function getOrCreateSingleBox() {
  const existing = Array.from(document.querySelectorAll(`#${BOX_ID}`));
  const primary = existing[0] || document.createElement("div");
  primary.id = BOX_ID;
  existing.slice(1).forEach((dup) => dup.remove());
  return primary;
}

export function hideSundayDutiesBox() {
  document.querySelectorAll(`#${BOX_ID}`).forEach((el) => el.classList.add("hidden"));
}

export function renderSundayDutiesBox(memberBody, state, onRefresh) {
  if (!memberBody) return;
  const dDoc = state?.profile?.discipleDoc;
  const involved = userHasMinistryInvolvement(state, dDoc || {});
  const sundayDuties = involved
    ? (state?.myDuties || []).filter((d) => isSundayInAuckland(d?.service_date))
    : [];

  if (state?.activeMySubtab !== "profile" || !dDoc || dDoc._isAdminFallback || !involved || !sundayDuties.length) {
    hideSundayDutiesBox();
    return;
  }

  const box = getOrCreateSingleBox();
  const isOpen = box.dataset.open === "true";
  const serviceTime = state?.churchProfile?.service_time || "4:30 PM";

  const rowsHtml = sundayDuties
    .map((d) => {
      const status = d.status || "Pending";
      const badgeStyle =
        status === "Confirmed"
          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
          : status === "Declined"
            ? "bg-rose-100 text-rose-800 border border-rose-200"
            : "bg-amber-100 text-amber-800 border border-amber-200";
      const deptLabel = d.dept_name || d.department_name || "";
      return `<div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div class="space-y-0.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-300">${esc(formatDisplayDate(d.service_date))}</span>
            <span class="text-[11px] font-semibold text-slate-500">${esc(serviceTime)}</span>
            <span class="font-bold text-slate-900">${esc(d.role_name || "Duty")}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full font-bold ${badgeStyle}">${esc(status)}</span>
          </div>
          ${deptLabel ? `<p class="text-[11px] text-slate-500">Department: <strong class="text-slate-700">${esc(deptLabel)}</strong></p>` : ""}
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" data-sunday-duty-id="${esc(d.id)}" data-sunday-duty-status="Confirmed" class="px-3 py-1.5 rounded-lg text-[11px] font-bold ${status === "Confirmed" ? "bg-emerald-700 text-white" : "bg-emerald-600 hover:bg-emerald-700 text-white"}">Confirm</button>
          <button type="button" data-sunday-duty-id="${esc(d.id)}" data-sunday-duty-status="Declined" class="px-3 py-1.5 rounded-lg text-[11px] font-semibold ${status === "Declined" ? "bg-rose-600 text-white" : "bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700"}">Decline</button>
        </div>
      </div>`;
    })
    .join("");

  box.className = "bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm";
  box.classList.remove("hidden");
  box.innerHTML = `
    <button type="button" data-sunday-duties-toggle="true" aria-expanded="${String(isOpen)}" class="w-full flex items-center justify-between gap-2 text-left">
      <span class="font-bold text-sm text-slate-900">🗓️ My Upcoming Sunday Duties</span>
      <span class="inline-flex items-center gap-2 text-xs text-slate-600">
        <span class="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[11px]">${sundayDuties.length} Sunday${sundayDuties.length === 1 ? "" : "s"}</span>
        <span class="font-mono text-slate-500">${isOpen ? "−" : "+"}</span>
      </span>
    </button>
    <div data-sunday-duties-body="true" class="${isOpen ? "" : "hidden "}mt-3 pt-3 border-t border-slate-100 space-y-2">${rowsHtml}</div>
  `;

  if (!box.dataset.sundayDutiesBound) {
    box.dataset.sundayDutiesBound = "true";
    box.addEventListener("click", async (e) => {
      if (e.target.closest("[data-sunday-duties-toggle]")) {
        box.dataset.open = box.dataset.open === "true" ? "false" : "true";
        renderSundayDutiesBox(memberBody, state, onRefresh);
        return;
      }
      const actionBtn = e.target.closest("button[data-sunday-duty-id]");
      if (!actionBtn) return;
      const dutyId = actionBtn.dataset.sundayDutyId;
      const nextStatus = actionBtn.dataset.sundayDutyStatus;
      if (!dutyId || !nextStatus) return;
      actionBtn.disabled = true;
      try {
        await respondToAssignment(dutyId, nextStatus);
        state.myDuties = (state.myDuties || []).map((item) =>
          item.id === dutyId ? { ...item, status: nextStatus } : item
        );
        box.dataset.open = "true";
        renderSundayDutiesBox(memberBody, state, onRefresh);
        if (typeof onRefresh === "function") await onRefresh();
      } catch (err) {
        console.error("[portal-sunday-duties-box] Failed to respond to duty:", err);
        actionBtn.disabled = false;
      }
    });
  }

  if (!box.parentElement) memberBody.appendChild(box);
}
