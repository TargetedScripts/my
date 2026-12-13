/**
 * Nama Script: js/portal/portal-care-icare-ui.js
 * File Terkoneksi / Dipakai: js/portal/portal-subtab-care-growth.js, js/portal/portal-care-icare-service.js, js/portal/portal-helpers.js
 * Tujuan Script: Merender antarmuka iCare Connect (form tambah/edit kelompok di kiri, daftar kelompok aktif & jemaat belum tergabung di kanan) dengan aturan 1 jemaat maksimal 1 iCare.
 */

import { esc } from "./portal-helpers.js";
import {
  canEditICareConnect,
  fetchAllICareGroups,
  saveICareGroupAndSyncDisciples,
  deleteICareGroupAndClearDisciples
} from "./portal-care-icare-service.js";

const uiState = {
  editingId: "",
  name: "",
  leaderId: "",
  schedule: "",
  location: "",
  selectedMembers: new Set(),
  memberFilter: "",
  statusMsg: "",
  statusError: false
};

function resetFormState() {
  uiState.editingId = "";
  uiState.name = "";
  uiState.leaderId = "";
  uiState.schedule = "";
  uiState.location = "";
  uiState.selectedMembers = new Set();
  uiState.memberFilter = "";
}

function getActiveDisciplesSorted(state = {}) {
  return [...(state.allDisciples || [])]
    .filter((d) => (d.status || "Active") === "Active")
    .sort((a, b) => String(a.full_name || "").localeCompare(String(b.full_name || "")));
}

