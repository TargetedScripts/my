/**
 * Nama Script: js/ui/family-relations-modal.js
 * File Terkoneksi / Dipakai: js/db-families.js, js/ui/family-relations-events.js, index.html (#modals-mount)
 * Tujuan Script: Merender kartu relasi keluarga pada profil member serta pop-up modal
 *                untuk mengelola kelompok keluarga (families) dan status referensi (family_statuses).
 */

const MODAL_ID = "modal-family-relations";

/**
 * Melakukan sanitasi string sebelum disuntikkan ke DOM.
 * @param {string} str
 * @returns {string}
 */
export function escHtml(str = "") {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Merender kartu daftar keluarga milik member pada profil/panel member.
 * @param {{ families: Array<Object>, statuses: Array<Object>, disciplesMap: Map<string, Object>, canManage?: boolean }} params
 * @returns {string}
 */
export function renderMemberFamiliesCard({
  families = [],
  statuses = [],
  disciplesMap = new Map(),
  canManage = false
}) {
  const statusLabelMap = new Map(statuses.map((s) => [s.id, s.label || s.id]));

  const listHtml = families.length
    ? families
        .map((fam) => {
          const membersHtml = (Array.isArray(fam.members) ? fam.members : [])
            .map((m) => {
              const person = disciplesMap.get(m.disciple_id);
              const name = escHtml(person?.full_name || m.disciple_id);
              const roleLabel = escHtml(statusLabelMap.get(m.status_id) || m.status_id);
              return `<li class="flex items-center justify-between py-1 text-sm border-b border-slate-100 last:border-0">
                <span class="font-medium text-slate-800">${name}</span>
                <span class="px-2 py-0.5 text-xs rounded-full bg-indigo-50 text-indigo-700 font-medium">${roleLabel}</span>
              </li>`;
            })
            .join("");

          const editBtn = canManage
            ? `<button type="button" data-action="open-family-modal" data-family-id="${escHtml(fam.id)}"
                class="text-xs font-medium text-indigo-600 hover:text-indigo-800">Edit</button>`
            : "";

          return `<div class="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="text-sm font-semibold text-slate-900">${escHtml(fam.family_name)}</h4>
              ${editBtn}
            </div>
            <ul class="divide-y divide-slate-100">${membersHtml}</ul>
          </div>`;
        })
        .join("")
    : `<p class="text-sm text-slate-500">No family relations linked yet.</p>`;

  const addBtn = canManage
    ? `<button type="button" data-action="open-family-modal" data-family-id=""
        class="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
        + Link Family
      </button>`
    : "";

  return `<section class="p-4 rounded-xl border border-slate-200 bg-white shadow-sm space-y-3">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-base font-semibold text-slate-900">Family &amp; Household</h3>
        <p class="text-xs text-slate-500">Linked spouse, parents, and children records</p>
      </div>
      ${addBtn}
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${listHtml}</div>
  </section>`;
}

/**
 * Memastikan container modal tersedia di dalam #modals-mount atau document.body.
 * @returns {HTMLElement}
 */
export function ensureFamilyModalContainer() {
  let modalEl = document.getElementById(MODAL_ID);
  if (modalEl) return modalEl;

  modalEl = document.createElement("div");
  modalEl.id = MODAL_ID;
  modalEl.className = "fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/50 p-4";
  const mount = document.getElementById("modals-mount") || document.body;
  mount.appendChild(modalEl);
  return modalEl;
}

/**
 * Merender satu baris pilihan anggota keluarga & statusnya di dalam form modal.
 * @param {{ member?: {disciple_id: string, status_id: string}, disciples: Array<Object>, statuses: Array<Object> }} params
 * @returns {string}
 */
export function renderFamilyMemberRow({ member = {}, disciples = [], statuses = [] }) {
  const discipleOptions = disciples
    .map((d) => {
      const selected = d.id === member.disciple_id ? "selected" : "";
      return `<option value="${escHtml(d.id)}" ${selected}>${escHtml(d.full_name || d.email || d.id)}</option>`;
    })
    .join("");

  const statusOptions = statuses
    .map((s) => {
      const selected = s.id === member.status_id ? "selected" : "";
      return `<option value="${escHtml(s.id)}" ${selected}>${escHtml(s.label || s.id)}</option>`;
    })
    .join("");

  return `<div class="family-member-row grid grid-cols-12 gap-2 items-center">
    <select name="disciple_id" class="col-span-6 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm">
      <option value="">Select Member...</option>
      ${discipleOptions}
    </select>
    <select name="status_id" class="col-span-5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm">
      <option value="">Select Relation...</option>
      ${statusOptions}
    </select>
    <button type="button" data-action="remove-family-row" aria-label="Remove row"
      class="col-span-1 text-center text-rose-600 hover:text-rose-800 font-bold text-sm">✕</button>
  </div>`;
}

/**
 * Merender isi lengkap pop-up modal pengelola keluarga & status referensi.
 * @param {{ family?: Object|null, disciples: Array<Object>, statuses: Array<Object>, isAdmin?: boolean }} params
 * @returns {string}
 */
export function buildFamilyModalHtml({
  family = null,
  disciples = [],
  statuses = [],
  isAdmin = false
}) {
  const initialMembers =
    Array.isArray(family?.members) && family.members.length
      ? family.members
      : [{ disciple_id: "", status_id: "" }];

  const rowsHtml = initialMembers
    .map((m) => renderFamilyMemberRow({ member: m, disciples, statuses }))
    .join("");

  const addStatusSection = isAdmin
    ? `<div class="pt-3 border-t border-slate-200 space-y-2">
        <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600">
          Add Reference Status (Admin)
        </label>
        <div class="flex gap-2">
          <input type="text" id="new-family-status-label" maxlength="60"
            placeholder="e.g. Grandfather, Guardian, Sibling"
            class="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          <button type="button" data-action="create-family-status"
            class="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-medium hover:bg-slate-900">
            + Add Status
          </button>
        </div>
      </div>`
    : "";

  return `<div class="w-full max-w-xl rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
    <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
      <h3 class="text-base font-semibold text-slate-900">
        ${family?.id ? "Edit Family Group" : "Create Family Group"}
      </h3>
      <button type="button" data-action="close-family-modal" class="text-slate-400 hover:text-slate-700 text-lg">✕</button>
    </div>
    <form id="form-family-relations" class="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
      <input type="hidden" name="family_id" value="${escHtml(family?.id || "")}" />
      <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Family Name</label>
        <input type="text" name="family_name" required maxlength="120"
          value="${escHtml(family?.family_name || "")}" placeholder="e.g. Sutedja Family"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <label class="text-xs font-semibold text-slate-700">Family Members &amp; Relations</label>
          <button type="button" data-action="add-family-row"
            class="text-xs font-medium text-indigo-600 hover:text-indigo-800">+ Add Member Row</button>
        </div>
        <div id="family-member-rows" class="space-y-2">${rowsHtml}</div>
      </div>
      <p id="family-modal-status" class="text-xs text-slate-600 min-h-[1rem]"></p>
      <div class="flex items-center justify-between pt-2">
        ${
          family?.id
            ? `<button type="button" data-action="deactivate-family"
                class="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-medium hover:bg-rose-50">
                Archive Family
              </button>`
            : `<span></span>`
        }
        <div class="flex gap-2">
          <button type="button" data-action="close-family-modal"
            class="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700">Cancel</button>
          <button type="submit" id="btn-save-family"
            class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700">
            Save Family
          </button>
        </div>
      </div>
      ${addStatusSection}
    </form>
  </div>`;
}
