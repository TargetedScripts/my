/**
 * Nama Script: js/ui/dept-roles-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai js/state/store.js dan js/utils/format-helpers.js
 * Tujuan Script: Merender tampilan sub-tab Departments & Service Roles di My Portal tanpa kolom lead, budget, atau allowance.
 */

import { getMyPortalAccess, normalizeRoleKey } from "../state/store.js";
import { escapeHtml, formatCurrencyNZD, formatDateAuckland } from "../utils/format-helpers.js";

function renderDepartmentsTable(departments = []) {
  if (!Array.isArray(departments) || departments.length === 0) {
    return `
      <tr>
        <td colspan="4" class="p-4 text-center text-xs text-slate-500">No departments configured yet.</td>
      </tr>
    `;
  }

  return departments
    .map((dept, index) => {
      const isActive = dept?.active !== false;
      const badgeClass = isActive
        ? "bg-emerald-100 text-emerald-800"
        : "bg-slate-200 text-slate-600";
      const statusLabel = isActive ? "Active" : "Inactive";
      const updatedText = dept?.updatedAt ? formatDateAuckland(dept.updatedAt) : "-";

      return `
        <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs">
          <td class="p-3 font-mono text-slate-500">${index + 1}</td>
          <td class="p-3 font-semibold text-slate-900">${escapeHtml(dept?.name || dept?.id || "-")}</td>
          <td class="p-3"><span class="px-2 py-0.5 rounded-full font-bold ${badgeClass}">${statusLabel}</span></td>
          <td class="p-3 text-right text-slate-500">${escapeHtml(updatedText)}</td>
        </tr>
      `;
    })
    .join("");
}

function renderServiceRolesTable(roles = []) {
  if (!Array.isArray(roles) || roles.length === 0) {
    return `
      <tr>
        <td colspan="5" class="p-4 text-center text-xs text-slate-500">No service roles configured yet.</td>
      </tr>
    `;
  }

  return roles
    .map((role, idx) => {
      const orderNum = Number.isFinite(Number(role?.order)) ? Number(role.order) : idx + 1;
      const minDj = escapeHtml(role?.minDj || role?.djLevel || "Come");
      const reimburseLabel = role?.reimburse ? "Eligible" : "Standard";
      const sampleRate = role?.reimburse && Number(role?.rateNZD) > 0
        ? formatCurrencyNZD(role.rateNZD)
        : "-";

      return `
        <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs">
          <td class="p-3 font-mono text-slate-500">${orderNum}</td>
          <td class="p-3 font-semibold text-slate-900">${escapeHtml(role?.name || "-")}</td>
          <td class="p-3 text-slate-600">${escapeHtml(role?.departmentName || role?.department || "-")}</td>
          <td class="p-3"><span class="px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded font-semibold">DJ ${minDj}</span></td>
          <td class="p-3 text-right text-slate-600">${escapeHtml(reimburseLabel)}${sampleRate !== "-" ? ` (${escapeHtml(sampleRate)})` : ""}</td>
        </tr>
      `;
    })
    .join("");
}

/**
 * Merender panel Departments & Service Roles ke dalam container target di My Portal.
 */
export function renderDeptRolesView(profile, data = {}, mountId = "dept-roles-mount") {
  const container = document.getElementById(mountId);
  if (!container) {
    console.warn(`[dept-roles-view] Mount container "#${mountId}" not found.`);
    return;
  }

  try {
    const access = getMyPortalAccess(profile);
    const activeRole = normalizeRoleKey(profile?.accessLevel || profile?.role);

    if (!access.canManageDeptRoles) {
      container.innerHTML = `
        <div class="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
          Access restricted: Departments &amp; Service Roles management requires an assigned manager, leader, coordinator, or admin role.
        </div>
      `;
      return;
    }

    const departments = Array.isArray(data.departments) ? data.departments : [];
    const roles = Array.isArray(data.roles) ? data.roles : [];

    container.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-amber-700">MY PORTAL • MINISTRY STRUCTURE</span>
          <h3 class="font-bold text-base text-slate-900">Departments &amp; Service Roles</h3>
          <p class="text-xs text-slate-500">Active role scope: <span class="font-semibold text-slate-700">${escapeHtml(activeRole)}</span></p>
        </div>
        <div class="flex items-center gap-2 text-xs">
          <span class="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold">${departments.length} Departments</span>
          <span class="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold">${roles.length} Service Roles</span>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <div class="p-3.5 border-b border-slate-200">
            <h4 class="font-bold text-xs uppercase tracking-wider text-slate-700">Departments</h4>
          </div>
          <table class="w-full text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th class="p-3 w-14">#</th>
                <th class="p-3">Department Name</th>
                <th class="p-3">Status</th>
                <th class="p-3 text-right">Updated</th>
              </tr>
            </thead>
            <tbody id="myportal-tbody-departments">${renderDepartmentsTable(departments)}</tbody>
          </table>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <div class="p-3.5 border-b border-slate-200">
            <h4 class="font-bold text-xs uppercase tracking-wider text-slate-700">Service Roles</h4>
          </div>
          <table class="w-full text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th class="p-3 w-16">Order</th>
                <th class="p-3">Role Name</th>
                <th class="p-3">Department</th>
                <th class="p-3">Min DJ</th>
                <th class="p-3 text-right">Reimbursement</th>
              </tr>
            </thead>
            <tbody id="myportal-tbody-service-roles">${renderServiceRolesTable(roles)}</tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    console.error("[dept-roles-view] Failed to render Departments & Service Roles:", err);
    container.innerHTML = `
      <div class="bg-red-50 border border-red-200 rounded-xl p-4 text-xs text-red-700">
        Unable to render Departments &amp; Service Roles view.
      </div>
    `;
  }
}
