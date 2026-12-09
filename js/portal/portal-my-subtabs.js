/**
 * Nama Script: js/portal/portal-my-subtabs.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-events.js, js/ui-portal.js, js/portal/portal-my-curriculum.js, js/portal/portal-helpers.js
 * Tujuan Script: Mengelola urutan 9 sub-tab My Portal dalam satu baris, dropdown mobile, blok sticky, visibilitas hak akses, dan highlight tombol sub-tab aktif.
 */

import {
  canManageCurriculum,
  canManageDeptRoles,
  canManagePortalDisciples,
  canManageMediaServices
} from "./portal-helpers.js";

const SUBTAB_ITEMS = [
  { key: "profile", label: "My Duties", alwaysVisible: true },
  { key: "care-growth", label: "Care & Growth", alwaysVisible: true },
  { key: "dj-syllabus", label: "DJ Syllabus", alwaysVisible: true },
  { key: "curriculum", label: "Curriculum", permField: "canCurriculum" },
  { key: "dept-roles", label: "Dept & Roles", permField: "canDeptRoles" },
  { key: "disciples", label: "Disciples", permField: "canDisciples" },
  { key: "media-services", label: "Media", permField: "canMedia" },
  { key: "announcements", label: "Announcements", alwaysVisible: true },
  { key: "church-info", label: "Church Info", alwaysVisible: true }
];

let latestSubtabCallback = null;

function resolvePermFlags(opts = {}, host = null) {
  const p = opts.profile;
  return {
    canCurriculum: Boolean(opts.canCurriculum ?? (p ? canManageCurriculum(p) : (host?.dataset.canCurriculum === "true" || opts.isLeader))),
    canDeptRoles: Boolean(opts.canDeptRoles ?? (p ? canManageDeptRoles(p) : (host?.dataset.canDeptRoles === "true" || opts.isLeader))),
    canDisciples: Boolean(opts.canDisciples ?? (p ? canManagePortalDisciples(p) : (host?.dataset.canDisciples === "true" || opts.isLeader))),
    canMedia: Boolean(opts.canMedia ?? (p ? canManageMediaServices(p) : (host?.dataset.canMedia === "true" || opts.isMedia)))
  };
}

function canShowSubtab(item, flags) {
  if (item.alwaysVisible) return true;
  return Boolean(item.permField && flags[item.permField]);
}

function getPrimarySubtabBar() {
  const host = document.getElementById("myportal-subtabs-host");
  if (host) {
    const innerBar = host.querySelector("div.flex");
    if (innerBar) {
      innerBar.classList.remove("flex-wrap", "gap-2");
      innerBar.classList.add("flex-nowrap", "items-center", "gap-1.5", "overflow-x-auto", "whitespace-nowrap");
      return innerBar;
    }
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
    applySubtabButtonHighlight(btn, btn.dataset.myportalSubtab === targetKey);
  });
  const selectEl = document.getElementById("myportal-subtab-mobile-select");
  if (selectEl && selectEl.value !== targetKey) {
    const hasOption = Array.from(selectEl.options).some(opt => opt.value === targetKey);
    if (hasOption) selectEl.value = targetKey;
  }
}

function ensureMobileSubtabDropdown(bar, { activeSubtab, flags }) {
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
  const visibleItems = SUBTAB_ITEMS.filter(item => canShowSubtab(item, flags));
  selectEl.innerHTML = visibleItems.map(item => `<option value="${item.key}">${item.label}</option>`).join("");
  selectEl.value = visibleItems.some(item => item.key === activeSubtab) ? activeSubtab : "profile";
}

function triggerSubtabSelection(subtabKey) {
  if (!subtabKey) return;
  const host = document.getElementById("myportal-subtabs-host");
  const flags = resolvePermFlags({}, host);
  syncMyPortalSubtabs({ activeSubtab: subtabKey, ...flags });
  document.dispatchEvent(new CustomEvent("myportal:subtab-change", { detail: { subtab: subtabKey, skipSync: true } }));

  if (typeof latestSubtabCallback === "function") {
    try {
      latestSubtabCallback(subtabKey);
      syncAllSubtabButtonsHighlight(subtabKey);
    } catch (err) {
      console.error("[portal-my-subtabs] Failed to handle subtab selection:", subtabKey, err);
    }
  }
}

