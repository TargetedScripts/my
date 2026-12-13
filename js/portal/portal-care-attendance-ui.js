/**
 * Nama Script: js/portal/portal-care-attendance-ui.js
 * File Terkoneksi / Dipakai: js/portal/portal-care-attendance-service.js, js/portal/portal-helpers.js
 * Tujuan Script: Merender dan mengelola tab Sunday Attendance di bawah Care & Growth dengan perhitungan dinamis (termasuk Adjustment +/-), urutan A-Z stabil, dan penyimpanan Firestore.
 */

import { esc, formatDisplayDate } from "./portal-helpers.js";
import {
  canEditSundayAttendance,
  getSundayDateOptions,
  loadSundayAttendanceRecord,
  saveSundayAttendanceRecord
} from "./portal-care-attendance-service.js";

const uiState = {
  selectedDate: "",
  presentSet: new Set(),
  visitors: 0,
  kids: 0,
  adjustment: 0,
  notes: "",
  searchQuery: "",
  statusMsg: "",
  statusError: false,
  loadedForDate: ""
};

function getSortedMembers(state = {}) {
  return [...(state.allDisciples || [])]
    .filter((d) => (d.status || "Active") === "Active")
    .sort((a, b) => String(a.full_name || "").localeCompare(String(b.full_name || "")));
}

function formatSignedInt(num) {
  const n = Math.trunc(Number(num) || 0);
  return n > 0 ? `+${n}` : `${n}`;
}

function computeTotal() {
  return Math.max(0, uiState.presentSet.size + uiState.visitors + uiState.kids + uiState.adjustment);
}

function updateSummaryBar(container, totalMembers) {
  const bar = container.querySelector("#care-att-summary-badge");
  if (!bar) return;
  const membersCount = uiState.presentSet.size;
  const adjPart = uiState.adjustment !== 0 ? ` • Adj: ${formatSignedInt(uiState.adjustment)}` : "";
  bar.textContent = `Members: ${membersCount}/${totalMembers} • Visitors: ${uiState.visitors} • Kids: ${uiState.kids}${adjPart} • Total: ${computeTotal()}`;
}

function buildMemberCardsHtml(members = [], canEdit = false) {
  const q = uiState.searchQuery.trim().toLowerCase();
  const filtered = q
    ? members.filter((m) =>
        `${m.full_name || ""} ${m.member_id || ""}`.toLowerCase().includes(q)
      )
    : members;

  if (!filtered.length) {
    return `<p class="text-xs text-slate-500 py-4 text-center">No matching members found.</p>`;
  }

  return `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">${filtered
    .map((m) => {
      const checked = uiState.presentSet.has(String(m.id));
      const btnStyle = checked
        ? "bg-emerald-600 text-white border-emerald-600"
        : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200";
      const disAttr = canEdit ? "" : "disabled";
      return `<div class="p-3 rounded-xl bg-white border ${checked ? "border-emerald-300" : "border-slate-200"} flex items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="text-xs font-bold text-slate-900 truncate">${esc(m.full_name || "Member")}</p>
          <p class="text-[11px] font-mono text-slate-500 truncate">${esc(m.member_id || "-")}</p>
        </div>
        <button type="button" data-att-toggle-id="${esc(m.id)}" ${disAttr} class="px-3 py-1.5 rounded-lg border text-xs font-bold shrink-0 transition ${btnStyle}">${checked ? "Checked-in" : "Check-in"}</button>
      </div>`;
    })
    .join("")}</div>`;
}

function renderCardsOnly(container, state, canEdit) {
  const listWrap = container.querySelector("#care-att-members-list");
  if (!listWrap) return;
  const allMembers = getSortedMembers(state);
  listWrap.innerHTML = buildMemberCardsHtml(allMembers, canEdit);
  updateSummaryBar(container, allMembers.length);
}

