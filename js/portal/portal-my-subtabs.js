/*
Nama Script: js/portal/portal-my-subtabs.js
File Terkoneksi / Dipakai: js/portal/portal-member-events.js, js/ui-portal.js, js/portal/portal-my-curriculum.js
Tujuan Script: Mengelola sub-tab My Portal, dropdown mobile, blok sticky tab + subtab, dan highlight tegas pada tombol sub-tab aktif.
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
    // Gabungkan tab utama dan subtab dalam satu blok sticky agar tetap terlihat saat scroll.
    stickyWrap.className = "sticky top-1.5 z-30 space-y-1.5 sm:space-y-2 bg-slate-50/95 backdrop-blur-sm py-1 rounded-2xl";
    mainTabCard.parentNode?.insertBefore(stickyWrap, mainTabCard);
  }

  if (mainTabCard.parentElement !== stickyWrap) stickyWrap.appendChild(mainTabCard);
  if (subtabCard.parentElement !== stickyWrap) stickyWrap.appendChild(subtabCard);

  const memberBody = document.getElementById("member-selfservice-body");
  const isMyPortalVisible = Boolean(memberBody && !memberBody.classList.contains("hidden"));
  subtabCard.classList.toggle("hidden", !isMyPortalVisible);
}

function applySubtabButtonHighlight(btn, isActive) {
  btn.classList.remove("bg-slate-900", "text-white", "bg-slate-100", "text-slate-700", "hover:bg-slate-200");
  if (isActive) {
    btn.classList.add("bg-slate-900", "text-white");
    // Gunakan style.setProperty dengan priority important agar tidak tertimpa kelas utilitas lain.
    btn.style.setProperty("background-color", "#0f172a", "important");
    btn.style.setProperty("color", "#ffffff", "important");
    btn.setAttribute("aria-pressed", "true");
    btn.dataset.active = "true";
  } else {
    btn.classList.add("bg-slate-100", "text-slate-700", "hover:bg-slate-200");
    btn.style.setProperty("background-color", "#f1f5f9", "important");
    btn.style.setProperty("color", "#334155", "important");
    btn.setAttribute("aria-pressed", "false");
    btn.dataset.active = "false";
  }
}

export function syncAllSubtabButtonsHighlight(activeSubtab) {
  const targetKey = activeSubtab || document.getElementById("myportal-subtabs-host")?.dataset.activeSubtab || "profile";
  document.querySelectorAll("button[data-myportal-subtab]").forEach(btn => {
    const key = btn.dataset.myportalSubtab;
    applySubtabButtonHighlight(btn, key === targetKey);
  });
  const selectEl = document.getElementById("myportal-subtab-mobile-select");
  if (selectEl && selectEl.value !== targetKey) {
    const hasOption = Array.from(selectEl.options).some(opt => opt.value === targetKey);
    if (hasOption) selectEl.value = targetKey;
  }
}

function ensureMobileSubtabDropdown(bar, { activeSubtab, isLeader, isMedia }) {
  const container = bar?.parentElement;
  if (!container) return;

  let selectEl = document.getElementById("myportal-subtab-mobile-select");
  if (!selectEl) {
    selectEl = document.createElement("select");
    selectEl.id = "myportal-subtab-mobile-select";
    selectEl.setAttribute("aria-label", "Select My Portal section");
    selectEl.className = "sm:hidden w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 shadow-xs";
    container.insertBefore(selectEl, bar);
  }

  bar.classList.add("hidden", "sm:flex");

  const visibleItems = SUBTAB_ITEMS.filter(item => canShowSubtab(item, { isLeader, isMedia }));
  selectEl.innerHTML = visibleItems
    .map(item => `<option value="${item.key}">${item.label}</option>`)
    .join("");
  selectEl.value = visibleItems.some(item => item.key === activeSubtab) ? activeSubtab : "profile";
}

function triggerSubtabSelection(subtabKey) {
  if (!subtabKey) return;
  const host = document.getElementById("myportal-subtabs-host");
  const isLeader = host ? host.dataset.isLeader === "true" : true;
  const isMedia = host ? host.dataset.isMedia === "true" : true;

  syncMyPortalSubtabs({ activeSubtab: subtabKey, isLeader, isMedia });
  document.dispatchEvent(new CustomEvent("myportal:subtab-change", { detail: { subtab: subtabKey, skipSync: true } }));

  if (typeof latestSubtabCallback === "function") {
    try {
      latestSubtabCallback(subtabKey);
      // Pastikan highlight tetap sesuai subtabKey setelah callback merender ulang panel.
      syncAllSubtabButtonsHighlight(subtabKey);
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
      btn.className = "myportal-subtab px-3.5 py-2 rounded-lg text-xs font-semibold transition";
      btn.dataset.myportalSubtab = item.key;
      if (["dept-roles", "curriculum", "media-services"].includes(item.key)) btn.id = `subtab-btn-${item.key}`;
      btn.textContent = item.label;
      bar.appendChild(btn);
    }

    const visible = canShowSubtab(item, { isLeader, isMedia });
    btn.classList.toggle("hidden", !visible);
    buttons.push(btn);
  });

  ensureMobileSubtabDropdown(bar, { activeSubtab, isLeader, isMedia });
  syncAllSubtabButtonsHighlight(activeSubtab);
  return buttons;
}

function resolveSubtabOptions(optionsOrContainer = {}, maybeOptions = {}) {
  const isStringTarget = typeof optionsOrContainer === "string";
  const hostId = isStringTarget ? optionsOrContainer : (optionsOrContainer.containerId || "myportal-subtabs-host");
  const opts = isStringTarget ? maybeOptions : optionsOrContainer;
  const host = document.getElementById(hostId);

  return {
    hostId,
    host,
    activeKey: opts.activeSubtab || opts.activeKey || opts.activeMySubtab || host?.dataset.activeSubtab || "profile",
    isLeader: Boolean(opts.isLeader ?? (host ? host.dataset.isLeader === "true" : true)),
    isMedia: Boolean(opts.isMedia ?? (host ? host.dataset.isMedia === "true" : true))
  };
}

export function renderMyPortalSubtabs(optionsOrContainer = {}, maybeOptions = {}) {
  const { host, activeKey, isLeader, isMedia } = resolveSubtabOptions(optionsOrContainer, maybeOptions);
  if (host) {
    host.dataset.activeSubtab = activeKey;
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

export function syncMyPortalSubtabs({ activeSubtab, activeMySubtab, isLeader, isMedia, hostId = "myportal-subtabs-host" } = {}) {
  const host = document.getElementById(hostId);
  const resolvedActive = activeSubtab || activeMySubtab || host?.dataset.activeSubtab || "profile";
  const resolvedLeader = typeof isLeader === "boolean" ? isLeader : (host ? host.dataset.isLeader === "true" : true);
  const resolvedMedia = typeof isMedia === "boolean" ? isMedia : (host ? host.dataset.isMedia === "true" : true);

  if (host) {
    host.dataset.activeSubtab = resolvedActive;
    host.dataset.isLeader = String(resolvedLeader);
    host.dataset.isMedia = String(resolvedMedia);
  }

  const bar = getPrimarySubtabBar();
  if (!bar) return;

  ensureSubtabButtons(bar, { activeSubtab: resolvedActive, isLeader: resolvedLeader, isMedia: resolvedMedia });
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

  document.addEventListener("myportal:subtab-change", event => {
    if (event?.detail?.skipSync) return;
    const subtabKey = event?.detail?.subtab;
    if (subtabKey) syncMyPortalSubtabs({ activeSubtab: subtabKey });
  });
}