function ensureSubtabButtons(bar, { activeSubtab, flags }) {
  if (!bar) return [];
  const buttons = [];
  SUBTAB_ITEMS.forEach(item => {
    let btn = bar.querySelector(`button[data-myportal-subtab="${item.key}"]`);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.myportalSubtab = item.key;
      btn.id = `subtab-btn-${item.key}`;
    }
    btn.className = "myportal-subtab shrink-0 px-2.5 py-2 rounded-lg text-[11px] font-semibold transition";
    btn.textContent = item.label;
    btn.classList.toggle("hidden", !canShowSubtab(item, flags));
    bar.appendChild(btn);
    buttons.push(btn);
  });
  ensureMobileSubtabDropdown(bar, { activeSubtab, flags });
  syncAllSubtabButtonsHighlight(activeSubtab);
  return buttons;
}

function writeHostFlags(host, activeKey, flags) {
  if (!host) return;
  host.dataset.activeSubtab = activeKey;
  host.dataset.canCurriculum = String(flags.canCurriculum);
  host.dataset.canDeptRoles = String(flags.canDeptRoles);
  host.dataset.canDisciples = String(flags.canDisciples);
  host.dataset.canMedia = String(flags.canMedia);
}

export function renderMyPortalSubtabs(optionsOrContainer = {}, maybeOptions = {}) {
  const isStringTarget = typeof optionsOrContainer === "string";
  const hostId = isStringTarget ? optionsOrContainer : (optionsOrContainer.containerId || "myportal-subtabs-host");
  const opts = isStringTarget ? maybeOptions : optionsOrContainer;
  const host = document.getElementById(hostId);
  const activeKey = opts.activeSubtab || opts.activeKey || opts.activeMySubtab || host?.dataset.activeSubtab || "profile";
  const flags = resolvePermFlags(opts, host);
  writeHostFlags(host, activeKey, flags);

  const bar = getPrimarySubtabBar();
  if (!bar) { console.warn("[portal-my-subtabs] Primary subtab bar not found."); return ""; }
  ensureSubtabButtons(bar, { activeSubtab: activeKey, flags });
  ensureStickyCombinedBar(bar);
  return bar.outerHTML;
}

export const renderMyPortalSubtabBar = renderMyPortalSubtabs;

export function syncMyPortalSubtabs(opts = {}) {
  const host = document.getElementById(opts.hostId || "myportal-subtabs-host");
  const resolvedActive = opts.activeSubtab || opts.activeMySubtab || host?.dataset.activeSubtab || "profile";
  const flags = resolvePermFlags(opts, host);
  writeHostFlags(host, resolvedActive, flags);
  const bar = getPrimarySubtabBar();
  if (!bar) return;
  ensureSubtabButtons(bar, { activeSubtab: resolvedActive, flags });
  ensureStickyCombinedBar(bar);
}

export function bindMyPortalSubtabEvents(onSelectSubtab) {
  if (typeof onSelectSubtab === "function") latestSubtabCallback = onSelectSubtab;
  if (document.body?.dataset.subtabBound === "true") return;
  if (document.body) document.body.dataset.subtabBound = "true";

  document.addEventListener("click", event => {
    const btn = event.target.closest("button[data-myportal-subtab]");
    if (btn) triggerSubtabSelection(btn.dataset.myportalSubtab);
  });
  document.addEventListener("change", event => {
    const selectEl = event.target.closest("#myportal-subtab-mobile-select");
    if (selectEl) triggerSubtabSelection(selectEl.value);
  });
  document.addEventListener("myportal:subtab-change", event => {
    if (event?.detail?.skipSync) return;
    const subtabKey = event?.detail?.subtab;
    if (subtabKey) syncMyPortalSubtabs({ activeSubtab: subtabKey });
  });
}
