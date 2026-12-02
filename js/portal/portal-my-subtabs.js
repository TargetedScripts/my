/*
Nama Script: js/portal/portal-my-subtabs.js
File Terkoneksi / Dipakai: js/portal/portal-member-events.js, js/ui-portal.js, js/portal/portal-my-curriculum.js
Tujuan Script: Mengelola sub-tab My Portal dengan tombol di layar lebar, dropdown simpel di layar HP, dan blok sticky gabungan tab + subtab.
*/

const SUBTAB_ITEMS = [
  { key: "profile", label: "My Profile & Duties", alwaysVisible: true },
  { key: "dept-roles", label: "Departments & Service Roles", requiresLeader: true },
  { key: "curriculum", label: "Curriculum", requiresLeader: true },
  { key: "media-services", label: "Media & Services", requiresMedia: true },
  { key: "church-info", label: "Church Info", alwaysVisible: true },
  { key: "announcements", label: "Announcement Board", alwaysVisible: true }
];

let latestSubtabCallback = null;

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

function ensureStickyCombinedBar(subtabBar) {
  const subtabCard = subtabBar?.closest(".bg-white, .rounded-2xl, .rounded-xl") || subtabBar?.parentElement;
  const myPortalBtn = document.getElementById("tab-btn-my-portal") || document.querySelector("[data-portal-tab='my-portal']");
  const mainTabCard = myPortalBtn?.closest(".bg-white, .rounded-2xl, .rounded-xl") || myPortalBtn?.parentElement;
  if (!subtabCard || !mainTabCard) return;

  let stickyWrap = document.getElementById("myportal-sticky-nav");
  if (!stickyWrap) {
    stickyWrap = document.createElement("div");
    stickyWrap.id = "myportal-sticky-nav";
    // Satukan tab utama dan subtab agar tetap menempel saat scroll di My Portal.
    stickyWrap.className = "sticky top-1.5 z-30 space-y-1.5 sm:space-y-2 bg-slate-50/95 backdrop-blur-sm py-1 rounded-2xl";
    mainTabCard.parentNode?.insertBefore(stickyWrap, mainTabCard);
  }

  if (mainTabCard.parentElement !== stickyWrap) stickyWrap.appendChild(mainTabCard);
  if (subtabCard.parentElement !== stickyWrap) stickyWrap.appendChild(subtabCard);

  const memberBody = document.getElementById("member-selfservice-body");
  const isMyPortalVisible = Boolean(memberBody && !memberBody.classList.contains("hidden"));
  subtabCard.classList.toggle("hidden", !isMyPortalVisible);
}

function ensureMobileSubtabDropdown(bar, { activeSubtab, isLeader, isMedia }) {
  const container = bar?.parentElement;
  if (!container) return;

  let selectEl = document.getElementById("myportal-subtab-mobile-select");
  if (!selectEl) {
    selectEl = document.createElement("select");
    selectEl.id = "myportal-subtab-mobile-select";
    selectEl.setAttribute("aria-label", "Select My Portal section");
    // Tampilkan dropdown hanya di layar HP (< sm) agar lebih ringkas saat sub-tab bertambah.
    selectEl.className = "sm:hidden w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 shadow-xs";
    container.insertBefore(selectEl, bar);
  }

  bar.classList.add("hidden", "sm:flex");

  const visibleItems = SUBTAB_ITEMS.filter(item => canShowSubtab(item, { isLeader, isMedia }));
  selectEl.innerHTML = visibleItems
    .map(item => `<option value="${item.key}" ${item.key === activeSubtab ? "selected" : ""}>${item.label}</option>`)
    .join("");
  selectEl.value = activeSubtab;
}

function triggerSubtabSelection(subtabKey) {
  if (!subtabKey) return;
  const host = document.getElementById("myportal-subtabs-host");
  syncMyPortalSubtabs({
    activeSubtab: subtabKey,
    isLeader: host ? host.dataset.isLeader === "true" : true,
    isMedia: host ? host.dataset.isMedia === "true" : true
  });

  document.dispatchEvent(new CustomEvent("myportal:subtab-change", { detail: { subtab: subtabKey } }));

  if (typeof latestSubtabCallback === "function") {
    try {
      latestSubtabCallback(subtabKey);
    } catch (err) {
      console.error("[portal-my-subtabs] Failed to handle subtab selection:", subtabKey, err);
    }
  }
}

function ensureSubtabButtons(bar, { activeSubtab, isLeader, isMedia }) {
  if (!bar) return [];
  const buttons = [];

  SUBTAB_ITEMS.forEach(item => {
    let btn = bar.querySelector(`button[data-myportal-subtab="${item.key}"]`);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "myportal-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
      btn.dataset.myportalSubtab = item.key;
      if (["dept-roles", "curriculum", "media-services"].includes(item.key)) btn.id = `subtab-btn-${item.key}`;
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

  ensureMobileSubtabDropdown(bar, { activeSubtab, isLeader, isMedia });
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
  ensureStickyCombinedBar(bar);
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

  ensureSubtabButtons(bar, { activeSubtab, isLeader: Boolean(isLeader), isMedia: Boolean(isMedia) });
  ensureStickyCombinedBar(bar);
}

export function bindMyPortalSubtabEvents(onSelectSubtab) {
  if (typeof onSelectSubtab === "function") latestSubtabCallback = onSelectSubtab;
  if (document.body?.dataset.subtabBound === "true") return;
  if (document.body) document.body.dataset.subtabBound = "true";

  document.addEventListener("click", event => {
    const btn = event.target.closest("button[data-myportal-subtab]");
    if (!btn) return;
    triggerSubtabSelection(btn.dataset.myportalSubtab);
  });

  document.addEventListener("change", event => {
    const selectEl = event.target.closest("#myportal-subtab-mobile-select");
    if (!selectEl) return;
    triggerSubtabSelection(selectEl.value);
  });
}
