/*
Nama Script: js/ui/portal-disciples-form-ui.js
File Terkoneksi / Dipakai: js/ui/portal-disciples-ui.js
Tujuan Script: Merender modal form tambah dan edit data jemaat (termasuk email, alamat, dan progres DJ) di My Portal.
*/

function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderDiscipleModalHtml(disciple = null) {
  const isEdit = Boolean(disciple?.id);
  const prog = disciple?.dj_progress || {};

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

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            ${["come", "grow", "serve", "lead"].map((lvl) => `
              <div>
                <label class="block font-semibold text-slate-600 uppercase text-[10px]">DJ ${lvl}</label>
                <input id="pd-dj-${lvl}" type="text" value="${esc(prog[lvl] || "Not Started")}" class="w-full mt-1 px-2 py-1 border border-slate-300 rounded-lg" />
              </div>
            `).join("")}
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
  return {
    full_name: getVal("pd-full-name"),
    nick_name: getVal("pd-nick-name"),
    email: getVal("pd-email").toLowerCase(),
    phone: getVal("pd-phone"),
    address: getVal("pd-address"),
    status: getVal("pd-status") || "Active",
    system_role: getVal("pd-sys-role") || "member",
    dj_traffic_light: getVal("pd-dj-light") || "red",
    dj_progress: {
      come: getVal("pd-dj-come") || "Not Started",
      grow: getVal("pd-dj-grow") || "Not Started",
      serve: getVal("pd-dj-serve") || "Not Started",
      lead: getVal("pd-dj-lead") || "Not Started"
    },
    pastoral_notes: getVal("pd-notes")
  };
}