function buildMemberChecklistHtml(disciples = [], groups = []) {
  const groupByMember = new Map();
  groups.forEach((g) => {
    if (g.id === uiState.editingId) return;
    (g.member_ids || []).forEach((id) => groupByMember.set(String(id), g.name || "Other iCare"));
  });

  const q = uiState.memberFilter.trim().toLowerCase();
  const filtered = q ? disciples.filter((d) => String(d.full_name || "").toLowerCase().includes(q)) : disciples;
  if (!filtered.length) return `<p class="text-xs text-slate-500 p-2">No matching disciples.</p>`;

  return filtered
    .map((d) => {
      const id = String(d.id);
      const checked = uiState.selectedMembers.has(id);
      const otherGroup = groupByMember.get(id);
      return `<label class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${checked ? "bg-emerald-50 border-emerald-300" : "bg-white border-slate-200"} cursor-pointer text-xs">
        <span class="flex items-center gap-2 min-w-0">
          <input type="checkbox" data-icare-member-id="${esc(id)}" ${checked ? "checked" : ""} class="rounded border-slate-300 text-slate-900" />
          <span class="font-medium text-slate-800 truncate">${esc(d.full_name || "Member")}</span>
        </span>
        ${otherGroup ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">In: ${esc(otherGroup)}</span>` : ""}
      </label>`;
    })
    .join("");
}

function buildGroupsListHtml(groups = [], disciples = [], canEdit = false) {
  const nameMap = new Map(disciples.map((d) => [String(d.id), d.full_name || "Member"]));
  const assignedIds = new Set();
  groups.forEach((g) => (g.member_ids || []).forEach((id) => assignedIds.add(String(id))));
  const unassigned = disciples.filter((d) => !assignedIds.has(String(d.id)));

  const groupCards = groups.length
    ? groups
        .map((g) => {
          const members = (g.member_ids || []).map((id) => nameMap.get(String(id)) || String(id));
          return `<div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h4 class="font-bold text-sm text-slate-900">🏡 ${esc(g.name || "iCare Group")}</h4>
                <p class="text-xs text-slate-600">Leader: <strong>${esc(g.leader_name || nameMap.get(String(g.leader_id || "")) || "TBA")}</strong></p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-slate-700">${members.length} members</span>
                ${canEdit ? `<button type="button" data-icare-edit-id="${esc(g.id)}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-800">Edit</button><button type="button" data-icare-delete-id="${esc(g.id)}" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-700">Delete</button>` : ""}
              </div>
            </div>
            <div class="flex flex-wrap gap-3 text-[11px] text-slate-500">
              ${g.schedule ? `<span>🕒 ${esc(g.schedule)}</span>` : ""}
              ${g.location ? `<span>📍 ${esc(g.location)}</span>` : ""}
            </div>
            <div class="flex flex-wrap gap-1.5 pt-1">${members.length ? members.map((m) => `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-medium text-slate-700">${esc(m)}</span>`).join("") : `<span class="text-[11px] text-slate-400">No members assigned yet.</span>`}</div>
          </div>`;
        })
        .join("")
    : `<div class="bg-white p-5 rounded-2xl border border-slate-200 text-xs text-slate-500">No iCare cell groups created yet.</div>`;

  const unassignedBox = `<div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
    <div class="flex items-center justify-between gap-2">
      <h4 class="font-bold text-xs uppercase tracking-wider text-slate-700">Not Yet in Any iCare</h4>
      <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">${unassigned.length} members</span>
    </div>
    <div class="flex flex-wrap gap-1.5">${unassigned.length ? unassigned.map((d) => `<span class="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-[11px] text-slate-600">${esc(d.full_name || "Member")}</span>`).join("") : `<span class="text-xs text-emerald-700 font-semibold">All active members are connected to an iCare group!</span>`}</div>
  </div>`;

  return `<div class="space-y-3">${groupCards}${unassignedBox}</div>`;
}

export async function renderICareConnectPanel(container, state) {
  if (!container) return;
  const canEdit = canEditICareConnect(state?.profile);
  if (!Array.isArray(state.iCareGroups) || !state._iCareLoaded) {
    state.iCareGroups = await fetchAllICareGroups();
    state._iCareLoaded = true;
  }

  const disciples = getActiveDisciplesSorted(state);
  const groups = state.iCareGroups || [];
  const leaderOptions = disciples
    .map((d) => `<option value="${esc(d.id)}" ${String(d.id) === uiState.leaderId ? "selected" : ""}>${esc(d.full_name || "Member")}</option>`)
    .join("");

  const formHtml = canEdit
    ? `<form id="form-icare-connect" class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-sm text-slate-900">${uiState.editingId ? "Edit iCare Cell Group" : "Add iCare Cell Group"}</h3>
          ${uiState.editingId ? `<button type="button" id="btn-icare-cancel-edit" class="text-xs font-semibold text-slate-500 hover:underline">Cancel Edit</button>` : ""}
        </div>
        <input id="icare-name-input" type="text" required value="${esc(uiState.name)}" placeholder="iCare Name (e.g., iCare Hokowhitu)" class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
        <select id="icare-leader-select" class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800"><option value="">— Select iCare Leader —</option>${leaderOptions}</select>
        <input id="icare-schedule-input" type="text" value="${esc(uiState.schedule)}" placeholder="Schedule (e.g., Friday 7:00 PM)" class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
        <input id="icare-location-input" type="text" value="${esc(uiState.location)}" placeholder="Suburb / Host Home" class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
        <div class="space-y-1.5 pt-1">
          <div class="flex items-center justify-between gap-2">
            <label class="text-[11px] font-bold text-slate-700">iCare Members (1 iCare per member)</label>
            <span id="icare-selected-count" class="text-[11px] font-semibold text-slate-500">${uiState.selectedMembers.size} selected</span>
          </div>
          <input id="icare-member-search" type="text" value="${esc(uiState.memberFilter)}" placeholder="Filter member..." class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 text-slate-800" />
          <div id="icare-member-checklist" class="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 rounded-xl border border-slate-200 bg-slate-50">${buildMemberChecklistHtml(disciples, groups)}</div>
        </div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <span class="text-xs font-semibold ${uiState.statusError ? "text-rose-600" : "text-emerald-700"}">${esc(uiState.statusMsg)}</span>
          <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">${uiState.editingId ? "Update iCare Group" : "Save iCare Group"}</button>
        </div>
      </form>`
    : `<div class="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-xs font-semibold text-amber-900">View-only mode: only authorized users can create or edit iCare cell groups.</div>`;

  container.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
    <div class="lg:col-span-5">${formHtml}</div>
    <div class="lg:col-span-7">${buildGroupsListHtml(groups, disciples, canEdit)}</div>
  </div>`;

  if (!container.dataset.icareBound) {
    container.dataset.icareBound = "true";
    container.addEventListener("input", (e) => {
      if (e.target.id === "icare-name-input") uiState.name = e.target.value;
      else if (e.target.id === "icare-schedule-input") uiState.schedule = e.target.value;
      else if (e.target.id === "icare-location-input") uiState.location = e.target.value;
      else if (e.target.id === "icare-member-search") {
        uiState.memberFilter = e.target.value;
        const listEl = container.querySelector("#icare-member-checklist");
        if (listEl) listEl.innerHTML = buildMemberChecklistHtml(getActiveDisciplesSorted(state), state.iCareGroups || []);
      }
    });

    container.addEventListener("change", (e) => {
      if (e.target.id === "icare-leader-select") {
        uiState.leaderId = e.target.value;
        if (uiState.leaderId) uiState.selectedMembers.add(uiState.leaderId);
        const listEl = container.querySelector("#icare-member-checklist");
        if (listEl) listEl.innerHTML = buildMemberChecklistHtml(getActiveDisciplesSorted(state), state.iCareGroups || []);
        const countEl = container.querySelector("#icare-selected-count");
        if (countEl) countEl.textContent = `${uiState.selectedMembers.size} selected`;
      } else if (e.target.dataset?.icareMemberId) {
        const id = String(e.target.dataset.icareMemberId);
        if (e.target.checked) uiState.selectedMembers.add(id);
        else uiState.selectedMembers.delete(id);
        const countEl = container.querySelector("#icare-selected-count");
        if (countEl) countEl.textContent = `${uiState.selectedMembers.size} selected`;
      }
    });

    container.addEventListener("click", async (e) => {
      if (e.target.closest("#btn-icare-cancel-edit")) {
        resetFormState();
        uiState.statusMsg = "";
        await renderICareConnectPanel(container, state);
        return;
      }
      const editBtn = e.target.closest("button[data-icare-edit-id]");
      if (editBtn && canEdit) {
        const g = (state.iCareGroups || []).find((x) => x.id === editBtn.dataset.icareEditId);
        if (!g) return;
        uiState.editingId = g.id;
        uiState.name = g.name || "";
        uiState.leaderId = String(g.leader_id || "");
        uiState.schedule = g.schedule || "";
        uiState.location = g.location || "";
        uiState.selectedMembers = new Set((g.member_ids || []).map(String));
        uiState.statusMsg = "";
        await renderICareConnectPanel(container, state);
        return;
      }
      const delBtn = e.target.closest("button[data-icare-delete-id]");
      if (delBtn && canEdit) {
        const g = (state.iCareGroups || []).find((x) => x.id === delBtn.dataset.icareDeleteId);
        if (!g || !confirm(`Delete "${g.name}" and unassign its members?`)) return;
        delBtn.disabled = true;
        await deleteICareGroupAndClearDisciples(g, state.allDisciples || []);
        if (uiState.editingId === g.id) resetFormState();
        state.iCareGroups = await fetchAllICareGroups();
        uiState.statusError = false;
        uiState.statusMsg = `Deleted ${g.name}.`;
        await renderICareConnectPanel(container, state);
      }
    });

    container.addEventListener("submit", async (e) => {
      if (e.target.id !== "form-icare-connect" || !canEdit) return;
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await saveICareGroupAndSyncDisciples(
          {
            id: uiState.editingId,
            name: uiState.name,
            leaderId: uiState.leaderId,
            schedule: uiState.schedule,
            location: uiState.location,
            memberIds: Array.from(uiState.selectedMembers)
          },
          state.iCareGroups || [],
          state.allDisciples || []
        );
        const savedName = uiState.name;
        resetFormState();
        state.iCareGroups = await fetchAllICareGroups();
        uiState.statusError = false;
        uiState.statusMsg = `Saved "${savedName}" and synced disciples.`;
        await renderICareConnectPanel(container, state);
      } catch (err) {
        console.error("[portal-care-icare-ui] Save failed:", err);
        uiState.statusError = true;
        uiState.statusMsg = err?.message || "Failed to save iCare group.";
        await renderICareConnectPanel(container, state);
      }
    });
  }
}
