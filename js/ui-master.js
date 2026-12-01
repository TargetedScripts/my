/*
Nama Script: js/ui-master.js
File Terkoneksi / Dipakai: js/db-master.js, js/master/master-roles.js, js/master/master-disciples.js
Tujuan Script: Mengkoordinasikan state Master Data, tabel Departments, event binding, dan handler global halaman Master.
*/

import { getDepartments, saveDepartment, getRolesReference, saveRoleReference, deleteRoleReference, toggleRoleActive, getDisciples, seedInitialMasterData } from "./db-master.js";
import { applyRolesSort, ensureRoleManagementControlsUI, renderRolesTable, persistAllRoleOrders, consolidateSingersAction, ensureSharedRolesAction, purgeDisabledAndDuplicatesAction } from "./master/master-roles.js";
import { renderDisciplesList, ensureDiscipleDetailFieldsUI, openDiscipleFormModal, handleDiscipleFormSubmit, handleCsvImport } from "./master/master-disciples.js";

const masterState = { departments: [], roles: [], disciples: [], currentUser: null, sortBy: "sort_order", sortDir: "asc", eventsBound: false };

export async function initMasterApp(userProfile) {
  masterState.currentUser = userProfile;
  try {
    ensureRoleManagementControlsUI(masterState);
    ensureDiscipleDetailFieldsUI();
    bindMasterEvents();
  } catch (err) {
    console.error("[ui-master] UI setup warning:", err);
  }
  await reloadMasterData();
}

export function getDeptLabel(deptId) {
  return masterState.departments.find(d => d.id === deptId)?.name || deptId || "-";
}

function getDepartmentHeadNames(dept) {
  const names = [];
  const seen = new Set();
  const addName = raw => {
    const clean = String(raw || "").trim();
    if (clean && !seen.has(clean.toLowerCase())) { seen.add(clean.toLowerCase()); names.push(clean); }
  };

  String(dept?.head_name ?? dept?.lead_name ?? "").split(/[,;\n]+/).forEach(addName);
  const emails = String(dept?.lead_emails ?? dept?.lead_email ?? dept?.head_email ?? "").split(/[,;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
  emails.forEach(email => {
    const matched = masterState.disciples.find(d => String(d.email || "").trim().toLowerCase() === email);
    if (matched) addName(matched.full_name || matched.nick_name);
  });
  return names.join(", ");
}

async function reloadMasterData() {
  const [deptsRes, rolesRes, disciplesRes] = await Promise.allSettled([getDepartments(), getRolesReference(), getDisciples()]);
  masterState.departments = deptsRes.status === "fulfilled" && Array.isArray(deptsRes.value) ? deptsRes.value : [];
  const rawRoles = rolesRes.status === "fulfilled" && Array.isArray(rolesRes.value) ? rolesRes.value : [];
  masterState.disciples = disciplesRes.status === "fulfilled" && Array.isArray(disciplesRes.value) ? disciplesRes.value : [];

  const normalized = rawRoles.map((r, i) => ({ ...r, slots_count: Math.max(1, Number(r.slots_count) || 1), sort_order: Number(r.sort_order) || i + 1 }));
  masterState.roles = applyRolesSort(normalized, masterState.sortBy, masterState.sortDir, getDeptLabel);

  populateDepartmentSelects();
  renderDepartmentsTable();
  renderRolesTable(masterState);
  renderDisciplesList(masterState);
}

function populateDepartmentSelects() {
  const optionsHtml = masterState.departments.filter(d => d.is_active !== false).map(d => `<option value="${d.id}">${d.name}</option>`).join("");
  ["role-dept-select", "quick-role-dept"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel || !optionsHtml) return;
    const prev = sel.value;
    sel.innerHTML = optionsHtml;
    if (prev && Array.from(sel.options).some(o => o.value === prev)) sel.value = prev;
  });
}

function renderDepartmentsTable() {
  const tbody = document.getElementById("tbody-departments");
  if (!tbody) return;
  if (!masterState.departments.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-xs text-slate-500">No departments found.</td></tr>`;
    return;
  }
  tbody.innerHTML = masterState.departments.map((d, idx) => {
    const active = d.is_active !== false;
    const headNames = getDepartmentHeadNames(d);
    return `<tr class="border-b border-slate-100 last:border-b-0"><td class="p-3 font-mono text-xs text-slate-500">${Number(d.sort_order) || idx + 1}</td><td class="p-3 text-slate-900"><span class="font-semibold">${d.name}</span>${headNames ? `<span class="ml-2 text-xs font-medium text-slate-600">${headNames}</span>` : ""}</td><td class="p-3"><span class="text-xs font-bold px-2.5 py-0.5 rounded-full ${active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}">${active ? "Active" : "Inactive"}</span></td><td class="p-3 text-right"><button onclick="window.toggleDeptActive('${d.id}', ${active})" class="text-xs font-semibold px-3 py-1 rounded-lg border border-slate-300 hover:bg-slate-50">${active ? "Disable" : "Enable"}</button></td></tr>`;
  }).join("");
}

