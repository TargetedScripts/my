/*
Nama Script: js/ui/portal-dept-roles-ui.js
File Terkoneksi / Dipakai: js/services/portal-master-service.js, js/ui/portal-dept-head-picker.js, js/ui/portal-dept-form-ui.js, js/ui-portal.js
Tujuan Script: Mengkoordinasikan hak akses, state, event, serta panel Department & Ministry Roles di My Portal.
*/

import {
  fetchPortalDepartments, fetchPortalRoles, fetchPortalDisciples,
  savePortalDepartment, savePortalRole, togglePortalRoleActive, deletePortalRole
} from "../services/portal-master-service.js";
import { extractInitialLeadEmails } from "./portal-dept-head-picker.js";
import { renderDeptSectionHtml } from "./portal-dept-form-ui.js";
import { renderRoleSectionHtml } from "./portal-dept-role-form-ui.js";

const CONTAINER_ID = "my-portal-dept-roles-manager";
const state = {
  profile: null, departments: [], roles: [], disciples: [],
  editingDeptId: "", editingRoleId: "", draftHeadEmails: [], statusMsg: "", eventsBound: false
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

function renderPanel() {
  const container = getOrCreateContainer();
  if (!container) return;
  if (!canManageDeptAndRoles(state.profile)) { container.innerHTML = ""; return; }
  const editingRole = state.roles.find((r) => r.id === state.editingRoleId) || null;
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
        ${renderDeptSectionHtml(state)}
        ${renderRoleSectionHtml(state.roles, state.departments, editingRole)}
      </div>
    </div>
  `;
}

async function reloadAndRender(msg = "") {
  try {
    const [depts, roles, disciples] = await Promise.all([fetchPortalDepartments(), fetchPortalRoles(), fetchPortalDisciples()]);
    state.departments = depts; state.roles = roles; state.disciples = disciples; state.statusMsg = msg;
    renderPanel();
  } catch (err) { console.error("[portal-dept-roles-ui] Failed to refresh master data:", err); }
}

async function handleFormSubmit(e) {
  if (!canManageDeptAndRoles(state.profile)) return;
  if (e.target.id === "form-portal-dept") {
    e.preventDefault();
    const name = document.getElementById("dept-name-input")?.value.trim() || "";
    if (!name) return;
    const sortOrder = Math.max(1, Number(document.getElementById("dept-order-input")?.value) || 1);
    const isActive = Boolean(document.getElementById("dept-active-input")?.checked);
    await savePortalDepartment(state.editingDeptId || null, { name, sort_order: sortOrder, lead_emails: [...state.draftHeadEmails], is_active: isActive, active: isActive });
    state.editingDeptId = ""; state.draftHeadEmails = [];
    await reloadAndRender("Department saved.");
  } else if (e.target.id === "form-portal-role") {
    e.preventDefault();
    const roleName = document.getElementById("role-name-input")?.value.trim() || "";
    const deptId = document.getElementById("role-dept-input")?.value || "";
    if (!roleName || !deptId) return;
    const activeVal = Boolean(document.getElementById("role-active-input")?.checked);
    await savePortalRole(state.editingRoleId || null, {
      role_name: roleName, department_id: deptId, dept_name: getDeptNameById(deptId),
      min_dj_level: document.getElementById("role-dj-input")?.value || "Come",
      slots_count: Math.max(1, Math.min(20, Number(document.getElementById("role-slots-input")?.value) || 1)),
      sort_order: Math.max(1, Number(document.getElementById("role-order-input")?.value) || 1),
      can_reimburse: Boolean(document.getElementById("role-reimburse-input")?.checked),
      is_universal: Boolean(document.getElementById("role-universal-input")?.checked),
      is_active: activeVal, active: activeVal
    });
    state.editingRoleId = "";
    await reloadAndRender("Role saved.");
  }
}

async function handlePanelClick(e) {
  if (!canManageDeptAndRoles(state.profile)) return;
  const removedEmail = e.target.closest("[data-remove-head-email]")?.dataset.removeHeadEmail;
  if (removedEmail) { state.draftHeadEmails = state.draftHeadEmails.filter((item) => item !== removedEmail); return renderPanel(); }
  if (e.target.id === "btn-cancel-dept-edit") { state.editingDeptId = ""; state.draftHeadEmails = []; return renderPanel(); }
  if (e.target.id === "btn-cancel-role-edit") { state.editingRoleId = ""; return renderPanel(); }
  const editDeptId = e.target.closest("[data-edit-dept]")?.dataset.editDept;
  if (editDeptId) {
    state.editingDeptId = editDeptId;
    state.draftHeadEmails = extractInitialLeadEmails(state.departments.find((d) => d.id === editDeptId));
    return renderPanel();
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
}

function bindEvents() {
  if (state.eventsBound) return;
  const container = getOrCreateContainer();
  if (!container) return;
  state.eventsBound = true;
  container.addEventListener("change", (e) => {
    if (e.target.id === "dept-head-dropdown-select" && e.target.value) {
      const clean = String(e.target.value).trim().toLowerCase();
      if (!state.draftHeadEmails.includes(clean)) state.draftHeadEmails.push(clean);
      renderPanel();
    }
  });
  container.addEventListener("submit", handleFormSubmit);
  container.addEventListener("click", handlePanelClick);
}

export async function initPortalDeptRolesUI(profile) {
  state.profile = profile;
  const container = getOrCreateContainer();
  if (!canManageDeptAndRoles(profile)) { if (container) container.innerHTML = ""; return; }
  bindEvents();
  await reloadAndRender("");
}
