// Nama Script: js/main.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/state/store.js, js/app-data-sync.js, js/services/auth-service.js, js/services/roster-service.js, js/services/disciples-service.js, js/services/dept-role-service.js, js/ui/content-view.js, js/ui/roster-view.js, js/ui/disciples-view.js, js/ui/my-portal-view.js, js/ui/auth-panel.js, dan js/utils/format-utils.js.
// Tujuan Script: Menjadi single entry point pengatur alur startup (Auth -> State -> Fetch Data -> Render UI), navigasi tab, dan aksi sesi pengguna MyIFGFPalmy.

import { isFirebaseConfigured } from "./config/firebase-config.js";
import { getState, subscribe, updateState } from "./state/store.js";
import { portalDataStore, resetProtectedPortalData, syncPortalContent, syncProtectedTabData } from "./app-data-sync.js";
import { loginWithGoogle, logoutUser, observeAuthState } from "./services/auth-service.js";
import { addUnavailableDate, removeUnavailableDate } from "./services/roster-service.js";
import { saveDiscipleContactAndInterests } from "./services/disciples-service.js";
import { createDepartmentRecord, createServiceRoleRecord, toggleRecordActiveStatus } from "./services/dept-role-service.js";
import { renderContentView } from "./ui/content-view.js";
import { renderRosterView } from "./ui/roster-view.js";
import { renderDisciplesView } from "./ui/disciples-view.js";
import { renderMyPortalView } from "./ui/my-portal-view.js";
import { renderAuthPanel } from "./ui/auth-panel.js";
import { cleanText, sanitizeText } from "./utils/format-utils.js";

const MODULE_TAG = "[main]";

let appBootstrapped = false;
let tabListenersBound = false;
let authBusy = false;
let lastAuthKey = "";
let lastProtectedTabKey = "";

async function triggerTabSync(tabName, force = false) {
  const stateSnapshot = getState();
  const uid = stateSnapshot.auth?.user?.uid || "";
  if (!uid || !["roster", "disciples", "my-portal"].includes(tabName)) return;
  const key = `${uid}:${tabName}`;
  if (!force && key === lastProtectedTabKey) return;
  lastProtectedTabKey = key;
  await syncProtectedTabData(tabName, stateSnapshot);
}

function createRosterHandlers() {
  const refreshRoster = () => triggerTabSync("roster", true);
  return {
    onAddUnavailable: async (isoDate, reason) => {
      const res = await addUnavailableDate(isoDate, reason);
      if (res?.ok) await refreshRoster();
      return res;
    },
    onRemoveUnavailable: async (docId) => {
      const res = await removeUnavailableDate(docId);
      if (res?.ok) await refreshRoster();
      return res;
    },
    onSaveContactAndInterests: async (docId, payload) => {
      const res = await saveDiscipleContactAndInterests(docId, payload);
      if (res?.ok) await refreshRoster();
      return res;
    }
  };
}

function createPortalHandlers() {
  return {
    onRequestRefresh: () => triggerTabSync("my-portal", true),
    onCreateDepartment: async (payload) => createDepartmentRecord(getState().auth, payload),
    onCreateServiceRole: async (payload) => createServiceRoleRecord(getState().auth, payload),
    onToggleDepartmentActive: async (deptId, nextActive) =>
      toggleRecordActiveStatus(getState().auth, "departments", deptId, nextActive)
  };
}