function bindMasterEvents() {
  if (masterState.eventsBound) return;
  masterState.eventsBound = true;

  document.getElementById("btn-reset-role-sort")?.addEventListener("click", () => {
    masterState.sortBy = "sort_order"; masterState.sortDir = "asc";
    masterState.roles = applyRolesSort(masterState.roles, masterState.sortBy, masterState.sortDir, getDeptLabel);
    renderRolesTable(masterState);
  });
  document.getElementById("btn-seed-master")?.addEventListener("click", async () => { await seedInitialMasterData(); await reloadMasterData(); alert("Master departments & roles seeded!"); });
  document.getElementById("btn-consolidate-singers")?.addEventListener("click", () => consolidateSingersAction(masterState, getDeptLabel, reloadMasterData));
  document.getElementById("btn-ensure-shared-roles")?.addEventListener("click", () => ensureSharedRolesAction(masterState, getDeptLabel, reloadMasterData));
  document.getElementById("btn-purge-disabled-and-dups")?.addEventListener("click", () => purgeDisabledAndDuplicatesAction(masterState, reloadMasterData));
  document.getElementById("btn-save-role-order")?.addEventListener("click", async () => { await persistAllRoleOrders(masterState); alert("Role order saved."); });
  document.getElementById("search-disciple")?.addEventListener("input", () => renderDisciplesList(masterState));
  document.getElementById("btn-import-csv")?.addEventListener("click", () => document.getElementById("input-csv-disciples")?.click());
  document.getElementById("input-csv-disciples")?.addEventListener("change", e => handleCsvImport(e, reloadMasterData));
  document.getElementById("form-disciple")?.addEventListener("submit", e => handleDiscipleFormSubmit(e, masterState, reloadMasterData));
  registerMasterWindowHandlers();
}

function registerMasterWindowHandlers() {
  window.sortRolesByColumn = key => {
    if (!key) return;
    masterState.sortDir = masterState.sortBy === key && masterState.sortDir === "asc" ? "desc" : "asc";
    masterState.sortBy = key;
    masterState.roles = applyRolesSort(masterState.roles, masterState.sortBy, masterState.sortDir, getDeptLabel);
    renderRolesTable(masterState);
  };
  window.changeRoleSlotsCount = async (roleId, rawVal) => { await saveRoleReference(roleId, { slots_count: Math.max(1, Math.min(20, parseInt(rawVal, 10) || 1)) }); await reloadMasterData(); };
  window.changeRoleDepartment = async (roleId, deptId) => { await saveRoleReference(roleId, { department_id: deptId, dept_name: getDeptLabel(deptId) }); await reloadMasterData(); };
  window.deleteRolePermanent = async (roleId, roleName) => { if (!confirm(`Permanently delete role "${roleName}"?`)) return; await deleteRoleReference(roleId); await reloadMasterData(); };
  window.moveRoleRow = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= masterState.roles.length) return;
    const copy = [...masterState.roles]; const [moved] = copy.splice(idx, 1); copy.splice(target, 0, moved);
    masterState.sortBy = "sort_order"; masterState.sortDir = "asc";
    masterState.roles = copy.map((r, i) => ({ ...r, sort_order: i + 1 }));
    renderRolesTable(masterState);
  };
  window.setRoleOrderNumber = (idx, rawVal) => {
    const num = Math.max(1, parseInt(rawVal, 10) || 1);
    const copy = [...masterState.roles]; const [moved] = copy.splice(idx, 1); moved.sort_order = num; copy.splice(idx, 0, moved);
    copy.sort((a, b) => (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999));
    masterState.sortBy = "sort_order"; masterState.sortDir = "asc";
    masterState.roles = copy.map((r, i) => ({ ...r, sort_order: i + 1 }));
    renderRolesTable(masterState);
  };
  window.toggleRoleStatus = async (id, active) => { await toggleRoleActive(id, active); await reloadMasterData(); };
  window.toggleDeptActive = async (id, active) => { await saveDepartment(id, { is_active: !active }); await reloadMasterData(); };
  window.openNewDiscipleModal = () => openDiscipleFormModal(masterState, getDeptLabel, null);
  window.editDiscipleModal = id => openDiscipleFormModal(masterState, getDeptLabel, id);
}
