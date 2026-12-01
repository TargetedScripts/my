/*
Nama Script: js/master/master-roles.js
File Terkoneksi / Dipakai: js/ui-master.js, js/db-master.js
Tujuan Script: Mengelola pengurutan, pembersihan, konsolidasi Singer, dan rendering tabel Roles Reference pada Master Data.
*/

import { saveRoleReference, deleteRoleReference } from "../db-master.js";

const LEGACY_SINGER_NAMES = ["Singer 1", "Singer 2", "Singer 3"];
const VOCAL_GROUP_NAMES = ["Worship Leader", "Singer", ...LEGACY_SINGER_NAMES];
const DJ_RANK = { come: 1, grow: 2, serve: 3, lead: 4 };

export function isUniversalRole(role) {
  if (role?.is_universal === true) return true;
  return /cuci piring|vacuum/i.test(role?.role_name || "");
}

export function normalizeInterestList(interests = []) {
  const arr = Array.isArray(interests) ? interests : [];
  const out = [];
  const seen = new Set();

  for (const item of arr) {
    const raw = String(item || "").trim();
    if (!raw) continue;
    const mapped = LEGACY_SINGER_NAMES.some(s => s.toLowerCase() === raw.toLowerCase()) ? "Singer" : raw;
    const key = mapped.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(mapped);
    }
  }
  return out;
}

function compareRolesByKey(a, b, key, getDeptLabel) {
  switch (key) {
    case "role_name":
      return String(a.role_name || "").localeCompare(String(b.role_name || ""), undefined, { sensitivity: "base" });
    case "department":
      return getDeptLabel(a.department_id).localeCompare(getDeptLabel(b.department_id), undefined, { sensitivity: "base" });
    case "min_dj_level": {
      const ra = DJ_RANK[String(a.min_dj_level || "come").trim().toLowerCase()] || 99;
      const rb = DJ_RANK[String(b.min_dj_level || "come").trim().toLowerCase()] || 99;
      return ra - rb;
    }
    case "can_reimburse":
      return (a.can_reimburse ? 1 : 0) - (b.can_reimburse ? 1 : 0);
    case "slots_count":
      return (Number(a.slots_count) || 1) - (Number(b.slots_count) || 1);
    case "is_active":
      return (a.is_active !== false ? 1 : 0) - (b.is_active !== false ? 1 : 0);
    case "sort_order":
    default:
      return (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999);
  }
}

export function applyRolesSort(roles, sortBy, sortDir, getDeptLabel) {
  const factor = sortDir === "desc" ? -1 : 1;
  return [...roles].sort((a, b) => {
    const cmp = compareRolesByKey(a, b, sortBy, getDeptLabel);
    if (cmp !== 0) return cmp * factor;
    if (sortBy !== "sort_order") {
      const orderCmp = compareRolesByKey(a, b, "sort_order", getDeptLabel);
      if (orderCmp !== 0) return orderCmp;
    }
    return String(a.role_name || "").localeCompare(String(b.role_name || ""), undefined, { sensitivity: "base" });
  });
}

export function updateSortableRoleHeaders(panelRoles, state) {
  const theadRow = panelRoles.querySelector("table thead tr");
  if (!theadRow) return;

  const sortMap = [
    { key: "sort_order", label: "ORDER", align: "text-left" },
    { key: "role_name", label: "ROLE NAME", align: "text-left" },
    { key: "department", label: "DEPARTMENT", align: "text-left" },
    { key: "min_dj_level", label: "MIN DJ", align: "text-left" },
    { key: "can_reimburse", label: "REIMBURSE", align: "text-left" },
    { key: "slots_count", label: "SLOTS", align: "text-center" },
    { key: "is_active", label: "STATUS", align: "text-right" }
  ];

  Array.from(theadRow.children).forEach((th, idx) => {
    const cfg = sortMap[idx];
    if (!cfg) return;
    const isActive = state.sortBy === cfg.key;
    const arrow = isActive ? (state.sortDir === "asc" ? " ▲" : " ▼") : " ↕";
    th.className = `p-3 ${cfg.align} cursor-pointer select-none hover:bg-slate-100/80 ${isActive ? "text-slate-900 font-bold" : ""}`;
    th.setAttribute("onclick", `window.sortRolesByColumn('${cfg.key}')`);
    th.innerHTML = `${cfg.label}<span class="text-[10px] ${isActive ? "text-slate-800" : "text-slate-400"}">${arrow}</span>`;
  });

  const resetBtn = document.getElementById("btn-reset-role-sort");
  if (resetBtn) {
    const isCustom = !(state.sortBy === "sort_order" && state.sortDir === "asc");
    resetBtn.classList.toggle("hidden", !isCustom);
  }
}

