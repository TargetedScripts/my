/*
Nama Script: js/ui/portal-disciples-form-ui.js
File Terkoneksi / Dipakai: js/ui/portal-disciples-ui.js
Tujuan Script: Merender modal form tambah/edit data jemaat dengan 1 dropdown tahap DJ berurutan dan kompatibilitas dj_progress.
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

// Turunkan tahap tunggal menjadi 9 indeks urutan (0..8) agar kompatibel dengan data lama.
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

// Petakan secara kumulatif: tahap lebih tinggi otomatis memenuhi tahap sebelumnya.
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

export function renderDiscipleModalHtml(disciple = null) {
  const isEdit = Boolean(disciple?.id);
  const currentStage = resolveInitialStage(disciple);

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
            <label class="block font-semibold text-slate-700">Pastoral Notes</label>
            <textarea id="pd-notes" rows="2" class="w-full mt-1 px-2.5 py-1.5 border border-slate-300 rounded-lg">${esc(disciple?.pastoral_notes || "")}</textarea>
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
    pastoral_notes: getVal("pd-notes")
  };
}
