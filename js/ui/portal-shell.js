// Nama Script: js/ui/portal-shell.js
// File Terkoneksi / Dipakai: Mengimpor dari js/state/store.js dan js/utils/format-utils.js; dipanggil oleh js/main.js.
// Tujuan Script: Menangani navigasi tab, banner status, dan tampilan placeholder/error shell portal di UI berbahasa Inggris tanpa kueri database langsung.

import { updateState } from "../state/store.js";
import { cleanText, formatDateAuckland, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-portal-shell]";
let navBound = false;

function getNavContainer() {
  return document.getElementById("app-nav") || document.querySelector(".tab-nav");
}

export function bindTabNavigation() {
  if (navBound) return;
  const navEl = getNavContainer();
  if (!navEl) {
    console.warn(`${MODULE_TAG} Navigation container (#app-nav or .tab-nav) not found.`);
    return;
  }

  navBound = true;
  navEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-tab]");
    if (!btn) return;
    const nextTab = cleanText(btn.getAttribute("data-tab") || "");
    if (!nextTab) return;
    updateState({ ui: { activeTab: nextTab } });
  });
}

export function syncNavActiveState(activeTab = "overview") {
  const targetTab = cleanText(activeTab || "overview");
  const buttons = document.querySelectorAll("button[data-tab]");
  buttons.forEach((btn) => {
    const tabName = cleanText(btn.getAttribute("data-tab") || "");
    const isMatch = tabName === targetTab;
    btn.classList.toggle("active", isMatch);
    if (isMatch) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  });
}

export function renderStatusBanner(stateSnapshot) {
  const statusEl = document.getElementById("app-status-banner");
  if (!statusEl) {
    console.warn(`${MODULE_TAG} #app-status-banner element not found.`);
    return;
  }

  const auth = stateSnapshot?.auth || {};
  const ui = stateSnapshot?.ui || {};
  const data = stateSnapshot?.data || {};

  if (!auth.initialized || ui.loading) {
    statusEl.textContent = "Loading portal session...";
    return;
  }

  const rawError = cleanText(auth.error || data.error || "");
  if (rawError) {
    console.warn(`${MODULE_TAG} Displaying status error:`, rawError);
    statusEl.textContent = `Portal notice: ${rawError}`;
    return;
  }

  const roleLabel = cleanText(auth.user ? auth.role || "member" : "guest");
  statusEl.textContent = `MyIFGFPalmy ready (${roleLabel}).`;
}

export function renderPlaceholderView(stateSnapshot) {
  const viewEl = document.getElementById("app-view-container");
  if (!viewEl) {
    console.warn(`${MODULE_TAG} #app-view-container element not found.`);
    return;
  }

  const activeTab = cleanText(stateSnapshot?.ui?.activeTab || "overview");
  const isSignedIn = Boolean(stateSnapshot?.auth?.user);
  const roleLabel = sanitizeText(cleanText(stateSnapshot?.auth?.role || "guest"));
  const syncedDate = sanitizeText(formatDateAuckland(new Date()));
  const dataError = cleanText(stateSnapshot?.data?.error || "");

  if (dataError) {
    viewEl.innerHTML = `<div class="ui-error-banner" role="alert">${sanitizeText(dataError)}</div>`;
    return;
  }

  viewEl.innerHTML = `
    <div class="view-placeholder">
      <h2>${sanitizeText(activeTab.toUpperCase())}</h2>
      <p>Session status: <strong>${isSignedIn ? "Authenticated" : "Guest"}</strong> (${roleLabel})</p>
      <p>Auckland reference date: <strong>${syncedDate}</strong> • Currency: <strong>NZD</strong></p>
    </div>
  `;
}