export function ensureRoleManagementControlsUI(state) {
  const panelRoles = document.getElementById("panel-roles") || document.getElementById("tbody-roles")?.closest("section, div[id*='panel']");
  if (!panelRoles) return;

  const theadRow = panelRoles.querySelector("table thead tr");
  if (theadRow && !document.getElementById("th-role-slots")) {
    const thSlots = document.createElement("th");
    thSlots.id = "th-role-slots";
    thSlots.className = "p-3 text-center";
    thSlots.textContent = "SLOTS";
    theadRow.insertBefore(thSlots, theadRow.lastElementChild || null);
  }
  if (theadRow && !document.getElementById("th-role-actions")) {
    const th = document.createElement("th");
    th.id = "th-role-actions";
    th.className = "p-3 text-right";
    th.textContent = "ACTIONS";
    theadRow.appendChild(th);
  }

  const tableWrap = panelRoles.querySelector("table")?.parentElement;
  if (tableWrap && !document.getElementById("roles-cleanup-toolbar")) {
    const bar = document.createElement("div");
    bar.id = "roles-cleanup-toolbar";
    bar.className = "bg-amber-50/70 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs mb-3";
    bar.innerHTML = `
      <div class="text-slate-700"><strong>Master Role Cleanup:</strong> Sort columns, merge Singer 1–3 into <strong>Singer</strong> (3 slots), or remove disabled/duplicate roles.</div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="btn-reset-role-sort" class="hidden px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold rounded-lg">↺ Reset Order Sort</button>
        <button type="button" id="btn-consolidate-singers" class="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-bold rounded-lg">🎵 Merge Singer 1–3 → Singer (3 Slots)</button>
        <button type="button" id="btn-ensure-shared-roles" class="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold rounded-lg">+ Ensure Cuci Piring 1–3 & Vacuum</button>
        <button type="button" id="btn-purge-disabled-and-dups" class="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg">🗑 Delete Disabled & Duplicates</button>
      </div>
    `;
    panelRoles.insertBefore(bar, tableWrap);
  }
  updateSortableRoleHeaders(panelRoles, state);
}

