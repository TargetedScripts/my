/*
Nama Script: js/portal/portal-my-subtabs.js
File Terkoneksi / Dipakai: js/portal/portal-member-events.js, js/ui-portal.js, js/portal/portal-my-curriculum.js
Tujuan Script: Mengelola tombol sub-tab My Portal dan memancarkan event perpindahan sub-tab tanpa ReferenceError saat diklik.
*/

const SUBTAB_ITEMS = [
  { key: "profile", label: "My Profile & Duties", alwaysVisible: true },
  { key: "church-info", label: "Church Info", alwaysVisible: true },
  { key: "announcements", label: "Announcement Board", alwaysVisible: true },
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

function getPrimarySubtabBar() {
  const host = document.getElementById("myportal-subtabs-host");
  if (host) {
    const innerBar = host.querySelector("div.flex");
    if (innerBar) return innerBar;
  }

  const profileBtn = document.querySelector(".myportal-subtab[data-myportal-subtab='profile']");
  return profileBtn?.parentElement || null;
}

function ensureSubtabButtons(bar, { activeSubtab, isLeader, isMedia }) {
  if (!bar) return [];

  const buttons = [];
  SUBTAB_ITEMS.forEach(item => {
    let btn = bar.querySelector(`button[data-myportal-subtab="${item.key}"]`);
    if (!btn) {
      // Tambahkan tombol tambahan jika belum ada di bar utama tanpa menghapus tombol asli.
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "myportal-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
      btn.dataset.myportalSubtab = item.key;
      if (["dept-roles", "curriculum", "media-services"].includes(item.key)) {
        btn.id = `subtab-btn-${item.key}`;
      }
      btn.textContent = item.label;
      bar.appendChild(btn);
    }

    const visible = canShowSubtab(item, { isLeader, isMedia });
    btn.classList.toggle("hidden", !visible);

    const isActive = item.key === activeSubtab;
    btn.classList.toggle("bg-slate-900", isActive);
    btn.classList.toggle("text-white", isActive);
    btn.classList.toggle("bg-slate-100", !isActive);
    btn.classList.toggle("text-slate-700", !isActive);
    btn.classList.toggle("hover:bg-slate-200", !isActive);

    buttons.push(btn);
  });

  return buttons;
}

export function renderMyPortalSubtabs(optionsOrContainer = {}, maybeOptions = {}) {
  const isStringTarget = typeof optionsOrContainer === "string";
  const hostId = isStringTarget ? optionsOrContainer : (optionsOrContainer.containerId || "myportal-subtabs-host");
  const opts = isStringTarget ? maybeOptions : optionsOrContainer;

  const activeKey = opts.activeSubtab || opts.activeKey || "profile";
  const isLeader = Boolean(opts.isLeader ?? true);
  const isMedia = Boolean(opts.isMedia ?? true);

  const host = document.getElementById(hostId);
  if (host) {
    host.dataset.isLeader = String(isLeader);
    host.dataset.isMedia = String(isMedia);
  }

  const bar = getPrimarySubtabBar();
  if (!bar) {
    console.warn("[portal-my-subtabs] Primary subtab bar not found.");
    return "";
  }

  ensureSubtabButtons(bar, { activeSubtab: activeKey, isLeader, isMedia });
  return bar.outerHTML;
}

export const renderMyPortalSubtabBar = renderMyPortalSubtabs;

export function syncMyPortalSubtabs({ activeSubtab = "profile", isLeader = true, isMedia = true, hostId = "myportal-subtabs-host" } = {}) {
  const host = document.getElementById(hostId);
  if (host) {
    host.dataset.isLeader = String(Boolean(isLeader));
    host.dataset.isMedia = String(Boolean(isMedia));
  }

  const bar = getPrimarySubtabBar();
  if (!bar) return;

  ensureSubtabButtons(bar, {
    activeSubtab,
    isLeader: Boolean(isLeader),
    isMedia: Boolean(isMedia)
  });
}

export function bindMyPortalSubtabEvents(onSelectSubtab) {
  const bar = getPrimarySubtabBar();
  const listenerTarget = bar?.parentElement || document.getElementById("myportal-subtabs-host") || document.body;
  if (!listenerTarget || listenerTarget.dataset.subtabBound === "true") return;
  listenerTarget.dataset.subtabBound = "true";

  listenerTarget.addEventListener("click", event => {
    const btn = event.target.closest("button[data-myportal-subtab]");
    if (!btn) return;
    const subtabKey = btn.dataset.myportalSubtab;
    if (!subtabKey) return;

    const host = document.getElementById("myportal-subtabs-host");
    syncMyPortalSubtabs({
      activeSubtab: subtabKey,
      isLeader: host ? host.dataset.isLeader === "true" : true,
      isMedia: host ? host.dataset.isMedia === "true" : true
    });

    // Kirim subtabKey secara konsisten agar tidak terjadi ReferenceError pada variabel subtab.
    document.dispatchEvent(new CustomEvent("myportal:subtab-change", {
      detail: { subtab: subtabKey }
    }));

    if (typeof onSelectSubtab === "function") {
      try {
        onSelectSubtab(subtabKey);
      } catch (err) {
        console.error("[portal-my-subtabs] Failed to handle subtab click:", subtabKey, err);
      }
    }
  });
}
