// Nama Script: js/ui/my-portal-view.js
// File Terkoneksi / Dipakai: Mengimpor dari js/services/dept-role-access.js dan js/utils/format-utils.js; dipanggil oleh js/main.js untuk tab My Portal.
// Tujuan Script: Merender tampilan My Portal berbasis peran pengguna (member, serving member, assigned department/role manager, church coordinator, dan system admin) serta daftar/form departemen dan peran layanan dalam bahasa Inggris.

import { canManageDeptOrRole } from "../services/dept-role-access.js";
import { cleanText, formatCurrencyNZD, formatDateAuckland, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-my-portal-view]";
let eventsBound = false;
let latestHandlers = {};
let latestNotice = { text: "", isError: false };

function renderRoleBadge(role = "member") {
  const normalized = cleanText(role || "member").toLowerCase();
  const labels = {
    super_admin: "System Admin (Super Admin)",
    admin: "System Admin",
    coordinator: "Church Coordinator",
    dept_role_manager: "Department & Role Manager",
    dept_head: "Department Head",
    leader: "Ministry Leader",
    member: "Church Member"
  };
  return sanitizeText(labels[normalized] || normalized.toUpperCase());
}

function renderDeptRoleManagementCard(authState, departments, roles) {
  const canManageAny = canManageDeptOrRole(authState);
  const deptRows = (departments || []).map((d) => {
    const allowed = canManageDeptOrRole(authState, d.id, d.name);
    const scopeTag = d.isAssignedToUser ? "Assigned to You" : allowed ? "Managed Scope" : "Read Only";
    const statusLabel = d.active === false ? "Archived" : "Active";
    const toggleLabel = d.active === false ? "Activate" : "Archive";
    const actionBtn = allowed
      ? `<button type="button" class="ui-btn-secondary myp-toggle-dept-btn" data-id="${sanitizeText(d.id)}" data-next-active="${d.active === false ? "true" : "false"}">${toggleLabel}</button>`
      : `<span>-</span>`;

    return `
      <tr>
        <td>${sanitizeText(d.name)}</td>
        <td>${sanitizeText(d.leadName || d.leadUid || "-")}</td>
        <td>${sanitizeText(d.budgetDisplay || formatCurrencyNZD(d.budgetAmount || 0))}</td>
        <td>${sanitizeText(scopeTag)}</td>
        <td>${statusLabel}</td>
        <td>${actionBtn}</td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="6">No departments configured yet.</td></tr>`;

  const roleRows = (roles || []).map((r) => {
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

  const deptOptions = (departments || [])
    .filter((d) => d.active !== false && canManageDeptOrRole(authState, d.id, d.name))
    .map((d) => `<option value="${sanitizeText(d.id)}" data-name="${sanitizeText(d.name)}">${sanitizeText(d.name)}</option>`)
    .join("");

  const formsHtml = canManageAny ? `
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
  ` : `<p><small>View mode: Only System Admin, Church Coordinator, or specially assigned Department &amp; Role Managers can add or archive departments and roles.</small></p>`;

  return `
    <section class="content-card" aria-label="Departments & Service Roles">
      <h3>Departments &amp; Service Roles</h3>
      ${formsHtml}
      <h4>Departments</h4>
      <div class="table-responsive">
        <table>
          <thead><tr><th>Department</th><th>Lead</th><th>Budget (NZD)</th><th>Access</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${deptRows}</tbody>
        </table>
      </div>
      <h4>Service Roles</h4>
      <div class="table-responsive">
        <table>
          <thead><tr><th>Role</th><th>Department</th><th>Slots</th><th>Min DJ</th><th>Allowance (NZD)</th><th>Status</th></tr></thead>
          <tbody>${roleRows}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderServingSummaryCard(assignments = [], userUid = "") {
  const mine = (assignments || []).filter((a) => userUid && (a.memberUid === userUid || a.uid === userUid));
  const rows = mine.map((item) => `
    <tr>
      <td>${sanitizeText(item.serviceDateDisplay || formatDateAuckland(item.serviceDateIso) || "-")}</td>
      <td>${sanitizeText(item.serviceName || "Sunday Service")}</td>
      <td>${sanitizeText(item.department || "General")}</td>
      <td>${sanitizeText(item.roleName || "Volunteer")}</td>
      <td>${sanitizeText(item.status || "Scheduled")}</td>
      <td>${sanitizeText(item.allowanceDisplay || formatCurrencyNZD(item.allowance ?? 0))}</td>
    </tr>
  `).join("") || `<tr><td colspan="6">No active ministry serving assignments yet. You can explore departments or update your ministry interests.</td></tr>`;

  return `
    <section class="content-card" aria-label="My Ministry Involvement">
      <h3>My Ministry Involvement</h3>
      <div class="table-responsive">
        <table>
          <thead><tr><th>Date (dd/mm/yyyy)</th><th>Service</th><th>Department</th><th>Role</th><th>Status</th><th>Allowance (NZD)</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

// Delegasi event menjaga listener tetap idempoten saat tampilan di-render ulang.
function bindMyPortalEvents(container) {
  if (eventsBound) return;
  eventsBound = true;

  container.addEventListener("submit", async (event) => {
    const deptForm = event.target.closest("#myp-create-dept-form");
    if (deptForm) {
      event.preventDefault();
      if (typeof latestHandlers.onCreateDepartment !== "function") return;
      const res = await latestHandlers.onCreateDepartment({
        name: cleanText(deptForm.querySelector("#myp-dept-name")?.value || ""),
        budgetAmount: Number(deptForm.querySelector("#myp-dept-budget")?.value || 0),
        description: cleanText(deptForm.querySelector("#myp-dept-desc")?.value || "")
      });
      latestNotice = { text: res?.ok ? "Department saved." : (res?.error || "Failed to save department."), isError: !res?.ok };
      if (typeof latestHandlers.onRequestRefresh === "function") await latestHandlers.onRequestRefresh();
      return;
    }

    const roleForm = event.target.closest("#myp-create-role-form");
    if (roleForm) {
      event.preventDefault();
      if (typeof latestHandlers.onCreateServiceRole !== "function") return;
      const selectEl = roleForm.querySelector("#myp-role-dept");
      const selectedOpt = selectEl?.options?.[selectEl.selectedIndex];
      const res = await latestHandlers.onCreateServiceRole({
        departmentId: cleanText(selectEl?.value || ""),
        departmentName: cleanText(selectedOpt?.getAttribute("data-name") || selectedOpt?.textContent || "General"),
        name: cleanText(roleForm.querySelector("#myp-role-name")?.value || ""),
        slotsRequired: Number(roleForm.querySelector("#myp-role-slots")?.value || 1),
        stipendAmount: Number(roleForm.querySelector("#myp-role-stipend")?.value || 0)
      });
      latestNotice = { text: res?.ok ? "Service role saved." : (res?.error || "Failed to save service role."), isError: !res?.ok };
      if (typeof latestHandlers.onRequestRefresh === "function") await latestHandlers.onRequestRefresh();
    }
  });

  container.addEventListener("click", async (event) => {
    const btn = event.target.closest(".myp-toggle-dept-btn");
    if (!btn || typeof latestHandlers.onToggleDepartmentActive !== "function") return;
    const deptId = cleanText(btn.getAttribute("data-id") || "");
    const nextActive = btn.getAttribute("data-next-active") === "true";
    const res = await latestHandlers.onToggleDepartmentActive(deptId, nextActive);
    latestNotice = { text: res?.ok ? "Department status updated." : (res?.error || "Failed to update department."), isError: !res?.ok };
    if (typeof latestHandlers.onRequestRefresh === "function") await latestHandlers.onRequestRefresh();
  });
}

export function renderMyPortalView(stateSnapshot, portalPayload = {}, handlers = {}) {
  const container = document.getElementById("app-view-container");
  if (!container) {
    console.warn(`${MODULE_TAG} #app-view-container not found.`);
    return;
  }

  latestHandlers = handlers || {};
  bindMyPortalEvents(container);

  const authState = stateSnapshot?.auth || {};
  if (!authState.user) {
    container.innerHTML = `
      <div class="content-card">
        <h2>My Portal</h2>
        <p>Please sign in to view your member profile, ministry serving duties, and role-based portal tools.</p>
      </div>
    `;
    return;
  }

  const displayName = sanitizeText(cleanText(authState.user.displayName || authState.user.email || "Member"));
  const roleBadge = renderRoleBadge(authState.role);
  const noticeHtml = latestNotice.text
    ? `<div class="${latestNotice.isError ? "ui-error-banner" : "ui-status-note"}" role="${latestNotice.isError ? "alert" : "status"}">${sanitizeText(latestNotice.text)}</div>`
    : "";

  container.innerHTML = `
    <div class="content-module">
      <h2>My Portal</h2>
      ${noticeHtml}
      <section class="content-card">
        <h3>Member Access Summary</h3>
        <p>Signed in as <strong>${displayName}</strong> • Access Role: <strong>${roleBadge}</strong></p>
      </section>
      ${renderServingSummaryCard(portalPayload.assignments || [], authState.user.uid)}
      ${renderDeptRoleManagementCard(authState, portalPayload.departments || [], portalPayload.roles || [])}
    </div>
  `;
}
