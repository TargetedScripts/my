/**
 * Nama Script: js/ui/portal-disciples-ui.js
 * File Terkoneksi / Dipakai: js/services/portal-disciples-service.js, js/ui/portal-disciples-form-ui.js, js/ui/portal-access-rights-ui.js, js/utils/portal-disciples-helpers.js, js/portal/portal-helpers.js
 * Tujuan Script: Mengkoordinasikan hak akses, filter, tampilan direktori jemaat, tambah/edit jemaat, serta pop-up Access Rights di My Portal.
 */

import { fetchAllPortalDisciples, savePortalDisciple } from "../services/portal-disciples-service.js";
import { renderDiscipleModalHtml, readDiscipleFormPayload } from "./portal-disciples-form-ui.js";
import { openAccessRightsModal } from "./portal-access-rights-ui.js";
import { canManagePortalDisciples, fetchSelectableMinistryRoles, isSystemAdminUser } from "../portal/portal-helpers.js";
import {
  DJ_STAGES, escapeHtml as esc, normalizeDiscipleStatus, resolveDiscipleDjStage,
  getDiscipleMinistryInterests, getDisciplePastoralNotes, getDiscipleMissingFields
} from "../utils/portal-disciples-helpers.js";

const CONTAINER_ID = "my-portal-disciples-manager";
const MODAL_HOST_ID = "my-portal-disciple-modal-host";
const state = {
  profile: null, disciples: [], masterRoles: [], searchQuery: "", statusFilter: "all",
  djStageFilter: "all", missingOnly: false, editingId: "", modalOpen: false,
  statusMsg: "", eventsBound: false
};

function getDomHost(id, parentEl = null) {
  let el = document.getElementById(id);
  if (!el && parentEl) { el = document.createElement("div"); el.id = id; parentEl.appendChild(el); }
  return el;
}

function getFilteredDisciples() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.disciples.filter((d) => {
    if (state.statusFilter !== "all" && normalizeDiscipleStatus(d.status).toLowerCase() !== state.statusFilter) return false;
    const djStage = resolveDiscipleDjStage(d);
    if (state.djStageFilter !== "all" && djStage !== state.djStageFilter) return false;
    if (state.missingOnly && getDiscipleMissingFields(d).length === 0) return false;
    if (!q) return true;
    const extra = [...getDiscipleMinistryInterests(d), getDisciplePastoralNotes(d)];
    return [d.full_name, d.nick_name, d.email, d.phone, d.address, d.status, djStage, ...extra]
      .some((val) => String(val || "").toLowerCase().includes(q));
  });
}

function renderCardHtml(d) {
  const missing = getDiscipleMissingFields(d);
  const statusLabel = normalizeDiscipleStatus(d.status);
  const djStage = resolveDiscipleDjStage(d);
  const interests = getDiscipleMinistryInterests(d);
  const notes = getDisciplePastoralNotes(d);
  const showAccessBtn = isSystemAdminUser(state.profile);
  const interestsHtml = interests.length
    ? interests.map((item) => `<span class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-medium">${esc(item)}</span>`).join("")
    : `<span class="text-slate-400 italic text-[11px]">None selected</span>`;

  return `<div class="p-3.5 rounded-xl border ${missing.length ? "border-amber-300 bg-amber-50/30" : "border-slate-200 bg-slate-50/50"} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div class="space-y-1.5 min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-bold text-sm text-slate-900">${esc(d.full_name || d.nick_name || "Unnamed")}</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${statusLabel === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}">${esc(statusLabel)}</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">DJ: ${esc(djStage)}</span>
        ${missing.length ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">Missing: ${esc(missing.join(", "))}</span>` : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Complete</span>`}
      </div>
      <p class="text-slate-600 break-all">Email: <strong>${esc(d.email || "No email")}</strong> • Phone: <strong>${esc(d.phone || "—")}</strong></p>
      <p class="text-slate-600 break-words">Addr: <strong>${esc(d.address || "—")}</strong></p>
      <div class="flex flex-wrap items-center gap-1 pt-0.5"><span class="text-slate-500 font-semibold mr-1">Ministry Interests:</span>${interestsHtml}</div>
      <p class="text-slate-600 break-words"><span class="text-slate-500 font-semibold">Pastoral Notes:</span> ${notes ? `<strong>${esc(notes)}</strong>` : `<span class="text-slate-400 italic">—</span>`}</p>
    </div>
    <div class="flex items-center gap-2 self-start sm:self-center shrink-0">
      ${showAccessBtn ? `<button type="button" data-access-disciple="${esc(d.id)}" class="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 font-semibold">Access Rights</button>` : ""}
      <button type="button" data-edit-disciple="${esc(d.id)}" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-semibold">Edit</button>
    </div>
  </div>`;
}