function renderActiveView(stateSnapshot = getState()) {
  const activeTab = cleanText(stateSnapshot.ui?.activeTab || "overview");
  const viewModel = {
    activeTab,
    user: stateSnapshot.auth?.user || null,
    profile: stateSnapshot.auth?.profile || null,
    role: stateSnapshot.auth?.role || "guest",
    auth: stateSnapshot.auth || {},
    data: { ready: Boolean(stateSnapshot.data?.ready), error: stateSnapshot.data?.error || "" },
    ui: { loading: Boolean(stateSnapshot.ui?.loading) }
  };

  if (activeTab === "overview" || activeTab === "content") {
    renderContentView(viewModel, portalDataStore.content, activeTab);
  } else if (activeTab === "my-portal") {
    renderMyPortalView(stateSnapshot, portalDataStore.roster, createPortalHandlers());
  } else if (activeTab === "roster") {
    renderRosterView(stateSnapshot, portalDataStore.roster, createRosterHandlers());
  } else if (activeTab === "disciples") {
    renderDisciplesView(stateSnapshot, portalDataStore.disciples, {
      onSaveContactAndInterests: async (docId, payload) => {
        const res = await saveDiscipleContactAndInterests(docId, payload);
        if (res?.ok) await triggerTabSync("disciples", true);
        return res;
      }
    });
  } else {
    const container = document.getElementById("app-view-container");
    if (container) {
      container.innerHTML = `<div class="content-card"><h3>Portal</h3><p>Select a tab to view MyIFGFPalmy data.</p></div>`;
    }
  }
}

async function runSessionAction(actionFn, fallbackMessage) {
  if (authBusy) return;
  authBusy = true;
  renderSessionBar(getState());
  try {
    const result = await actionFn();
    if (!result?.ok) updateState({ ui: { toast: result?.error || fallbackMessage } });
  } catch (error) {
    console.error(`${MODULE_TAG} Session action failed:`, error);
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
    const label = sanitizeText(cleanText(user.displayName || user.email || "Signed-in User"));
    const safeRole = sanitizeText(cleanText(role).toUpperCase());
    host.innerHTML = `<div class="session-box"><p><strong>Signed in:</strong> ${label} • <strong>Role:</strong> ${safeRole}</p><button type="button" id="btn-sign-out" ${authBusy ? "disabled" : ""}>Sign Out</button></div>`;
    document.getElementById("btn-sign-out")?.addEventListener("click", () => runSessionAction(logoutUser, "Unable to sign out."), { once: true });
    return;
  }
  host.innerHTML = `<div class="session-box"><p>${authBusy ? "Signing in with Google..." : "Viewing public portal mode."}</p><button type="button" id="btn-google-signin" ${authBusy ? "disabled" : ""}>Sign in with Google</button></div>`;
  document.getElementById("btn-google-signin")?.addEventListener("click", () => runSessionAction(loginWithGoogle, "Unable to sign in with Google."), { once: true });
}

function bindTabNavigation() {
  if (tabListenersBound) return;
  const buttons = document.querySelectorAll("[data-tab]");
  if (!buttons.length) return;
  tabListenersBound = true;
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTab = cleanText(btn.getAttribute("data-tab") || "");
      if (!nextTab) return;
      updateState({ ui: { activeTab: nextTab } });
      triggerTabSync(nextTab, false);
    });
  });
}

function initApp() {
  if (appBootstrapped) return;
  appBootstrapped = true;
  bindTabNavigation();
  renderSessionBar(getState());
  renderAuthPanel(getState());
  renderActiveView(getState());

  subscribe((nextState) => {
    const activeTab = cleanText(nextState.ui?.activeTab || "overview");
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === activeTab);
    });
    renderSessionBar(nextState);
    renderAuthPanel(nextState);
    renderActiveView(nextState);
  });

  // 1. Auth -> 2. State -> 3. Fetch Data -> 4. Render UI
  observeAuthState(async (user, _profile, role) => {
    const nextAuthKey = `${user ? user.uid : "guest"}:${role || "guest"}`;
    if (nextAuthKey === lastAuthKey && getState().data?.ready) return;
    lastAuthKey = nextAuthKey;
    lastProtectedTabKey = "";
    if (!user) resetProtectedPortalData();
    authBusy = false;
    await syncPortalContent();
    await triggerTabSync(getState().ui?.activeTab || "overview", true);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp, { once: true });
} else {
  initApp();
}
