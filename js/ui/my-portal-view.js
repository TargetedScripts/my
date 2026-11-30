// Nama Script: js/ui/my-portal-view.js
// File Terkoneksi / Dipakai: Mengimpor dari js/ui/my-portal-dept-roles.js dan js/utils/format-utils.js; dipanggil oleh js/main.js untuk tab My Portal.
// Tujuan Script: Merender tampilan utama My Portal berbasis peran pengguna (member, serving member, assigned department/role manager, church coordinator, dan system admin) tanpa kueri database langsung.

import { renderDeptRoleManagementCard } from "./my-portal-dept-roles.js";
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
    if (deptForm && typeof latestHandlers.onCreateDepartment === "function") {
      event.preventDefault();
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
    if (roleForm && typeof latestHandlers.onCreateServiceRole === "function") {
      event.preventDefault();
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
    container.innerHTML = `<div class="content-card"><h2>My Portal</h2><p>Please sign in to view your member profile, ministry serving duties, and role-based portal tools.</p></div>`;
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
