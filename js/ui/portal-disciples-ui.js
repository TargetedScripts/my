/*
Nama Script: js/ui/portal-disciples-ui.js
File Terkoneksi / Dipakai: js/services/portal-disciples-service.js, js/ui/portal-disciples-form-ui.js
Tujuan Script: Mengkoordinasikan hak akses, pencarian, filter status Active/Inactive & DJ Class Status, tampilan Ministry Interests & Pastoral Notes, audit kelengkapan data, serta tambah/edit jemaat di My Portal.
*/

import { fetchAllPortalDisciples, savePortalDisciple } from "../services/portal-disciples-service.js";
import { renderDiscipleModalHtml, readDiscipleFormPayload } from "./portal-disciples-form-ui.js";

const CONTAINER_ID = "my-portal-disciples-manager";
const MODAL_HOST_ID = "my-portal-disciple-modal-host";
const DJ_STAGES = [
  "Not Started", "Come - In Progress", "Come - Completed",
  "Grow - In Progress", "Grow - Completed", "Serve - In Progress",
  "Serve - Completed", "Lead - In Progress", "Lead - Completed"
];

const state = {
  profile: null, disciples: [], searchQuery: "", statusFilter: "all",
  djStageFilter: "all", missingOnly: false, editingId: "", modalOpen: false,
  statusMsg: "", eventsBound: false
};

function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Batasi akses manajemen data jemaat hanya untuk super_admin, coordinator, atau isAdmin.
export function canManagePortalDisciples(profile) {
  if (!profile) return false;
  const level = String(profile.accessLevel || "").toLowerCase();
  const sysRole = String(profile.system_role || profile.discipleDoc?.system_role || profile.role || "").toLowerCase();
  return level === "super_admin" || level === "coordinator" || sysRole === "super_admin" || sysRole === "coordinator" || profile.isAdmin === true;
}

function getOrCreateContainer() {
  const host = document.getElementById("member-selfservice-body");
  if (!host) return null;
  let el = document.getElementById(CONTAINER_ID);
  if (!el) { el = document.createElement("div"); el.id = CONTAINER_ID; host.appendChild(el); }
  return el;
}

function getOrCreateModalHost() {
  let host = document.getElementById(MODAL_HOST_ID);
  if (!host) { host = document.createElement("div"); host.id = MODAL_HOST_ID; document.body.appendChild(host); }
  return host;
}

function normalizeStatus(rawStatus) {
  return String(rawStatus || "Active").trim().toLowerCase() === "inactive" ? "Inactive" : "Active";
}

// Samakan pembacaan tahap DJ dengan form agar dokumen lama tanpa dj_stage tetap terbaca akurat.
function resolveDjStage(d) {
  if (d?.dj_stage && DJ_STAGES.includes(d.dj_stage)) return d.dj_stage;
  const p = d?.dj_progress || {};
  if (p.lead === "Completed") return "Lead - Completed";
  if (p.lead === "In Progress") return "Lead - In Progress";
  if (p.serve === "Completed") return "Serve - Completed";
  if (p.serve === "In Progress") return "Serve - In Progress";
  if (p.grow === "Completed") return "Grow - Completed";
  if (p.grow === "In Progress") return "Grow - In Progress";
  if (p.come === "Completed") return "Come - Completed";
  if (p.come === "In Progress") return "Come - In Progress";
  return "Not Started";
}

function getMinistryInterests(d) {
  const raw = Array.isArray(d?.ministry_interests) ? d.ministry_interests : d?.ministryInterests;
  return Array.isArray(raw) ? raw.map((x) => String(x || "").trim()).filter(Boolean) : [];
}

function getPastoralNotes(d) {
  return String(d?.pastoral_notes ?? d?.how_can_we_help ?? d?.notes ?? "").trim();
}

function getMissingFields(d) {
  const missing = [];
  if (!String(d.email || "").trim()) missing.push("Email");
  if (!String(d.address || "").trim()) missing.push("Address");
  if (!String(d.phone || "").trim()) missing.push("Phone");
  return missing;
}

function getFilteredDisciples() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.disciples.filter((d) => {
    const statusNorm = normalizeStatus(d.status).toLowerCase();
    if (state.statusFilter !== "all" && statusNorm !== state.statusFilter) return false;
    const djStage = resolveDjStage(d);
    if (state.djStageFilter !== "all" && djStage !== state.djStageFilter) return false;
    if (state.missingOnly && getMissingFields(d).length === 0) return false;
    if (!q) return true;
    const extra = [...getMinistryInterests(d), getPastoralNotes(d)];
    return [d.full_name, d.nick_name, d.email, d.phone, d.address, d.status, djStage, ...extra]
      .some((val) => String(val || "").toLowerCase().includes(q));
  });
}

