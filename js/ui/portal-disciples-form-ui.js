/*
Nama Script: js/ui/portal-disciples-form-ui.js
File Terkoneksi / Dipakai: js/ui/portal-disciples-ui.js, js/portal/portal-helpers.js
Tujuan Script: Merender modal form tambah/edit data jemaat dengan 1 dropdown tahap DJ berurutan, checklist Ministry Interests (linked to master roles), dan kompatibilitas dj_progress.
*/

const DJ_STAGES = [
  "Not Started",
  "Come - In Progress",
  "Come - Completed",
  "Grow - In Progress",
  "Grow - Completed",
  "Serve - In Progress",
  "Serve - Completed",
  "Lead - In Progress",
  "Lead - Completed"
];

function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function resolveInitialStage(disciple) {
  if (disciple?.dj_stage && DJ_STAGES.includes(disciple.dj_stage)) return disciple.dj_stage;
  const p = disciple?.dj_progress || {};
  if (p.lead === "Completed") return "Lead - Completed";
  if (p.lead === "In Progress") return "Lead - In Progress";
  if (p.serve === "Completed") return "Serve - Completed";
  if (p.serve === "In Progress") return "Serve - In Progress";
  if (p.grow === "Completed") return "Grow - Completed";
  if (p.grow === "In Progress") return "Grow - In Progress";
  if (p.come === "Completed") return "Come - Completed";
  if (p.come === "In Progress") return "Come - In Progress";
  return "Not Started";
}

function deriveCumulativeProgress(stage) {
  const idx = Math.max(0, DJ_STAGES.indexOf(stage));
  const lvlStatus = (inProgIdx, compIdx) =>
    idx >= compIdx ? "Completed" : idx >= inProgIdx ? "In Progress" : "Not Started";

  return {
    come: lvlStatus(1, 2),
    grow: lvlStatus(3, 4),
    serve: lvlStatus(5, 6),
    lead: lvlStatus(7, 8)
  };
}

function getSelectedInterests(disciple) {
  const raw = Array.isArray(disciple?.ministry_interests) ? disciple.ministry_interests : disciple?.ministryInterests;
  return new Set((Array.isArray(raw) ? raw : []).map((x) => String(x || "").trim().toLowerCase()).filter(Boolean));
}

function renderInterestsGroupHtml(roles = [], selectedSet = new Set()) {
  if (!roles.length) {
    return `<p class="text-slate-400 italic py-2">No master roles loaded.</p>`;
  }
  const byDept = new Map();
  roles.forEach((r) => {
    const dept = r._deptName || r.dept_name || "General Ministry";
    if (!byDept.has(dept)) byDept.set(dept, []);
    byDept.get(dept).push(r);
  });

  return Array.from(byDept.entries()).map(([dept, items]) => `
    <div class="space-y-1.5">
      <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${esc(dept)}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        ${items.map((r) => {
          const label = String(r._label || r.role_name || r.name || "").trim();
          const checked = selectedSet.has(label.toLowerCase());
          const slotsTag = Number(r.slots_count) > 1 ? ` <span class="text-slate-400">(${Number(r.slots_count)} slots)</span>` : "";
          const sharedTag = r._isUniversal ? `<span class="ml-auto px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[9px] font-bold uppercase">ALL</span>` : "";
          return `<label class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${checked ? "border-amber-400 bg-amber-50/70" : "border-slate-200 bg-white"} cursor-pointer">
            <input type="checkbox" name="pd-interest" value="${esc(label)}" ${checked ? "checked" : ""} class="rounded border-slate-300" />
            <span class="text-slate-800 font-medium">${esc(label)}${slotsTag}</span>${sharedTag}
          </label>`;
        }).join("")}
      </div>
    </div>
  `).join("");
}

