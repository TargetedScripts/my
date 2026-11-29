// Nama Script: js/ui/portal-shell.js
// File Terkoneksi / Dipakai: Mengimpor dari js/state/store.js dan js/utils/format-utils.js; dipanggil oleh js/main.js.
// Tujuan Script: Menangani navigasi tab, banner status, dan tampilan placeholder/error shell portal di UI berbahasa Inggris tanpa kueri database langsung.

import { updateState } from "../state/store.js";
import { getAucklandIsoDate } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-portal-shell]";
let navBound = false;

export function bindTabNavigation() {
  if (navBound) return;
  const navEl = document.getElementById("app-nav");
  if (!navEl) {
    console.warn(`${MODULE_TAG} #app-nav element not found.`);
    return;
  }

  navBound = true;
  navEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-tab]");
    if (!btn) return;
    const nextTab = btn.getAttribute("data-tab");
    if (!nextTab) return;
    updateState({ ui: { activeTab: nextTab } });
  });
}

export function syncNavActiveState(activeTab = "overview") {
  const buttons = document.querySelectorAll("#app-nav button[data-tab]");
  buttons.forEach((btn) => {
    const tabName = btn.getAttribute("data-tab");
    if (tabName === activeTab) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  });
}

export function renderStatusBanner(stateSnapshot) {
  const statusEl = document.getElementById("app-status-banner");
  if (!statusEl) return;

  const auth = stateSnapshot?.auth || {};
  const ui = stateSnapshot?.ui || {};
  const data = stateSnapshot?.data || {};

  if (!auth.initialized || ui.loading) {
    statusEl.textContent = "Loading portal session...";
    return;
  }
  if (auth.error || data.error) {
    const message = auth.error || data.error;
    console.warn(`${MODULE_TAG} Displaying status error:`, message);
    statusEl.textContent = `Portal notice: ${message}`;
    return;
  }

  const roleLabel = auth.user ? auth.role || "member" : "guest";
  statusEl.textContent = `MyIFGFPalmy ready (${roleLabel}).`;
}

export function renderPlaceholderView(stateSnapshot) {
  const viewEl = document.getElementById("app-view-container");
  if (!viewEl) return;

  const activeTab = stateSnapshot?.ui?.activeTab || "overview";
  const isSignedIn = Boolean(stateSnapshot?.auth?.user);
  const roleLabel = stateSnapshot?.auth?.role || "guest";
  const syncedDate = getAucklandIsoDate();

  if (stateSnapshot?.data?.error) {
    viewEl.innerHTML = `<div class="ui-error-banner" role="alert">${stateSnapshot.data.error}</div>`;
    return;
  }

  viewEl.innerHTML = `
    <div class="view-placeholder">
      <h2>${activeTab.toUpperCase()}</h2>
      <p>Session status: <strong>${isSignedIn ? "Authenticated" : "Guest"}</strong> (${roleLabel})</p>
      <p>Auckland reference date: <strong>${syncedDate}</strong> • Currency: <strong>NZD</strong></p>
    </div>
  `;
}