function renderDiscipleCardsHtml(list) {
  if (!list.length) {
    return `<div class="p-4 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">No disciple records match the current filter.</div>`;
  }
  return list.map((d) => {
    const missing = getMissingFields(d);
    const statusLabel = normalizeStatus(d.status);
    const djStage = resolveDjStage(d);
    const interests = getMinistryInterests(d);
    const notes = getPastoralNotes(d);
    const interestsHtml = interests.length
      ? interests.map((item) => `<span class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-medium">${esc(item)}</span>`).join("")
      : `<span class="text-slate-400 italic text-[11px]">None selected</span>`;

    return `
      <div class="p-3.5 rounded-xl border ${missing.length ? "border-amber-300 bg-amber-50/30" : "border-slate-200 bg-slate-50/50"} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
        <button type="button" data-edit-disciple="${esc(d.id)}" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-semibold self-start sm:self-center shrink-0">Edit</button>
      </div>
    `;
  }).join("");
}

function renderPanel() {
  const container = getOrCreateContainer();
  const modalHost = getOrCreateModalHost();
  if (!container) return;
  if (!canManagePortalDisciples(state.profile)) { container.innerHTML = ""; modalHost.innerHTML = ""; return; }

  const filtered = getFilteredDisciples();
  const activeCount = state.disciples.filter((d) => normalizeStatus(d.status) === "Active").length;
  const inactiveCount = state.disciples.length - activeCount;
  const missingEmailCount = state.disciples.filter((d) => !String(d.email || "").trim()).length;
  const missingAddrCount = state.disciples.filter((d) => !String(d.address || "").trim()).length;
  const editingDoc = state.disciples.find((d) => d.id === state.editingId) || null;

  container.innerHTML = `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-400">Admin Access Only</span>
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

      <div class="space-y-2">${renderDiscipleCardsHtml(filtered)}</div>
    </div>
  `;

  modalHost.innerHTML = state.modalOpen ? renderDiscipleModalHtml(editingDoc) : "";
}

async function reloadAndRender(msg = "") {
  try {
    state.disciples = await fetchAllPortalDisciples();
    state.statusMsg = msg;
    renderPanel();
  } catch (err) { console.error("[portal-disciples-ui] Failed to load disciples:", err); }
}

function bindEvents() {
  if (state.eventsBound) return;
  const container = getOrCreateContainer();
  const modalHost = getOrCreateModalHost();
  if (!container || !modalHost) return;
  state.eventsBound = true;

  container.addEventListener("input", (e) => {
    if (e.target.id === "portal-disciple-search") {
      state.searchQuery = e.target.value; renderPanel();
      const el = document.getElementById("portal-disciple-search");
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    }
  });

  container.addEventListener("change", (e) => {
    if (e.target.id === "portal-disciple-status-filter") { state.statusFilter = e.target.value || "all"; renderPanel(); }
    if (e.target.id === "portal-disciple-dj-filter") { state.djStageFilter = e.target.value || "all"; renderPanel(); }
    if (e.target.id === "portal-disciple-missing-only") { state.missingOnly = Boolean(e.target.checked); renderPanel(); }
  });

  container.addEventListener("click", (e) => {
    if (!canManagePortalDisciples(state.profile)) return;
    if (e.target.id === "btn-open-add-disciple") { state.editingId = ""; state.modalOpen = true; renderPanel(); }
    const editId = e.target.closest("[data-edit-disciple]")?.dataset.editDisciple;
    if (editId) { state.editingId = editId; state.modalOpen = true; renderPanel(); }
  });

  modalHost.addEventListener("click", (e) => {
    if (e.target.id === "btn-close-disciple-modal" || e.target.id === "btn-cancel-disciple-modal" || e.target.id === "portal-disciple-modal") {
      state.modalOpen = false; state.editingId = ""; renderPanel();
    }
  });

  modalHost.addEventListener("submit", async (e) => {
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
  const container = getOrCreateContainer();
  if (!canManagePortalDisciples(profile)) {
    if (container) container.innerHTML = "";
    const modalHost = document.getElementById(MODAL_HOST_ID);
    if (modalHost) modalHost.innerHTML = "";
    return;
  }
  bindEvents();
  await reloadAndRender("");
}