function renderPanel() {
  const selfBody = document.getElementById("member-selfservice-body");
  const container = getDomHost(CONTAINER_ID, selfBody);
  const modalHost = getDomHost(MODAL_HOST_ID, document.body);
  if (!container) return;
  if (!canManagePortalDisciples(state.profile)) { container.innerHTML = ""; if (modalHost) modalHost.innerHTML = ""; return; }

  const filtered = getFilteredDisciples();
  const activeCount = state.disciples.filter((d) => normalizeDiscipleStatus(d.status) === "Active").length;
  const inactiveCount = state.disciples.length - activeCount;
  const missingEmailCount = state.disciples.filter((d) => !String(d.email || "").trim()).length;
  const missingAddrCount = state.disciples.filter((d) => !String(d.address || "").trim()).length;
  const editingDoc = state.disciples.find((d) => String(d.id) === String(state.editingId)) || null;
  const cardsHtml = filtered.length ? filtered.map(renderCardHtml).join("") : `<div class="p-4 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">No disciple records match the current filter.</div>`;

  container.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-xs">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-400">Authorized Access</span>
        <h3 class="font-bold text-base text-slate-900 mt-1">Disciples Directory &amp; Data Check</h3>
        <p class="text-[11px] text-slate-500">Total: <strong>${state.disciples.length}</strong> (Active: <strong>${activeCount}</strong>, Inactive: <strong>${inactiveCount}</strong>) • Missing Email: <strong>${missingEmailCount}</strong> • Missing Address: <strong>${missingAddrCount}</strong></p>
      </div>
      <div class="flex items-center gap-2">
        ${state.statusMsg ? `<span class="text-emerald-700 font-semibold">${esc(state.statusMsg)}</span>` : ""}
        <button type="button" id="btn-open-add-disciple" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-bold">+ Add Disciple</button>
      </div>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <input id="portal-disciple-search" type="text" value="${esc(state.searchQuery)}" placeholder="Search name, email, phone, address, interest, notes..." class="flex-1 min-w-[200px] px-3 py-1.5 border border-slate-300 rounded-lg" />
      <select id="portal-disciple-status-filter" aria-label="Filter by status" class="px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold text-slate-700">
        <option value="all" ${state.statusFilter === "all" ? "selected" : ""}>All Status (${state.disciples.length})</option>
        <option value="active" ${state.statusFilter === "active" ? "selected" : ""}>Active (${activeCount})</option>
        <option value="inactive" ${state.statusFilter === "inactive" ? "selected" : ""}>Inactive (${inactiveCount})</option>
      </select>
      <select id="portal-disciple-dj-filter" aria-label="Filter by DJ class status" class="px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold text-slate-700">
        <option value="all" ${state.djStageFilter === "all" ? "selected" : ""}>All DJ Stages</option>
        ${DJ_STAGES.map((st) => `<option value="${esc(st)}" ${state.djStageFilter === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
      </select>
      <label class="flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
        <input id="portal-disciple-missing-only" type="checkbox" ${state.missingOnly ? "checked" : ""} /> Show incomplete / missing info only
      </label>
    </div>
    <div class="space-y-2">${cardsHtml}</div>
  </div>`;
  if (modalHost) modalHost.innerHTML = state.modalOpen ? renderDiscipleModalHtml(editingDoc, state.masterRoles) : "";
}

async function reloadAndRender(msg = "") {
  try {
    const [disciples, roles] = await Promise.all([
      fetchAllPortalDisciples(),
      state.masterRoles.length ? Promise.resolve(state.masterRoles) : fetchSelectableMinistryRoles()
    ]);
    state.disciples = disciples;
    state.masterRoles = roles;
    state.statusMsg = msg;
    renderPanel();
  } catch (err) { console.error("[portal-disciples-ui] Failed to load disciples:", err); }
}

function bindEvents() {
  if (state.eventsBound) return;
  state.eventsBound = true;

  document.addEventListener("input", (e) => {
    if (e.target.id !== "portal-disciple-search") return;
    state.searchQuery = e.target.value; renderPanel();
    const el = document.getElementById("portal-disciple-search");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });

  document.addEventListener("change", (e) => {
    if (e.target.id === "portal-disciple-status-filter") { state.statusFilter = e.target.value || "all"; renderPanel(); }
    if (e.target.id === "portal-disciple-dj-filter") { state.djStageFilter = e.target.value || "all"; renderPanel(); }
    if (e.target.id === "portal-disciple-missing-only") { state.missingOnly = Boolean(e.target.checked); renderPanel(); }
  });

  document.addEventListener("click", (e) => {
    if (!canManagePortalDisciples(state.profile)) return;
    const accessId = e.target.closest("[data-access-disciple]")?.dataset.accessDisciple;
    if (accessId) {
      if (!isSystemAdminUser(state.profile)) return;
      const targetDoc = state.disciples.find((d) => String(d.id) === String(accessId));
      if (targetDoc) {
        openAccessRightsModal(state.profile, targetDoc, async () => {
          await reloadAndRender("Access rights updated.");
        });
      }
      return;
    }
    if (e.target.closest("#btn-open-add-disciple")) { state.editingId = ""; state.modalOpen = true; renderPanel(); return; }
    const editId = e.target.closest("[data-edit-disciple]")?.dataset.editDisciple;
    if (editId) { state.editingId = editId; state.modalOpen = true; renderPanel(); return; }
    if (["btn-close-disciple-modal", "btn-cancel-disciple-modal", "portal-disciple-modal"].includes(e.target.id)) {
      state.modalOpen = false; state.editingId = ""; renderPanel();
    }
  });

  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "form-portal-disciple" || !canManagePortalDisciples(state.profile)) return;
    e.preventDefault();
    const payload = readDiscipleFormPayload();
    if (!payload.full_name) return;
    try {
      await savePortalDisciple(state.editingId || null, payload);
      state.modalOpen = false; state.editingId = "";
      await reloadAndRender("Disciple saved.");
    } catch (err) { console.error("[portal-disciples-ui] Failed to save disciple:", err); }
  });
}

export async function initPortalDisciplesUI(profile) {
  state.profile = profile;
  bindEvents();
  const container = getDomHost(CONTAINER_ID);
  if (!canManagePortalDisciples(profile)) {
    if (container) container.innerHTML = "";
    const modalHost = document.getElementById(MODAL_HOST_ID);
    if (modalHost) modalHost.innerHTML = "";
    return;
  }
  await reloadAndRender("");
}