export function renderRolesTable(state) {
  const tbody = document.getElementById("tbody-roles");
  if (!tbody) return;
  const panelRoles = tbody.closest("section, div[id*='panel']") || document;
  updateSortableRoleHeaders(panelRoles, state);

  if (!state.roles.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="p-4 text-center text-xs text-slate-500">No roles found in roles_reference.</td></tr>`;
    return;
  }

  const deptOptions = state.departments.filter(d => d.is_active !== false);
  tbody.innerHTML = state.roles.map((r, idx) => {
    const isActive = r.is_active !== false;
    const orderNum = Number(r.sort_order) || idx + 1;
    const slotsCount = Math.max(1, Number(r.slots_count) || 1);
    const isVocal = VOCAL_GROUP_NAMES.includes(r.role_name);
    const selectHtml = `<select onchange="window.changeRoleDepartment('${r.id}', this.value)" class="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white text-slate-800">${deptOptions.map(d => `<option value="${d.id}" ${d.id === r.department_id ? "selected" : ""}>${d.name}</option>`).join("")}</select>`;

    return `
      <tr class="border-b border-slate-100 last:border-b-0 ${isVocal ? "bg-amber-50/40" : ""}">
        <td class="p-3 whitespace-nowrap">
          <div class="flex items-center gap-1">
            <button type="button" onclick="window.moveRoleRow(${idx}, -1)" ${idx === 0 ? "disabled" : ""} class="px-1.5 py-0.5 text-xs font-bold rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-35">↑</button>
            <button type="button" onclick="window.moveRoleRow(${idx}, 1)" ${idx === state.roles.length - 1 ? "disabled" : ""} class="px-1.5 py-0.5 text-xs font-bold rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-35">↓</button>
            <input type="number" min="1" step="1" value="${orderNum}" onchange="window.setRoleOrderNumber(${idx}, this.value)" class="w-14 px-1.5 py-0.5 text-xs font-mono border border-slate-300 rounded text-center bg-white" />
          </div>
        </td>
        <td class="p-3 font-semibold text-slate-900">${r.role_name}${isVocal ? ` <span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 font-bold">Vocal</span>` : ""}${isUniversalRole(r) ? ` <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">Shared</span>` : ""}</td>
        <td class="p-3 text-slate-700">${selectHtml}</td>
        <td class="p-3"><span class="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">DJ ${r.min_dj_level || "Come"}</span></td>
        <td class="p-3 text-xs">${r.can_reimburse ? `<span class="font-semibold text-emerald-700">✓ Yes</span>` : `<span class="text-slate-400">—</span>`}</td>
        <td class="p-3 text-center"><input type="number" min="1" max="20" step="1" value="${slotsCount}" onchange="window.changeRoleSlotsCount('${r.id}', this.value)" class="w-14 px-1.5 py-0.5 text-xs font-mono border border-slate-300 rounded text-center bg-white" /></td>
        <td class="p-3 text-right"><button type="button" onclick="window.toggleRoleStatus('${r.id}', ${isActive})" class="text-xs font-bold px-2.5 py-1 rounded-full ${isActive ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" : "bg-red-100 text-red-700 hover:bg-red-200"}">${isActive ? "Active" : "Disabled"}</button></td>
        <td class="p-3 text-right whitespace-nowrap"><button type="button" onclick="window.deleteRolePermanent('${r.id}', '${(r.role_name || "").replace(/'/g, "\\'")}')" class="text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100">Delete</button></td>
      </tr>
    `;
  }).join("");
}

export async function persistAllRoleOrders(state) {
  state.roles = state.roles.map((r, idx) => ({ ...r, sort_order: Number(idx + 1) }));
  await Promise.all(state.roles.map((r, idx) => saveRoleReference(r.id, { sort_order: Number(idx + 1) })));
  renderRolesTable(state);
}

export async function consolidateSingersAction(state, getDeptLabel, onReload) {
  const legacyRoles = state.roles.filter(r => LEGACY_SINGER_NAMES.some(s => s.toLowerCase() === (r.role_name || "").trim().toLowerCase()));
  const singerRole = state.roles.find(r => (r.role_name || "").trim().toLowerCase() === "singer");
  const targetDeptId = singerRole?.department_id || legacyRoles[0]?.department_id || state.departments[0]?.id || "worship";
  const targetDeptName = getDeptLabel(targetDeptId);
  const wlRole = state.roles.find(r => (r.role_name || "").trim().toLowerCase() === "worship leader");
  const singerSortOrder = singerRole ? (Number(singerRole.sort_order) || 3) : ((Number(wlRole?.sort_order) || 2) + 1);

  if (singerRole) {
    await saveRoleReference(singerRole.id, { role_name: "Singer", department_id: targetDeptId, dept_name: targetDeptName, slots_count: Math.max(3, Number(singerRole.slots_count) || 3), sort_order: singerSortOrder, is_active: true });
  } else {
    await saveRoleReference(null, { role_name: "Singer", department_id: targetDeptId, dept_name: targetDeptName, min_dj_level: "Come", can_reimburse: false, slots_count: 3, sort_order: singerSortOrder, is_active: true });
  }
  for (const lr of legacyRoles) await deleteRoleReference(lr.id);
  await onReload();
  alert('Singer 1–3 merged into "Singer" (3 slots).');
}

export async function ensureSharedRolesAction(state, getDeptLabel, onReload) {
  const targetDeptId = state.departments.some(d => d.id === "usher_facility") ? "usher_facility" : (state.departments[0]?.id || "usher_facility");
  const targetDeptName = getDeptLabel(targetDeptId);
  let maxOrder = state.roles.reduce((max, r) => Math.max(max, Number(r.sort_order) || 0), 0);

  for (const label of ["Cuci Piring 1", "Cuci Piring 2", "Cuci Piring 3", "Vacuum"]) {
    const exists = state.roles.some(r => (r.role_name || "").trim().toLowerCase() === label.toLowerCase());
    if (!exists) {
      maxOrder += 1;
      await saveRoleReference(null, { role_name: label, department_id: targetDeptId, dept_name: targetDeptName, min_dj_level: "Come", can_reimburse: false, slots_count: 1, is_universal: true, sort_order: maxOrder, is_active: true });
    }
  }
  await onReload();
  alert("Cuci Piring 1–3 & Vacuum are ready under Usher & Facility.");
}

export async function purgeDisabledAndDuplicatesAction(state, onReload) {
  const seen = new Set();
  const toDelete = [];
  const ordered = [...state.roles].sort((a, b) => ((a.is_active !== false ? 0 : 1) - (b.is_active !== false ? 0 : 1)) || ((Number(a.sort_order) || 999) - (Number(b.sort_order) || 999)));

  for (const r of ordered) {
    const norm = (r.role_name || "").trim().toLowerCase();
    if (r.is_active === false || (norm && seen.has(norm))) toDelete.push(r);
    else if (norm) seen.add(norm);
  }
  if (!toDelete.length) {
    alert("No disabled or duplicate roles found.");
    return;
  }
  if (!confirm(`Permanently delete ${toDelete.length} role(s)?`)) return;
  for (const item of toDelete) await deleteRoleReference(item.id);
  await onReload();
  alert(`${toDelete.length} role(s) deleted permanently.`);
}
