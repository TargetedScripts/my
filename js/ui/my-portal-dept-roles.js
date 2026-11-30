// Nama Script: js/ui/my-portal-dept-roles.js
// File Terkoneksi / Dipakai: Mengimpor dari js/services/dept-role-access.js dan js/utils/format-utils.js; diimpor oleh js/ui/my-portal-view.js.
// Tujuan Script: Merender kartu, form, dan tabel Departments & Service Roles di My Portal dalam bahasa Inggris dengan format dd/mm/yyyy dan mata uang NZD.

import { canManageDeptOrRole } from "../services/dept-role-access.js";
import { cleanText, formatCurrencyNZD, sanitizeText } from "../utils/format-utils.js";

function renderDepartmentTable(authState, departments = []) {
  const rows = departments.map((d) => {
    const allowed = canManageDeptOrRole(authState, d.id, d.name);
    const scopeTag = d.isAssignedToUser ? "Assigned to You" : allowed ? "Managed Scope" : "Read Only";
    const statusLabel = d.active === false ? "Archived" : "Active";
    const toggleLabel = d.active === false ? "Activate" : "Archive";
    const actionCell = allowed
      ? `<button type="button" class="ui-btn-secondary myp-toggle-dept-btn" data-id="${sanitizeText(d.id)}" data-next-active="${d.active === false ? "true" : "false"}">${toggleLabel}</button>`
      : `<span>-</span>`;

    return `
      <tr>
        <td>${sanitizeText(d.name)}</td>
        <td>${sanitizeText(d.leadName || d.leadUid || "-")}</td>
        <td>${sanitizeText(d.budgetDisplay || formatCurrencyNZD(d.budgetAmount || 0))}</td>
        <td>${sanitizeText(scopeTag)}</td>
        <td>${statusLabel}</td>
        <td>${actionCell}</td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="6">No departments configured yet.</td></tr>`;

  return `
    <h4>Departments</h4>
    <div class="table-responsive">
      <table>
        <thead><tr><th>Department</th><th>Lead</th><th>Budget (NZD)</th><th>Access</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderRoleTable(authState, roles = []) {
  const rows = roles.map((r) => {
    const allowed = canManageDeptOrRole(authState, r.departmentId, r.departmentName);
    const statusLabel = r.active === false ? "Archived" : "Active";
    return `
      <tr>
        <td>${sanitizeText(r.name)}</td>
        <td>${sanitizeText(r.departmentName)}</td>
        <td>${Number(r.slotsRequired || 1)}</td>
        <td>${sanitizeText(r.minDjLevel || "COME")}</td>
        <td>${sanitizeText(r.stipendDisplay || formatCurrencyNZD(r.stipendAmount || 0))}</td>
        <td>${statusLabel}${allowed ? "" : " (View Only)"}</td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="6">No service roles configured yet.</td></tr>`;

  return `
    <h4>Service Roles</h4>
    <div class="table-responsive">
      <table>
        <thead><tr><th>Role</th><th>Department</th><th>Slots</th><th>Min DJ</th><th>Allowance (NZD)</th><th>Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderManagementForms(authState, departments = []) {
  if (!canManageDeptOrRole(authState)) {
    return `<p><small>View mode: Only System Admin, Church Coordinator, or specially assigned Department &amp; Role Managers can add or archive departments and roles.</small></p>`;
  }

  // Batasi pilihan departemen ke scope yang boleh dikelola pengguna saat ini
  const deptOptions = departments
    .filter((d) => d.active !== false && canManageDeptOrRole(authState, d.id, d.name))
    .map((d) => `<option value="${sanitizeText(d.id)}" data-name="${sanitizeText(cleanText(d.name))}">${sanitizeText(d.name)}</option>`)
    .join("");

  return `
    <div class="myp-forms-grid">
      <form id="myp-create-dept-form" class="myp-subform">
        <h4>Add Department</h4>
        <label for="myp-dept-name">Department Name</label><br />
        <input id="myp-dept-name" name="deptName" type="text" required placeholder="e.g. Media & Production" /><br />
        <label for="myp-dept-budget">Budget (NZD)</label><br />
        <input id="myp-dept-budget" name="budget" type="number" step="0.01" min="0" value="0" /><br />
        <label for="myp-dept-desc">Description</label><br />
        <input id="myp-dept-desc" name="description" type="text" placeholder="Department scope or notes" /><br />
        <button type="submit" class="ui-btn-primary">Save Department</button>
      </form>
      <form id="myp-create-role-form" class="myp-subform">
        <h4>Add Service Role</h4>
        <label for="myp-role-dept">Department</label><br />
        <select id="myp-role-dept" name="department">${deptOptions || `<option value="" data-name="General">General</option>`}</select><br />
        <label for="myp-role-name">Role Name</label><br />
        <input id="myp-role-name" name="roleName" type="text" required placeholder="e.g. Sound Operator" /><br />
        <label for="myp-role-slots">Slots Needed</label><br />
        <input id="myp-role-slots" name="slots" type="number" min="1" value="1" /><br />
        <label for="myp-role-stipend">Stipend / Allowance (NZD)</label><br />
        <input id="myp-role-stipend" name="stipend" type="number" step="0.01" min="0" value="0" /><br />
        <button type="submit" class="ui-btn-primary">Save Service Role</button>
      </form>
    </div>
  `;
}

export function renderDeptRoleManagementCard(authState, departments = [], roles = []) {
  return `
    <section class="content-card" aria-label="Departments & Service Roles">
      <h3>Departments &amp; Service Roles</h3>
      ${renderManagementForms(authState, departments)}
      ${renderDepartmentTable(authState, departments)}
      ${renderRoleTable(authState, roles)}
    </section>
  `;
}
