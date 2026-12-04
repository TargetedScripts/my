/*
Nama Script: js/ui/portal-dept-head-picker.js
File Terkoneksi / Dipakai: js/ui/portal-dept-roles-ui.js
Tujuan Script: Menyediakan UI dropdown pencarian nama jemaat dan pencatatan email department head saat tekan Enter sebelum disimpan.
*/

function esc(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function extractInitialLeadEmails(dept) {
  const raw = dept?.lead_emails ?? dept?.lead_email ?? dept?.head_email ?? "";
  const list = Array.isArray(raw) ? raw : String(raw).split(/[,;\n]+/);
  return Array.from(new Set(list.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean)));
}

export function filterDiscipleCandidates(disciples = [], query = "") {
  const q = String(query || "").trim().toLowerCase();
  const matches = disciples.filter((d) => {
    const email = String(d.email || "").trim().toLowerCase();
    if (!email) return false;
    if (!q) return true;
    const name = String(d.full_name || d.nick_name || "").toLowerCase();
    return name.includes(q) || email.includes(q);
  });
  return matches.slice(0, 8);
}

export function resolveEmailFromQuery(disciples = [], query = "") {
  const trimmed = String(query || "").trim();
  if (!trimmed) return "";
  const candidates = filterDiscipleCandidates(disciples, trimmed);
  if (candidates.length > 0) {
    return String(candidates[0].email || "").trim().toLowerCase();
  }
  // Izinkan email valid yang diketik langsung bila tidak ada di daftar disciples.
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return "";
}

export function renderDeptHeadPickerHtml(selectedEmails = [], candidates = [], query = "", isDropdownOpen = false) {
  const chipsHtml = selectedEmails.map((email) => `
    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900 text-amber-300 font-mono text-[11px]">
      <span>${esc(email)}</span>
      <button type="button" data-remove-head-email="${esc(email)}" class="text-amber-200 hover:text-white font-bold leading-none" title="Remove email">&times;</button>
    </span>
  `).join("");

  const optionsHtml = candidates.length > 0
    ? candidates.map((d) => {
        const displayName = d.full_name || d.nick_name || "Member";
        const email = String(d.email || "").trim().toLowerCase();
        return `
          <button type="button" data-pick-head-email="${esc(email)}" class="w-full text-left px-3 py-2 hover:bg-amber-50 flex items-center justify-between gap-2 border-b border-slate-100 last:border-b-0">
            <span class="font-semibold text-slate-900 truncate">${esc(displayName)}</span>
            <span class="font-mono text-[11px] text-slate-500 truncate">${esc(email)}</span>
          </button>
        `;
      }).join("")
    : `<div class="px-3 py-2 text-slate-400">No matching disciple found. Press Enter if typing a valid email.</div>`;

  return `
    <div class="space-y-1.5 relative">
      <label class="block text-[11px] font-semibold text-slate-600">Department Head (Search Disciple Name & Press Enter)</label>
      <div class="min-h-[34px] p-1.5 bg-white border border-slate-300 rounded-lg flex flex-wrap items-center gap-1.5">
        ${chipsHtml}
        <input id="dept-head-search-input" type="text" autocomplete="off" value="${esc(query)}" placeholder="Search disciple name, click dropdown, press Enter..." class="flex-1 min-w-[180px] px-1.5 py-0.5 bg-transparent focus:outline-none text-xs" />
      </div>
      <div id="dept-head-dropdown" class="${isDropdownOpen ? "" : "hidden "}mt-1 bg-white border border-slate-300 rounded-lg shadow-md max-h-48 overflow-y-auto z-20">
        ${optionsHtml}
      </div>
    </div>
  `;
}
