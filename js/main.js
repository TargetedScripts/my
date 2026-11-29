// Nama Script: js/main.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/state/store.js, js/services/auth-service.js, js/ui/auth-panel.js, dan js/utils/format-utils.js; dimuat oleh index.html.
// Tujuan Script: Menjadi single entry point startup aplikasi dengan urutan Auth -> State -> Fetch Data -> Render UI secara idempoten tanpa circular dependency.

import { getFirebaseStatus } from "./config/firebase-config.js";
import { getState, subscribe, updateState } from "./state/store.js";
import { initAuthListener } from "./services/auth-service.js";
import { renderAuthPanel } from "./ui/auth-panel.js";
import { getAucklandIsoDate } from "./utils/format-utils.js";

const MODULE_TAG = "[main]";
let bootstrapStarted = false;
let unsubscribeStore = null;
let navBound = false;

// Tahap 3 (Fetch Data): Dipanggil setelah Auth & State siap agar kueri koleksi internal tidak mendahului status login.
async function fetchInitialData(user, profile) {
  updateState({ data: { ready: false, error: null } });
  try {
    const syncStamp = `${getAucklandIsoDate()}T00:00:00+13:00`;
    // Modul layanan data spesifik (disciples, roster, content, dll.) akan disambungkan bertahap di sini.
    updateState({
      data: {
        ready: true,
        lastSyncedAt: syncStamp,
        error: null
      }
    });
    return { ok: true, role: profile ? profile.role : "guest", signedIn: Boolean(user) };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed during initial data fetch:`, error);
    updateState({
      data: {
        ready: false,
        error: error.message || "Failed to load initial data."
      }
    });
    return { ok: false, error };
  }
}

function bindTabNavigation() {
  if (navBound) return;
  const navEl = document.getElementById("app-nav");
  if (!navEl) return;

  navBound = true;
  navEl.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-tab]");
    if (!btn) return;
    const nextTab = btn.getAttribute("data-tab");
    if (!nextTab) return;
    updateState({ ui: { activeTab: nextTab } });
  });
}

function syncNavActiveState(activeTab) {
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

function renderViewPlaceholder(stateSnapshot) {
  const viewEl = document.getElementById("app-view-container");
  if (!viewEl) return;

  const activeTab = stateSnapshot.ui?.activeTab || "overview";
  const isSignedIn = Boolean(stateSnapshot.auth?.user);
  const roleLabel = stateSnapshot.auth?.role || "guest";
  const syncedDate = getAucklandIsoDate();

  if (stateSnapshot.data?.error) {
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

// Tahap 4 (Render UI): Menghubungkan perubahan state terpusat ke renderer UI tanpa kueri database langsung.
function renderAppShell(stateSnapshot) {
  const statusEl = document.getElementById("app-status-banner");
  if (statusEl) {
    if (!stateSnapshot.auth.initialized || stateSnapshot.ui.loading) {
      statusEl.textContent = "Loading portal session...";
    } else if (stateSnapshot.auth.error || stateSnapshot.data.error) {
      const message = stateSnapshot.auth.error || stateSnapshot.data.error;
      console.warn(`${MODULE_TAG} UI displaying error state:`, message);
      statusEl.textContent = `Portal notice: ${message}`;
    } else {
      const roleLabel = stateSnapshot.auth.user ? stateSnapshot.auth.role : "guest";
      statusEl.textContent = `MyIFGFPalmy ready (${roleLabel}).`;
    }
  }

  syncNavActiveState(stateSnapshot.ui?.activeTab || "overview");
  renderAuthPanel(stateSnapshot);
  renderViewPlaceholder(stateSnapshot);
}

// Tahap 1 & 2 (Auth -> State): Menginisialisasi listener autentikasi dan sinkronisasi state sekali secara idempoten.
export function bootstrapApp() {
  if (bootstrapStarted) {
    console.warn(`${MODULE_TAG} bootstrapApp() called more than once; ignoring duplicate run.`);
    return;
  }
  bootstrapStarted = true;

  const fbStatus = getFirebaseStatus();
  if (!fbStatus.ready) {
    console.error(`${MODULE_TAG} Firebase configuration is not ready:`, fbStatus);
  }

  bindTabNavigation();
  updateState({ ui: { loading: true } });

  if (!unsubscribeStore) {
    unsubscribeStore = subscribe((nextState) => {
      renderAppShell(nextState);
    });
  }

  initAuthListener(async (user, profile) => {
    updateState({ ui: { loading: true } });
    await fetchInitialData(user, profile);
    updateState({ ui: { loading: false } });
    renderAppShell(getState());
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrapApp, { once: true });
} else {
  bootstrapApp();
}
