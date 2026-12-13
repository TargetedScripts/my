/**
 * Nama Script: js/portal/portal-unavailable-dates-box.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js, js/db-dj-class.js, js/db-roster.js
 * Tujuan Script: Merender dan mengelola My Unavailable Dates dalam bentuk kartu accordion bagi anggota yang terlibat pelayanan di sub-tab Profile tanpa menggeser urutan DOM saat diklik.
 */

import { esc, formatDisplayDate } from "./portal-helpers.js";
import { getAucklandTodayISO } from "../db-dj-class.js";
import { addUnavailability, deleteUnavailability } from "../db-roster.js";
import { userServesInMinistry } from "./portal-profile-layout.js";

const BOX_ID = "myportal-unavailable-dates-box";

function getOrCreateSingleBox() {
  const existing = Array.from(document.querySelectorAll(`#${BOX_ID}`));
  const primary = existing[0] || document.createElement("div");
  primary.id = BOX_ID;
  existing.slice(1).forEach((dup) => dup.remove());
  return primary;
}

function buildListHtml(blockouts = []) {
  if (!blockouts.length) {
    return `<p class="text-xs text-slate-500">No upcoming unavailable dates recorded.</p>`;
  }
  return `<div class="space-y-2">${blockouts
    .map((b) => {
      const rangeLabel =
        !b.end_date || b.start_date === b.end_date
          ? formatDisplayDate(b.start_date)
          : `${formatDisplayDate(b.start_date)} → ${formatDisplayDate(b.end_date)}`;
      return `<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
        <div>
          <span class="font-mono font-bold text-rose-700">${esc(rangeLabel)}</span>
          ${b.reason ? `<span class="text-slate-600 ml-1.5">— ${esc(b.reason)}</span>` : ""}
        </div>
        <button type="button" data-remove-unavail-id="${esc(b.id)}" class="text-rose-600 hover:underline font-semibold shrink-0">Remove</button>
      </div>`;
    })
    .join("")}</div>`;
}

export function hideUnavailableDatesBox() {
  document.querySelectorAll(`#${BOX_ID}`).forEach((el) => el.classList.add("hidden"));
}

export function renderUnavailableDatesBox(memberBody, state, onRefresh) {
  if (!memberBody) return;
  const dDoc = state?.profile?.discipleDoc;
  const serves = userServesInMinistry(state, dDoc || {});
  if (state?.activeMySubtab !== "profile" || !dDoc || dDoc._isAdminFallback || !serves) {
    hideUnavailableDatesBox();
    return;
  }

  const box = getOrCreateSingleBox();
  const isOpen = box.dataset.open === "true";
  const count = Array.isArray(state.myBlockouts) ? state.myBlockouts.length : 0;
  const todayISO = getAucklandTodayISO();

  box.className = "bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm";
  box.classList.remove("hidden");
  box.innerHTML = `
    <button type="button" data-unavail-accordion-toggle="true" aria-expanded="${String(isOpen)}" class="w-full flex items-center justify-between gap-2 text-left">
      <span class="font-bold text-sm text-slate-900">📅 My Unavailable Dates</span>
      <span class="inline-flex items-center gap-2 text-xs text-slate-600">
        <span class="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[11px]">${count} date${count === 1 ? "" : "s"}</span>
        <span class="font-mono text-slate-500">${isOpen ? "−" : "+"}</span>
      </span>
    </button>
    <div data-unavail-accordion-body="true" class="${isOpen ? "" : "hidden "}mt-3 pt-3 border-t border-slate-100 space-y-3">
      <form id="form-profile-unavailable" class="grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input id="prof-unavail-from" type="date" min="${esc(todayISO)}" required class="px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
        <input id="prof-unavail-to" type="date" min="${esc(todayISO)}" class="px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
        <input id="prof-unavail-reason" type="text" placeholder="Reason (optional)" class="px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
        <button type="submit" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">Add Date</button>
      </form>
      <div id="prof-unavail-status" class="text-xs font-medium text-emerald-700"></div>
      ${buildListHtml(state.myBlockouts || [])}
    </div>
  `;

  if (!box.dataset.unavailBound) {
    box.dataset.unavailBound = "true";
    box.addEventListener("click", async (e) => {
      if (e.target.closest("[data-unavail-accordion-toggle]")) {
        box.dataset.open = box.dataset.open === "true" ? "false" : "true";
        renderUnavailableDatesBox(memberBody, state, onRefresh);
        return;
      }
      const removeBtn = e.target.closest("button[data-remove-unavail-id]");
      if (!removeBtn) return;
      const docId = removeBtn.dataset.removeUnavailId;
      if (!docId) return;
      removeBtn.disabled = true;
      try {
        await deleteUnavailability(docId);
        state.myBlockouts = (state.myBlockouts || []).filter((b) => b.id !== docId);
        renderUnavailableDatesBox(memberBody, state, onRefresh);
        if (typeof onRefresh === "function") await onRefresh();
      } catch (err) {
        console.error("[portal-unavailable-dates-box] Failed to remove date:", err);
        removeBtn.disabled = false;
      }
    });

    box.addEventListener("submit", async (e) => {
      if (e.target.id !== "form-profile-unavailable") return;
      e.preventDefault();
      const activeDoc = state?.profile?.discipleDoc;
      if (!activeDoc || activeDoc._isAdminFallback) return;
      const fromEl = document.getElementById("prof-unavail-from");
      const toEl = document.getElementById("prof-unavail-to");
      const reasonEl = document.getElementById("prof-unavail-reason");
      const statusEl = document.getElementById("prof-unavail-status");
      const startDate = (fromEl?.value || "").trim();
      const endDate = (toEl?.value || "").trim() || startDate;
      const reason = (reasonEl?.value || "").trim();
      if (!startDate) return;
      if (endDate < startDate) {
        if (statusEl) { statusEl.className = "text-xs font-medium text-rose-600"; statusEl.textContent = "'To Date' cannot be earlier than 'From Date'."; }
        return;
      }
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const added = await addUnavailability({
          disciple_id: activeDoc.id,
          disciple_name: activeDoc.full_name,
          start_date: startDate,
          end_date: endDate,
          reason
        });
        state.myBlockouts = [
          ...(state.myBlockouts || []),
          { id: added?.id || `${Date.now()}`, disciple_id: activeDoc.id, start_date: startDate, end_date: endDate, reason }
        ].sort((a, b) => String(a.start_date || "").localeCompare(String(b.start_date || "")));
        box.dataset.open = "true";
        renderUnavailableDatesBox(memberBody, state, onRefresh);
        const nextStatus = document.getElementById("prof-unavail-status");
        if (nextStatus) { nextStatus.className = "text-xs font-medium text-emerald-700"; nextStatus.textContent = "Unavailable date saved."; }
        if (typeof onRefresh === "function") await onRefresh();
      } catch (err) {
        console.error("[portal-unavailable-dates-box] Failed to save date:", err);
        if (statusEl) { statusEl.className = "text-xs font-medium text-rose-600"; statusEl.textContent = "Failed to save unavailable date."; }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (!box.parentElement) memberBody.appendChild(box);
}
