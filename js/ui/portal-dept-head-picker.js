/*
Nama Script: js/ui/portal-dept-head-picker.js
File Terkoneksi / Dipakai: js/ui/portal-dept-form-ui.js, js/ui/portal-dept-roles-ui.js
Tujuan Script: Merender dropdown list nama jemaat yang dapat di-browse dan daftar email department head terpilih sebelum disimpan.
*/

function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function extractInitialLeadEmails(dept) {
  const raw = dept?.lead_emails ?? dept?.lead_email ?? dept?.head_email ?? "";
  const list = Array.isArray(raw) ? raw : String(raw).split(/[,;\n]+/);
  return Array.from(
    new Set(list.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean))
  );
}

export function getDiscipleDisplayName(disciple = {}) {
  return String(
    disciple.full_name ||
      disciple.name ||
      disciple.display_name ||
      disciple.nick_name ||
      "Unnamed Member"
  ).trim();
}

export function renderDeptHeadPickerHtml(selectedEmails = [], disciples = []) {
  const chipsHtml = selectedEmails.length > 0
    ? selectedEmails.map((email) => `
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900 text-amber-300 font-mono text-[11px]">
          <span>${esc(email)}</span>
          <button
            type="button"
            data-remove-head-email="${esc(email)}"
            class="text-amber-200 hover:text-white font-bold leading-none"
            title="Remove email"
          >&times;</button>
        </span>
      `).join("")
    : `<span class="text-[11px] text-slate-400">No head email recorded yet.</span>`;

  // Tampilkan seluruh jemaat yang memiliki email agar user bisa langsung klik dan browse.
  const optionsHtml = disciples.map((d) => {
    const email = String(d.email || "").trim().toLowerCase();
    if (!email) return "";
    const labelName = getDiscipleDisplayName(d);
    const alreadyPicked = selectedEmails.includes(email);
    return `
      <option value="${esc(email)}" ${alreadyPicked ? "disabled" : ""}>
        ${esc(labelName)} (${esc(email)})${alreadyPicked ? " - Added" : ""}
      </option>
    `;
  }).join("");

  return `
    <div class="space-y-2">
      <label for="dept-head-dropdown-select" class="block text-[11px] font-semibold text-slate-600">
        Department Head (Click &amp; Browse Disciples)
      </label>
      <select
        id="dept-head-dropdown-select"
        class="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-800"
      >
        <option value="">-- Browse &amp; select a disciple --</option>
        ${optionsHtml}
      </select>
      <div id="dept-head-selected-chips" class="min-h-[30px] p-2 bg-white border border-slate-200 rounded-lg flex flex-wrap items-center gap-1.5">
        ${chipsHtml}
      </div>
      <p class="text-[10px] text-slate-400">
        Only disciples with a recorded login email appear in the dropdown. Click Save / Update to store.
      </p>
    </div>
  `;
}
