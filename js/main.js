// Nama Script: js/main.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/state/store.js, js/services/auth-service.js, js/services/content-service.js, js/ui/content-view.js, dan js/utils/format-utils.js.
// Tujuan Script: Menjadi single entry point pengatur alur startup (Auth -> State -> Fetch Data -> Render UI), navigasi tab, dan aksi sesi pengguna MyIFGFPalmy.

import { isFirebaseConfigured } from "./config/firebase-config.js";
import { getState, subscribe, updateState } from "./state/store.js";
import { loginWithGoogle, logoutUser, observeAuthState } from "./services/auth-service.js";
import { fetchPortalContentBundle } from "./services/content-service.js";
import { renderContentView } from "./ui/content-view.js";
import { sanitizeText } from "./utils/format-utils.js";

const MODULE_TAG = "[main]";

let appBootstrapped = false;
let tabListenersBound = false;
let authBusy = false;
let lastAuthKey = "";
let contentBundle = {
  announcements: [],
  churchProfile: [],
  reflections: [],
  archives: [],
  djClasses: [],
  snapshot: { activeDisciples: 0, departmentsCount: 0, rolesCount: 0 }
};

function renderPlaceholderView(container, activeTab) {
  const tabTitle = activeTab === "roster" ? "Sunday Roster" : "Disciples (360°)";
  container.innerHTML = `
    <div class="content-card">
      <h3>${sanitizeText(tabTitle)}</h3>
      <p>Module ready in repository <code>my</code>. Select <strong>Overview</strong> or <strong>Content</strong> to view live portal data.</p>
    </div>
  `;
}

function renderActiveView(stateSnapshot = getState()) {
  const activeTab = stateSnapshot.ui?.activeTab || "overview";
  const viewModel = {
    activeTab,
    user: stateSnapshot.auth?.user || null,
    profile: stateSnapshot.auth?.profile || null,
    role: stateSnapshot.auth?.role || "guest",
    data: {
      ready: Boolean(stateSnapshot.data?.ready),
      error: stateSnapshot.data?.error || ""
    },
    ui: {
      loading: Boolean(stateSnapshot.ui?.loading)
    }
  };

  if (activeTab === "overview" || activeTab === "content") {
    renderContentView(viewModel, contentBundle, activeTab);
    return;
  }

  const container = document.getElementById("app-view-container");
  if (!container) return;
  renderPlaceholderView(container, activeTab);
}

async function handleGoogleSignIn() {
  if (authBusy) return;
  authBusy = true;
  renderSessionBar(getState());
  try {
    const result = await loginWithGoogle();
    if (!result?.ok) {
      updateState({ ui: { toast: result?.error || "Unable to sign in with Google." } });
    }
  } catch (error) {
    console.error(`${MODULE_TAG} Google sign-in failed:`, error);
  } finally {
    authBusy = false;
    renderSessionBar(getState());
  }
}

async function handleSignOut() {
  if (authBusy) return;
  authBusy = true;
  renderSessionBar(getState());
  try {
    const result = await logoutUser();
    if (!result?.ok) {
      updateState({ ui: { toast: result?.error || "Unable to sign out." } });
    }
  } catch (error) {
    console.error(`${MODULE_TAG} Sign-out failed:`, error);
  } finally {
    authBusy = false;
    renderSessionBar(getState());
  }
}

function renderSessionBar(stateSnapshot = getState()) {
  const host = document.getElementById("session-status-bar");
  if (!host) return;

  if (!isFirebaseConfigured) {
    host.innerHTML = `<p>Firebase configuration is missing. Please check <code>js/config/firebase-config.js</code>.</p>`;
    return;
  }

  const user = stateSnapshot.auth?.user || null;
  const role = stateSnapshot.auth?.role || "guest";

  if (user) {
    const label = sanitizeText(user.displayName || user.email || "Signed-in User");
    const safeRole = sanitizeText(role.toUpperCase());
    host.innerHTML = `
      <div class="session-box">
        <p><strong>Signed in:</strong> ${label} • <strong>Role:</strong> ${safeRole}</p>
        <button type="button" id="btn-sign-out" ${authBusy ? "disabled" : ""}>Sign Out</button>
      </div>
    `;
    document.getElementById("btn-sign-out")?.addEventListener("click", handleSignOut, { once: true });
    return;
  }

  host.innerHTML = `
    <div class="session-box">
      <p>${authBusy ? "Signing in with Google..." : "Viewing public portal mode."}</p>
      <button type="button" id="btn-google-signin" ${authBusy ? "disabled" : ""}>Sign in with Google</button>
    </div>
  `;
  document.getElementById("btn-google-signin")?.addEventListener("click", handleGoogleSignIn, { once: true });
}

function syncActiveTabButtons(activeTab) {
  const buttons = document.querySelectorAll("[data-tab]");
  buttons.forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === activeTab);
  });
}

function bindTabNavigation() {
  if (tabListenersBound) return;
  const buttons = document.querySelectorAll("[data-tab]");
  if (!buttons.length) return;

  tabListenersBound = true;
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTab = btn.getAttribute("data-tab");
      if (!nextTab) return;
      updateState({ ui: { activeTab: nextTab } });
    });
  });
}

async function fetchAndStorePortalContent() {
  updateState({ ui: { loading: true }, data: { error: null } });
  try {
    const bundle = await fetchPortalContentBundle();
    if (bundle && typeof bundle === "object") {
      contentBundle = bundle;
    }
    updateState({
      data: { ready: true, lastSyncedAt: new Date().toISOString(), error: null },
      ui: { loading: false }
    });
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to load portal content:`, error);
    updateState({
      data: { ready: false, error: error?.message || "Unexpected error loading content." },
      ui: { loading: false }
    });
  }
}

function initApp() {
  if (appBootstrapped) return;
  appBootstrapped = true;

  bindTabNavigation();
  renderSessionBar(getState());
  renderActiveView(getState());

  subscribe((nextState) => {
    syncActiveTabButtons(nextState.ui?.activeTab || "overview");
    renderSessionBar(nextState);
    renderActiveView(nextState);
  });

  // 1. Auth -> 2. State -> 3. Fetch Data -> 4. Render UI
  observeAuthState(async (user, _profile, role) => {
    const nextAuthKey = `${user ? user.uid : "guest"}:${role || "guest"}`;
    if (nextAuthKey === lastAuthKey && getState().data?.ready) {
      return;
    }
    lastAuthKey = nextAuthKey;
    authBusy = false;
    await fetchAndStorePortalContent();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp, { once: true });
} else {
  initApp();
}
