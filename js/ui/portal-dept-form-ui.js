/*
Nama Script: js/ui/portal-dept-form-ui.js
File Terkoneksi / Dipakai: js/ui/portal-dept-head-picker.js, js/ui/portal-dept-roles-ui.js
Tujuan Script: Merender form tambah/edit Department beserta dropdown list department head dan tabel daftar department di My Portal.
*/

import {
  extractInitialLeadEmails,
  renderDeptHeadPickerHtml
} from "./portal-dept-head-picker.js";

function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderDeptRowsHtml(departments = []) {
  if (!departments.length) {
    return `<tr><td colspan="4" class="p-3 text-center text-slate-400">No departments found.</td></tr>`;
  }

  return departments.map((d, idx) => {
    const active = d.is_active !== false && d.active !== false;
    const leads = extractInitialLeadEmails(d).join(", ");
    return `
      <tr class="border-b border-slate-100 last:border-b-0">
        <td class="p-2.5 font-mono text-slate-500">${Number(d.sort_order) || idx + 1}</td>
        <td class="p-2.5">
          <div class="font-bold text-slate-900">${esc(d.name || "")}</div>
          ${leads ? `<div class="text-[11px] text-slate-500">${esc(leads)}</div>` : ""}
        </td>
        <td class="p-2.5">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
            active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
          }">${active ? "Active" : "Inactive"}</span>
        </td>
        <td class="p-2.5 text-right whitespace-nowrap space-x-1">
          <button type="button" data-edit-dept="${esc(d.id)}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">Edit</button>
          <button type="button" data-toggle-dept="${esc(d.id)}" data-dept-active="${active}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">${active ? "Disable" : "Enable"}</button>
        </td>
      </tr>
    `;
  }).join("");
}

export function renderDeptSectionHtml(state) {
  const editingDept = state.departments.find((d) => d.id === state.editingDeptId) || null;
  const defaultOrder = Number(editingDept?.sort_order) || state.departments.length + 1;
  const isChecked = editingDept ? editingDept.is_active !== false : true;

  return `
    <div class="space-y-3">
      <form id="form-portal-dept" class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
        <p class="font-bold text-slate-900">${editingDept ? "Edit Department" : "Add Department"}</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input id="dept-name-input" type="text" required value="${esc(editingDept?.name || "")}" placeholder="Department name" class="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
          <input id="dept-order-input" type="number" min="1" value="${defaultOrder}" placeholder="Order" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
        </div>
        ${renderDeptHeadPickerHtml(state.draftHeadEmails, state.disciples)}
        <div class="flex items-center justify-between pt-1">
          <label class="flex items-center gap-1.5 font-semibold text-slate-700">
            <input id="dept-active-input" type="checkbox" ${isChecked ? "checked" : ""} /> Active
          </label>
          <div class="space-x-1.5">
            ${editingDept ? `<button type="button" id="btn-cancel-dept-edit" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>` : ""}
            <button type="submit" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-bold">${editingDept ? "Update Dept" : "Save Dept"}</button>
          </div>
        </div>
      </form>
      <div class="overflow-x-auto border border-slate-200 rounded-xl">
        <table class="w-full text-left"><tbody>${renderDeptRowsHtml(state.departments)}</tbody></table>
      </div>
    </div>
  `;
}