export async function renderSundayAttendancePanel(container, state) {
  if (!container) return;
  const canEdit = canEditSundayAttendance(state?.profile);
  const dateInfo = getSundayDateOptions(state);
  const activeDate = uiState.selectedDate || dateInfo.lockedDate || dateInfo.options[0]?.iso || "";
  uiState.selectedDate = activeDate;

  if (activeDate && uiState.loadedForDate !== activeDate) {
    const rec = await loadSundayAttendanceRecord(activeDate);
    uiState.presentSet = new Set(rec.presentIds);
    uiState.visitors = rec.visitors;
    uiState.kids = rec.kids;
    uiState.adjustment = rec.adjustment;
    uiState.notes = rec.notes;
    uiState.loadedForDate = activeDate;
  }

  const allMembers = getSortedMembers(state);
  const adjPart = uiState.adjustment !== 0 ? ` • Adj: ${formatSignedInt(uiState.adjustment)}` : "";
  const dateControlHtml = dateInfo.isTodaySunday
    ? `<div class="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-900">${esc(formatDisplayDate(activeDate))}${dateInfo.lockedTitle ? ` — ${esc(dateInfo.lockedTitle)}` : ""}</div>`
    : `<select id="care-att-date-select" ${canEdit ? "" : "disabled"} class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900">${dateInfo.options
        .map((opt) => `<option value="${esc(opt.iso)}" ${opt.iso === activeDate ? "selected" : ""}>${esc(formatDisplayDate(opt.iso))}${opt.title ? ` — ${esc(opt.title)}` : ""}</option>`)
        .join("")}</select>`;

  container.innerHTML = `<div class="space-y-4">
    ${!canEdit ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">View-only mode: only authorized users can update and save Sunday Attendance.</div>` : ""}
    <div class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div class="flex-1 space-y-1">
          <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Service Date</label>
          ${dateControlHtml}
        </div>
        <div id="care-att-summary-badge" class="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 shrink-0">Members: ${uiState.presentSet.size}/${allMembers.length} • Visitors: ${uiState.visitors} • Kids: ${uiState.kids}${adjPart} • Total: ${computeTotal()}</div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
        <div><label class="block text-[11px] font-bold text-slate-700 mb-1">Search Member</label><input id="care-att-search" type="text" value="${esc(uiState.searchQuery)}" placeholder="Filter name..." class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" /></div>
        <div><label class="block text-[11px] font-bold text-slate-700 mb-1">Visitors / Guests</label><input id="care-att-visitors" type="number" min="0" value="${esc(String(uiState.visitors))}" ${canEdit ? "" : "disabled"} class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" /></div>
        <div><label class="block text-[11px] font-bold text-slate-700 mb-1">Kids / Sunday School</label><input id="care-att-kids" type="number" min="0" value="${esc(String(uiState.kids))}" ${canEdit ? "" : "disabled"} class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" /></div>
        <div><label class="block text-[11px] font-bold text-slate-700 mb-1">Adjustment (+/-)</label><input id="care-att-adjustment" type="number" step="1" value="${esc(String(uiState.adjustment))}" placeholder="e.g. +5 or -2" ${canEdit ? "" : "disabled"} class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" /></div>
        <div><label class="block text-[11px] font-bold text-slate-700 mb-1">Service Notes</label><input id="care-att-notes" type="text" value="${esc(uiState.notes)}" placeholder="e.g., Unregistered / Rainy" ${canEdit ? "" : "disabled"} class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" /></div>
      </div>
      <div class="flex items-center justify-between gap-2 pt-1">
        <span id="care-att-status" class="text-xs font-semibold ${uiState.statusError ? "text-rose-600" : "text-emerald-700"}">${esc(uiState.statusMsg)}</span>
        ${canEdit ? `<button id="care-att-save-btn" type="button" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">Save Attendance Record</button>` : ""}
      </div>
    </div>
    <div id="care-att-members-list">${buildMemberCardsHtml(allMembers, canEdit)}</div>
  </div>`;

  if (!container.dataset.attBound) {
    container.dataset.attBound = "true";
    container.addEventListener("input", (e) => {
      if (e.target.id === "care-att-search") {
        uiState.searchQuery = e.target.value || "";
        renderCardsOnly(container, state, canEdit);
      } else if (e.target.id === "care-att-visitors") {
        uiState.visitors = Math.max(0, Number(e.target.value) || 0);
        updateSummaryBar(container, getSortedMembers(state).length);
      } else if (e.target.id === "care-att-kids") {
        uiState.kids = Math.max(0, Number(e.target.value) || 0);
        updateSummaryBar(container, getSortedMembers(state).length);
      } else if (e.target.id === "care-att-adjustment") {
        uiState.adjustment = Math.trunc(Number(e.target.value) || 0);
        updateSummaryBar(container, getSortedMembers(state).length);
      } else if (e.target.id === "care-att-notes") {
        uiState.notes = e.target.value || "";
      }
    });

    container.addEventListener("change", async (e) => {
      if (e.target.id !== "care-att-date-select") return;
      uiState.selectedDate = e.target.value || "";
      uiState.loadedForDate = "";
      uiState.statusMsg = "";
      await renderSundayAttendancePanel(container, state);
    });

    container.addEventListener("click", async (e) => {
      const toggleBtn = e.target.closest("button[data-att-toggle-id]");
      if (toggleBtn) {
        if (!canEdit) return;
        const id = String(toggleBtn.dataset.attToggleId || "");
        if (!id) return;
        if (uiState.presentSet.has(id)) uiState.presentSet.delete(id);
        else uiState.presentSet.add(id);
        renderCardsOnly(container, state, canEdit);
        return;
      }

      if (e.target.closest("#care-att-save-btn")) {
        if (!canEdit) return;
        const saveBtn = container.querySelector("#care-att-save-btn");
        if (saveBtn) saveBtn.disabled = true;
        try {
          const serviceTitle = dateInfo.isTodaySunday
            ? dateInfo.lockedTitle
            : (dateInfo.options.find((o) => o.iso === uiState.selectedDate)?.title || "");
          await saveSundayAttendanceRecord({
            serviceDate: uiState.selectedDate,
            serviceTitle,
            presentIds: Array.from(uiState.presentSet),
            visitors: uiState.visitors,
            kids: uiState.kids,
            adjustment: uiState.adjustment,
            notes: uiState.notes,
            updatedBy: state?.profile?.email || state?.profile?.discipleDoc?.full_name || ""
          });
          uiState.statusError = false;
          uiState.statusMsg = `Attendance saved for ${formatDisplayDate(uiState.selectedDate)} (Total: ${computeTotal()}).`;
        } catch (err) {
          console.error("[portal-care-attendance-ui] Save failed:", err);
          uiState.statusError = true;
          uiState.statusMsg = "Failed to save attendance record.";
        } finally {
          if (saveBtn) saveBtn.disabled = false;
          const statusEl = container.querySelector("#care-att-status");
          if (statusEl) {
            statusEl.className = `text-xs font-semibold ${uiState.statusError ? "text-rose-600" : "text-emerald-700"}`;
            statusEl.textContent = uiState.statusMsg;
          }
        }
      }
    });
  }
}
