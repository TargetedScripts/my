/**
 * Nama Script: js/ui/portal-access-rights-ui.js
 * File Terkoneksi / Dipakai: js/ui/portal-disciples-ui.js, js/services/portal-disciples-service.js, js/portal/portal-helpers.js
 * Tujuan Script: Menampilkan pop-up window khusus untuk mengatur kotak centang hak akses portal jemaat (terpisah dari ministry_interests).
 */

import { esc, isSystemAdminUser } from "../portal/portal-helpers.js";
import { updatePortalDisciplePermissions } from "../services/portal-disciples-service.js";

const ACCESS_ITEMS = [
  { key: "curriculum", label: "Can Manage Curriculum", desc: "Access & manage Curriculum Hub sub-tab" },
  { key: "dept_roles", label: "Can Manage Dept & Roles", desc: "Access & manage Departments & Roles sub-tab" },
  { key: "disciples", label: "Can Manage Disciples", desc: "Access Disciples directory & edit member records" },
  { key: "media", label: "Can Manage Media", desc: "Access & manage Media / Sunday Service archives" },
  { key: "announcements", label: "Can Manage Announcements", desc: "Create & delete announcements (all members can view)" },
  { key: "church_info", label: "Can Edit Church Info", desc: "Edit church profile & schedule (all members can view)" },
  { key: "dj_facilitator", label: "Can Facilitate DJ Classes", desc: "Open DJ class offerings & manage enrollments" }
];

const state = { actorProfile: null, targetDisciple: null, saving: false, onSaved: null, bound: false };

function renderModalHtml() {
  if (!state.targetDisciple || !isSystemAdminUser(state.actorProfile)) return "";
  const d = state.targetDisciple;
  const perms = d.portal_permissions && typeof d.portal_permissions === "object" ? d.portal_permissions : {};
  const isTargetSuperAdmin = String(d.system_role || "").toLowerCase() === "super_admin";

  const rowsHtml = ACCESS_ITEMS.map((item) => {
    const checked = isTargetSuperAdmin || perms[item.key] === true;
    return `<label class="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50/70 cursor-pointer">
      <input type="checkbox" name="portal-perm-cb" value="${esc(item.key)}" ${checked ? "checked" : ""} ${isTargetSuperAdmin || state.saving ? "disabled" : ""} class="mt-0.5 rounded border-slate-300 text-slate-900" />
      <span class="min-w-0">
        <span class="block text-xs font-bold text-slate-900">${esc(item.label)}</span>
        <span class="block text-[11px] text-slate-500">${esc(item.desc)}</span>
      </span>
    </label>`;
  }).join("");

  return `<div id="portal-access-rights-modal" class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4">
    <div class="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-xl overflow-hidden text-xs">
      <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div>
          <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900 text-amber-400">Super Admin Only</span>
          <h4 class="font-bold text-sm text-slate-900 mt-1">Access Rights — ${esc(d.full_name || d.nick_name || "Member")}</h4>
          <p class="text-[11px] text-slate-500">${esc(d.email || "No email")} • Separated from Ministry Interests</p>
        </div>
        <button type="button" id="btn-close-access-modal" class="px-2.5 py-1 rounded-lg text-slate-500 hover:bg-slate-200 font-bold">✕</button>
      </div>
      <form id="form-portal-access-rights" class="p-5 space-y-3 max-h-[75vh] overflow-y-auto">
        ${isTargetSuperAdmin ? `<p class="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold">This member has system_role: super_admin and full access by default.</p>` : ""}
        <div class="space-y-2">${rowsHtml}</div>
        <div class="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
          <button type="button" id="btn-cancel-access-modal" class="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold">Cancel</button>
          <button type="submit" ${isTargetSuperAdmin || state.saving ? "disabled" : ""} class="px-4 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-bold disabled:opacity-50">${state.saving ? "Saving..." : "Save Access Rights"}</button>
        </div>
      </form>
    </div>
  </div>`;
}

function syncModalDom() {
  let host = document.getElementById("my-portal-access-modal-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "my-portal-access-modal-host";
    document.body.appendChild(host);
  }
  host.innerHTML = renderModalHtml();
}

function closeModal() {
  state.targetDisciple = null;
  state.saving = false;
  syncModalDom();
}

function bindEvents() {
  if (state.bound) return;
  state.bound = true;

  document.addEventListener("click", (e) => {
    if (["btn-close-access-modal", "btn-cancel-access-modal", "portal-access-rights-modal"].includes(e.target.id)) {
      closeModal();
    }
  });

  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "form-portal-access-rights") return;
    e.preventDefault();
    if (!state.targetDisciple || !isSystemAdminUser(state.actorProfile) || state.saving) return;

    const checkedKeys = new Set(Array.from(e.target.querySelectorAll('input[name="portal-perm-cb"]:checked')).map(cb => cb.value));
    const nextPerms = {};
    ACCESS_ITEMS.forEach((item) => { nextPerms[item.key] = checkedKeys.has(item.key); });

    state.saving = true;
    syncModalDom();
    try {
      const targetId = state.targetDisciple.id;
      await updatePortalDisciplePermissions(targetId, nextPerms);
      const cb = state.onSaved;
      closeModal();
      if (typeof cb === "function") await cb(targetId, nextPerms);
    } catch (err) {
      console.error("[portal-access-rights-ui] Failed to save permissions:", err);
      state.saving = false;
      syncModalDom();
    }
  });
}

export function openAccessRightsModal(actorProfile, targetDisciple, onSaved) {
  bindEvents();
  if (!isSystemAdminUser(actorProfile) || !targetDisciple) return;
  state.actorProfile = actorProfile;
  state.targetDisciple = targetDisciple;
  state.saving = false;
  state.onSaved = onSaved || null;
  syncModalDom();
}
