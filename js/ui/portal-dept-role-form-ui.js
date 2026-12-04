/*
Nama Script: js/ui/portal-dept-role-form-ui.js
File Terkoneksi / Dipakai: js/ui/portal-dept-roles-ui.js
Tujuan Script: Merender form tambah/edit dan tabel daftar Ministry Roles pada panel My Portal.
*/

const DJ_LEVELS = ["Come", "Grow", "Serve", "Lead"];

function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getDeptName(departments, deptId) {
  return departments.find((d) => d.id === deptId)?.name || deptId || "General";
}

function renderRoleRowsHtml(roles, departments) {
  if (!roles.length) {
    return `<tr><td colspan="4" class="p-3 text-center text-slate-400">No roles found.</td></tr>`;
  }
  return roles.map((r, idx) => {
    const active = r.is_active !== false && r.active !== false;
    const slots = Math.max(1, Number(r.slots_count) || 1);
    return `
      <tr class="border-b border-slate-100 last:border-b-0">
        <td class="p-2.5 font-mono text-slate-500">${Number(r.sort_order) || idx + 1}</td>
        <td class="p-2.5">
          <div class="font-bold text-slate-900">${esc(r.role_name || r.name || "")}</div>
          <div class="text-[11px] text-slate-500">${esc(getDeptName(departments, r.department_id))} • DJ ${esc(r.min_dj_level || "Come")} • ${slots} slot(s)</div>
        </td>
        <td class="p-2.5">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
            active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
          }">${active ? "Active" : "Disabled"}</span>
        </td>
        <td class="p-2.5 text-right whitespace-nowrap space-x-1">
          <button type="button" data-edit-role="${esc(r.id)}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">Edit</button>
          <button type="button" data-toggle-role="${esc(r.id)}" data-role-active="${active}" class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold">${active ? "Disable" : "Enable"}</button>
          <button type="button" data-delete-role="${esc(r.id)}" data-role-name="${esc(r.role_name || "")}" class="px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 font-semibold">Delete</button>
        </td>
      </tr>
    `;
  }).join("");
}

export function renderRoleSectionHtml(roles, departments, editingRole) {
  const deptOpts = departments
    .filter((d) => d.is_active !== false && d.active !== false)
    .map((d) => `<option value="${esc(d.id)}" ${editingRole?.department_id === d.id ? "selected" : ""}>${esc(d.name)}</option>`)
    .join("");
  const defaultOrder = Number(editingRole?.sort_order) || roles.length + 1;
  const isChecked = editingRole ? editingRole.is_active !== false : true;

  return `
    <div class="space-y-3">
      <form id="form-portal-role" class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
        <p class="font-bold text-slate-900">${editingRole ? "Edit Ministry Role" : "Add Ministry Role"}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input id="role-name-input" type="text" required value="${esc(editingRole?.role_name || "")}" placeholder="Role name (e.g. Singer)" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
          <select id="role-dept-input" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg">${deptOpts}</select>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <select id="role-dj-input" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg">
            ${DJ_LEVELS.map((lvl) => `<option value="${lvl}" ${String(editingRole?.min_dj_level || "Come").toLowerCase() === lvl.toLowerCase() ? "selected" : ""}>DJ ${lvl}</option>`).join("")}
          </select>
          <input id="role-slots-input" type="number" min="1" max="20" value="${Math.max(1, Number(editingRole?.slots_count) || 1)}" placeholder="Slots" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
          <input id="role-order-input" type="number" min="1" value="${defaultOrder}" placeholder="Order" class="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div class="flex items-center gap-3 font-semibold text-slate-700">
            <label class="flex items-center gap-1"><input id="role-reimburse-input" type="checkbox" ${editingRole?.can_reimburse ? "checked" : ""} /> Reimburse</label>
            <label class="flex items-center gap-1"><input id="role-universal-input" type="checkbox" ${editingRole?.is_universal ? "checked" : ""} /> Shared</label>
            <label class="flex items-center gap-1"><input id="role-active-input" type="checkbox" ${isChecked ? "checked" : ""} /> Active</label>
          </div>
          <div class="space-x-1.5">
            ${editingRole ? `<button type="button" id="btn-cancel-role-edit" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>` : ""}
            <button type="submit" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-bold">${editingRole ? "Update Role" : "Save Role"}</button>
          </div>
        </div>
      </form>
      <div class="overflow-x-auto border border-slate-200 rounded-xl">
        <table class="w-full text-left"><tbody>${renderRoleRowsHtml(roles, departments)}</tbody></table>
      </div>
    </div>
  `;
}
