/*
Nama Script: js/portal/portal-my-subtabs.js
File Terkoneksi / Dipakai: js/portal/portal-member-events.js, js/ui-portal.js, js/portal/portal-my-curriculum.js
Tujuan Script: Merender satu bar sub-tab My Portal tanpa duplikasi serta mengekspor renderMyPortalSubtabs dan helper sinkronisasi/event.
*/

const SUBTAB_ITEMS = [
  { key: "profile", label: "My Profile & Duties", alwaysVisible: true },
  { key: "dept-roles", label: "Departments & Service Roles", requiresLeader: true },
  { key: "curriculum", label: "Curriculum", requiresLeader: true },
  { key: "media-services", label: "Media & Services", requiresMedia: true }
];

function canShowSubtab(item, { isLeader, isMedia }) {
  if (item.alwaysVisible) return true;
  if (item.requiresLeader && isLeader) return true;
  if (item.requiresMedia && isMedia) return true;
  return false;
}

export function renderMyPortalSubtabs(optionsOrContainer = {}, maybeOptions = {}) {
  const isStringTarget = typeof optionsOrContainer === "string";
  const hostId = isStringTarget ? optionsOrContainer : (optionsOrContainer.containerId || "myportal-subtabs-host");
  const opts = isStringTarget ? maybeOptions : optionsOrContainer;

  const activeKey = opts.activeSubtab || opts.activeKey || "profile";
  const isLeader = Boolean(opts.isLeader);
  const isMedia = Boolean(opts.isMedia);

  const buttonsHtml = SUBTAB_ITEMS.map(item => {
    const visible = canShowSubtab(item, { isLeader, isMedia });
    const isActive = item.key === activeKey;
    const classes = isActive
      ? "myportal-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold"
      : "myportal-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
    const hiddenAttr = visible ? "" : " hidden";
    const idAttr = item.key === "profile" ? "" : ` id="subtab-btn-${item.key}"`;

    return `<button type="button"${idAttr} class="${classes}" data-myportal-subtab="${item.key}"${hiddenAttr}>${item.label}</button>`;
  }).join("\n        ");

  const html = `
    <div class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-2">
        ${buttonsHtml}
    </div>
  `.trim();

  const host = document.getElementById(hostId);
  if (host) {
    host.dataset.isLeader = String(isLeader);
    host.dataset.isMedia = String(isMedia);
    host.innerHTML = html;
  } else if (isStringTarget) {
    console.warn("[portal-my-subtabs] Host element not found:", hostId);
  }

  return html;
}

// Pertahankan alias agar pemanggil lama yang memakai renderMyPortalSubtabBar tetap kompatibel.
export const renderMyPortalSubtabBar = renderMyPortalSubtabs;

export function syncMyPortalSubtabs({ activeSubtab = "profile", isLeader = false, isMedia = false, hostId = "myportal-subtabs-host" } = {}) {
  const host = document.getElementById(hostId);
  if (!host) return;

  // Bersihkan bar sub-tab lama non-standar (data-my-subtab) agar tidak muncul tombol ganda.
  host.querySelectorAll("[data-my-subtab]").forEach(el => el.remove());

  const existingButtons = host.querySelectorAll("button[data-myportal-subtab]");
  if (!existingButtons.length) {
    renderMyPortalSubtabs(hostId, { activeSubtab, isLeader, isMedia });
    return;
  }

  host.dataset.isLeader = String(Boolean(isLeader));
  host.dataset.isMedia = String(Boolean(isMedia));

  SUBTAB_ITEMS.forEach(item => {
    const btn = host.querySelector(`button[data-myportal-subtab="${item.key}"]`);
    if (!btn) return;
    const visible = canShowSubtab(item, { isLeader: Boolean(isLeader), isMedia: Boolean(isMedia) });
    btn.classList.toggle("hidden", !visible);

    const isActive = item.key === activeSubtab;
    btn.classList.toggle("bg-slate-900", isActive);
    btn.classList.toggle("text-white", isActive);
    btn.classList.toggle("bg-slate-100", !isActive);
    btn.classList.toggle("text-slate-700", !isActive);
    btn.classList.toggle("hover:bg-slate-200", !isActive);
  });
}

export function bindMyPortalSubtabEvents(onSelectSubtab) {
  const host = document.getElementById("myportal-subtabs-host");
  if (!host || host.dataset.subtabBound === "true") return;
  host.dataset.subtabBound = "true";

  host.addEventListener("click", event => {
    const btn = event.target.closest("button[data-myportal-subtab]");
    if (!btn) return;
    const subtabKey = btn.dataset.myportal-subtab;
    if (!subtabKey) return;

    syncMyPortalSubtabs({
      activeSubtab: subtabKey,
      isLeader: host.dataset.isLeader === "true",
      isMedia: host.dataset.isMedia === "true",
      hostId: host.id
    });

    if (typeof onSelectSubtab === "function") {
      try {
        onSelectSubtab(subtabKey);
      } catch (err) {
        console.error("[portal-my-subtabs] Subtab callback error:", err);
      }
    }
  });
}
