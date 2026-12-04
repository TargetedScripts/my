/*
Nama Script: js/ui/portal-dept-roles-ui.js
File Terkoneksi / Dipakai: js/services/portal-master-service.js, js/ui/portal-dept-head-picker.js, js/ui-portal.js
Tujuan Script: Merender dan mengelola form tambah/edit/hapus/toggle Department & Roles di My Portal khusus System Admin / Coordinator.
*/

import { fetchPortalDepartments, fetchPortalRoles, fetchPortalDisciples, savePortalDepartment, savePortalRole, togglePortalRoleActive, deletePortalRole } from "../services/portal-master-service.js";
import { extractInitialLeadEmails, filterDiscipleCandidates, resolveEmailFromQuery, renderDeptHeadPickerHtml } from "./portal-dept-head-picker.js";

const CONTAINER_ID = "my-portal-dept-roles-manager";
const DJ_LEVELS = ["Come", "Grow", "Serve", "Lead"];

const state = {
  profile: null, departments: [], roles: [], disciples: [],
  editingDeptId: "", editingRoleId: "", draftHeadEmails: [],
  headSearchQuery: "", headDropdownOpen: false, statusMsg: "", eventsBound: false
};

function esc(str = "") {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function canManageDeptAndRoles(profile) {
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

function getDeptNameById(deptId) {
  return state.departments.find((d) => d.id === deptId)?.name || deptId || "General";
}

function addHeadEmailToDraft(email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return;
  if (!state.draftHeadEmails.includes(clean)) state.draftHeadEmails.push(clean);
  state.headSearchQuery = "";
  state.headDropdownOpen = false;
  renderPanel();
  document.getElementById("dept-head-search-input")?.focus();
}

function renderDeptRows() {
  if (!state.departments.length) return `<tr><td colspan="4" class="p-3 text-center text-slate-400">No departments found.</td></tr>`;
  return state.departments.map((d, idx) => {
    const active = d.is_active !== false && d.active !== false;
    const leads = extractInitialLeadEmails(d).join(", ");
    return `
      <tr class="border-b border-slate-100 last:border-b-0">
        <td class="p-2.5 font-mono text-slate-500">${Number(d.sort_order) || idx + 1}</td>
        <td class="p-2.5"><div class="font-bold text-slate-900">${esc(d.name || "")}</div>${leads ? `<div class="text-[11px] text-slate-500">${esc(leads)}</div>` : ""}</td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}">${active ? "Active" : "Inactive"}</span></td>
        <td class="p-2.5 text-right whitespace-nowrap space-x-1">
          <button type="button" data-edit-dept="${esc(d.id)}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">Edit</button>
          <button type="button" data-toggle-dept="${esc(d.id)}" data-dept-active="${active}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">${active ? "Disable" : "Enable"}</button>
        </td>
      </tr>`;
  }).join("");
}

function renderRoleRows() {
  if (!state.roles.length) return `<tr><td colspan="4" class="p-3 text-center text-slate-400">No roles found.</td></tr>`;
  return state.roles.map((r, idx) => {
    const active = r.is_active !== false && r.active !== false;
    const slots = Math.max(1, Number(r.slots_count) || 1);
    return `
      <tr class="border-b border-slate-100 last:border-b-0">
        <td class="p-2.5 font-mono text-slate-500">${Number(r.sort_order) || idx + 1}</td>
        <td class="p-2.5"><div class="font-bold text-slate-900">${esc(r.role_name || r.name || "")}</div><div class="text-[11px] text-slate-500">${esc(getDeptNameById(r.department_id))} • DJ ${esc(r.min_dj_level || "Come")} • ${slots} slot(s)</div></td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}">${active ? "Active" : "Disabled"}</span></td>
        <td class="p-2.5 text-right whitespace-nowrap space-x-1">
          <button type="button" data-edit-role="${esc(r.id)}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">Edit</button>
          <button type="button" data-toggle-role="${esc(r.id)}" data-role-active="${active}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">${active ? "Disable" : "Enable"}</button>
          <button type="button" data-delete-role="${esc(r.id)}" data-role-name="${esc(r.role_name || "")}" class="px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 font-semibold">Delete</button>
        </td>
      </tr>`;
  }).join("");
}

function renderPanel() {
  const container = getOrCreateContainer();
  if (!container) return;
  if (!canManageDeptAndRoles(state.profile)) { container.innerHTML = ""; return; }

  const editingDept = state.departments.find((d) => d.id === state.editingDeptId) || null;
  const editingRole = state.roles.find((r) => r.id === state.editingRoleId) || null;
  const candidates = filterDiscipleCandidates(state.disciples, state.headSearchQuery);
  const deptOpts = state.departments.filter((d) => d.is_active !== false && d.active !== false)
    .map((d) => `<option value="${esc(d.id)}" ${editingRole?.department_id === d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("");

  container.innerHTML = `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-900 text-amber-400">Admin Access Only</span>
          <h3 class="font-bold text-base text-slate-900 mt-1">Departments & Ministry Roles</h3>
        </div>
        ${state.statusMsg ? `<span class="text-emerald-700 font-semibold">${esc(state.statusMsg)}</span>` : ""}
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="space-y-3">
          <form id="form-portal-dept" class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
            <p class="font-bold text-slate-900">${editingDept ? "Edit Department" : "Add Department"}</p>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input id="dept-name-input" type="text" required value="${esc(editingDept?.name || "")}" placeholder="Department name" class="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
              <input id="dept-order-input" type="number" min="1" value="${Number(editingDept?.sort_order) || state.departments.length + 1}" placeholder="Order" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
            </div>
            ${renderDeptHeadPickerHtml(state.draftHeadEmails, candidates, state.headSearchQuery, state.headDropdownOpen)}
            <div class="flex items-center justify-between pt-1">
              <label class="flex items-center gap-1.5 font-semibold text-slate-700"><input id="dept-active-input" type="checkbox" ${editingDept ? (editingDept.is_active !== false ? "checked" : "") : "checked"} /> Active</label>
              <div class="space-x-1.5">
                ${editingDept ? `<button type="button" id="btn-cancel-dept-edit" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>` : ""}
                <button type="submit" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-bold">${editingDept ? "Update Dept" : "Save Dept"}</button>
              </div>
            </div>
          </form>
          <div class="overflow-x-auto border border-slate-200 rounded-xl"><table class="w-full text-left"><tbody>${renderDeptRows()}</tbody></table></div>
        </div>
        <div class="space-y-3">
          <form id="form-portal-role" class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
            <p class="font-bold text-slate-900">${editingRole ? "Edit Ministry Role" : "Add Ministry Role"}</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input id="role-name-input" type="text" required value="${esc(editingRole?.role_name || "")}" placeholder="Role name (e.g. Singer)" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
              <select id="role-dept-input" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg">${deptOpts}</select>
            </div>
            <div class="grid grid-cols-3 gap-2">
              <select id="role-dj-input" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg">${DJ_LEVELS.map((lvl) => `<option value="${lvl}" ${String(editingRole?.min_dj_level || "Come").toLowerCase() === lvl.toLowerCase() ? "selected" : ""}>DJ ${lvl}</option>`).join("")}</select>
              <input id="role-slots-input" type="number" min="1" max="20" value="${Math.max(1, Number(editingRole?.slots_count) || 1)}" placeholder="Slots" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
              <input id="role-order-input" type="number" min="1" value="${Number(editingRole?.sort_order) || state.roles.length + 1}" placeholder="Order" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div class="flex items-center gap-3 font-semibold text-slate-700">
                <label class="flex items-center gap-1"><input id="role-reimburse-input" type="checkbox" ${editingRole?.can_reimburse ? "checked" : ""} /> Reimburse</label>
                <label class="flex items-center gap-1"><input id="role-universal-input" type="checkbox" ${editingRole?.is_universal ? "checked" : ""} /> Shared</label>
                <label class="flex items-center gap-1"><input id="role-active-input" type="checkbox" ${editingRole ? (editingRole.is_active !== false ? "checked" : "") : "checked"} /> Active</label>
              </div>
              <div class="space-x-1.5">
                ${editingRole ? `<button type="button" id="btn-cancel-role-edit" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>` : ""}
                <button type="submit" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-bold">${editingRole ? "Update Role" : "Save Role"}</button>
              </div>
            </div>
          </form>
          <div class="overflow-x-auto border border-slate-200 rounded-xl"><table class="w-full text-left"><tbody>${renderRoleRows()}</tbody></table></div>
        </div>
      </div>
    </div>`;
}

async function reloadAndRender(msg = "") {
  try {
    const [depts, roles, disciples] = await Promise.all([fetchPortalDepartments(), fetchPortalRoles(), fetchPortalDisciples()]);
    state.departments = depts; state.roles = roles; state.disciples = disciples; state.statusMsg = msg;
    renderPanel();
  } catch (err) { console.error("[portal-dept-roles-ui] Failed to refresh master data:", err); }
}

function bindEvents() {
  if (state.eventsBound) return;
  const container = getOrCreateContainer();
  if (!container) return;
  state.eventsBound = true;

  container.addEventListener("focusin", (e) => {
    if (e.target.id === "dept-head-search-input") { state.headDropdownOpen = true; document.getElementById("dept-head-dropdown")?.classList.remove("hidden"); }
  });

  container.addEventListener("input", (e) => {
    if (e.target.id === "dept-head-search-input") {
      state.headSearchQuery = e.target.value; state.headDropdownOpen = true; renderPanel();
      const inputEl = document.getElementById("dept-head-search-input");
      if (inputEl) { inputEl.focus(); inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length); }
    }
  });

  // Tekan Enter mencatat email jemaat tanpa men-submit form departemen.
  container.addEventListener("keydown", (e) => {
    if (e.target.id === "dept-head-search-input" && e.key === "Enter") {
      e.preventDefault();
      const email = resolveEmailFromQuery(state.disciples, e.target.value);
      if (email) addHeadEmailToDraft(email);
    }
  });

  container.addEventListener("submit", async (e) => {
    if (!canManageDeptAndRoles(state.profile)) return;
    if (e.target.id === "form-portal-dept") {
      e.preventDefault();
      const name = document.getElementById("dept-name-input")?.value.trim() || "";
      if (!name) return;
      const pendingEmail = resolveEmailFromQuery(state.disciples, document.getElementById("dept-head-search-input")?.value || "");
      const leadEmails = Array.from(new Set([...state.draftHeadEmails, ...(pendingEmail ? [pendingEmail] : [])]));
      const sortOrder = Math.max(1, Number(document.getElementById("dept-order-input")?.value) || 1);
      const isActive = Boolean(document.getElementById("dept-active-input")?.checked);
      await savePortalDepartment(state.editingDeptId || null, { name, sort_order: sortOrder, lead_emails: leadEmails, is_active: isActive, active: isActive });
      state.editingDeptId = ""; state.draftHeadEmails = []; state.headSearchQuery = ""; state.headDropdownOpen = false;
      await reloadAndRender("Department saved.");
    } else if (e.target.id === "form-portal-role") {
      e.preventDefault();
      const roleName = document.getElementById("role-name-input")?.value.trim() || "";
      const deptId = document.getElementById("role-dept-input")?.value || "";
      if (!roleName || !deptId) return;
      await savePortalRole(state.editingRoleId || null, {
        role_name: roleName, department_id: deptId, dept_name: getDeptNameById(deptId),
        min_dj_level: document.getElementById("role-dj-input")?.value || "Come",
        slots_count: Math.max(1, Math.min(20, Number(document.getElementById("role-slots-input")?.value) || 1)),
        sort_order: Math.max(1, Number(document.getElementById("role-order-input")?.value) || 1),
        can_reimburse: Boolean(document.getElementById("role-reimburse-input")?.checked),
        is_universal: Boolean(document.getElementById("role-universal-input")?.checked),
        is_active: Boolean(document.getElementById("role-active-input")?.checked),
        active: Boolean(document.getElementById("role-active-input")?.checked)
      });
      state.editingRoleId = "";
      await reloadAndRender("Role saved.");
    }
  });

  container.addEventListener("click", async (e) => {
    if (!canManageDeptAndRoles(state.profile)) return;
    const pickedEmail = e.target.closest("[data-pick-head-email]")?.dataset.pickHeadEmail;
    if (pickedEmail) return addHeadEmailToDraft(pickedEmail);

    const removedEmail = e.target.closest("[data-remove-head-email]")?.dataset.removeHeadEmail;
    if (removedEmail) { state.draftHeadEmails = state.draftHeadEmails.filter((item) => item !== removedEmail); return renderPanel(); }

    if (e.target.id === "btn-cancel-dept-edit") { state.editingDeptId = ""; state.draftHeadEmails = []; state.headSearchQuery = ""; state.headDropdownOpen = false; return renderPanel(); }
    if (e.target.id === "btn-cancel-role-edit") { state.editingRoleId = ""; return renderPanel(); }

    const editDeptId = e.target.closest("[data-edit-dept]")?.dataset.editDept;
    if (editDeptId) {
      const targetDept = state.departments.find((d) => d.id === editDeptId);
      state.editingDeptId = editDeptId; state.draftHeadEmails = extractInitialLeadEmails(targetDept);
      state.headSearchQuery = ""; state.headDropdownOpen = false; return renderPanel();
    }

    const toggleDeptEl = e.target.closest("[data-toggle-dept]");
    if (toggleDeptEl) {
      const currActive = toggleDeptEl.dataset.deptActive === "true";
      await savePortalDepartment(toggleDeptEl.dataset.toggleDept, { is_active: !currActive, active: !currActive });
      return reloadAndRender("Department status updated.");
    }

    const editRoleId = e.target.closest("[data-edit-role]")?.dataset.editRole;
    if (editRoleId) { state.editingRoleId = editRoleId; return renderPanel(); }

    const toggleRoleEl = e.target.closest("[data-toggle-role]");
    if (toggleRoleEl) { await togglePortalRoleActive(toggleRoleEl.dataset.toggleRole, toggleRoleEl.dataset.roleActive === "true"); return reloadAndRender("Role status updated."); }

    const delRoleEl = e.target.closest("[data-delete-role]");
    if (delRoleEl) {
      if (!confirm(`Permanently delete role "${delRoleEl.dataset.roleName || "this role"}"?`)) return;
      await deletePortalRole(delRoleEl.dataset.deleteRole);
      return reloadAndRender("Role deleted.");
    }
  });
}

export async function initPortalDeptRolesUI(profile) {
  state.profile = profile;
  const container = getOrCreateContainer();
  if (!canManageDeptAndRoles(profile)) { if (container) container.innerHTML = ""; return; }
  bindEvents();
  await reloadAndRender("");
}