export function renderDiscipleModalHtml(disciple = null, selectableRoles = []) {
  const isEdit = Boolean(disciple?.id);
  const currentStage = resolveInitialStage(disciple);
  const selectedSet = getSelectedInterests(disciple);
  const notesVal = String(disciple?.pastoral_notes ?? disciple?.how_can_we_help ?? "").trim();

  return `
    <div id="portal-disciple-modal" class="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
      <div class="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-4 text-xs">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <h4 class="font-bold text-base text-slate-900">${isEdit ? "Edit Disciple" : "Add Disciple"}</h4>
          <button type="button" id="btn-close-disciple-modal" class="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold">✕</button>
        </div>

        <form id="form-portal-disciple" class="space-y-3">
          <input type="hidden" id="pd-id" value="${esc(disciple?.id || "")}" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700">Full Name *</label>
              <input id="pd-full-name" type="text" required value="${esc(disciple?.full_name || "")}" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700">Nick Name</label>
              <input id="pd-nick-name" type="text" value="${esc(disciple?.nick_name || "")}" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700">Email (for Login)</label>
              <input id="pd-email" type="email" value="${esc(disciple?.email || "")}" placeholder="name@example.com" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label class="block font-semibold text-slate-700">WhatsApp / Phone</label>
              <input id="pd-phone" type="text" value="${esc(disciple?.phone || "")}" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg" />
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-700">Home Address</label>
            <input id="pd-address" type="text" value="${esc(disciple?.address || "")}" placeholder="Street, suburb, city" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block font-semibold text-slate-700">Status</label>
              <select id="pd-status" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white">
                ${["Active", "Inactive"].map((st) => `<option value="${st}" ${(disciple?.status || "Active") === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700">Access Role</label>
              <select id="pd-sys-role" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white">
                ${["member", "coordinator", "super_admin"].map((rl) => `<option value="${rl}" ${(disciple?.system_role || "member") === rl ? "selected" : ""}>${rl}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-semibold text-slate-700">DJ Radar</label>
              <select id="pd-dj-light" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white">
                ${["red", "amber", "green"].map((lg) => `<option value="${lg}" ${(disciple?.dj_traffic_light || "red") === lg ? "selected" : ""}>${lg.toUpperCase()}</option>`).join("")}
              </select>
            </div>
          </div>

          <div>
            <label class="block font-semibold text-slate-700">DJ Stage</label>
            <select id="pd-dj-stage" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white">
              ${DJ_STAGES.map((st) => `<option value="${esc(st)}" ${currentStage === st ? "selected" : ""}>${esc(st)}</option>`).join("")}
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-700 mb-1">Ministry Interests (Linked to Master Roles)</label>
            <div class="max-h-48 overflow-y-auto p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5">${renderInterestsGroupHtml(selectableRoles, selectedSet)}</div>
          </div>

          <div>
            <label class="block font-semibold text-slate-700">Pastoral Notes</label>
            <textarea id="pd-notes" rows="2" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg">${esc(notesVal)}</textarea>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" id="btn-cancel-disciple-modal" class="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold">Cancel</button>
            <button type="submit" class="px-4 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-bold">Save Disciple</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function readDiscipleFormPayload() {
  const getVal = (id) => (document.getElementById(id)?.value || "").trim();
  const djStage = DJ_STAGES.includes(getVal("pd-dj-stage")) ? getVal("pd-dj-stage") : "Not Started";
  const ministryInterests = Array.from(document.querySelectorAll('#form-portal-disciple input[name="pd-interest"]:checked'))
    .map((el) => String(el.value || "").trim()).filter(Boolean);

  return {
    full_name: getVal("pd-full-name"),
    nick_name: getVal("pd-nick-name"),
    email: getVal("pd-email").toLowerCase(),
    phone: getVal("pd-phone"),
    address: getVal("pd-address"),
    status: getVal("pd-status") || "Active",
    system_role: getVal("pd-sys-role") || "member",
    dj_traffic_light: getVal("pd-dj-light") || "red",
    dj_stage: djStage,
    dj_progress: deriveCumulativeProgress(djStage),
    ministry_interests: ministryInterests,
    pastoral_notes: getVal("pd-notes")
  };
}
