// Nama Script: js/main.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/state/store.js, js/services/auth-service.js, js/services/content-service.js, js/services/roster-service.js, js/services/disciples-service.js, js/services/dept-role-service.js, js/ui/content-view.js, js/ui/roster-view.js, js/ui/disciples-view.js, js/ui/my-portal-view.js, js/ui/auth-panel.js, dan js/utils/format-utils.js.
// Tujuan Script: Menjadi single entry point pengatur alur startup (Auth -> State -> Fetch Data -> Render UI), navigasi tab, dan aksi sesi pengguna MyIFGFPalmy.

import { isFirebaseConfigured } from "./config/firebase-config.js";
import { getState, subscribe, updateState } from "./state/store.js";
import { loginWithGoogle, logoutUser, observeAuthState } from "./services/auth-service.js";
import { fetchPortalContentBundle } from "./services/content-service.js";
import { addUnavailableDate, fetchRosterBundle, removeUnavailableDate } from "./services/roster-service.js";
import { fetchDisciplesList, resolveDiscipleForCurrentUser, saveDiscipleContactAndInterests } from "./services/disciples-service.js";
import { createDepartmentRecord, createServiceRoleRecord, fetchDepartmentsAndRoles, toggleRecordActiveStatus } from "./services/dept-role-service.js";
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
let contentBundle = {
  announcements: [], churchProfile: [], reflections: [], archives: [], djClasses: [],
  snapshot: { activeDisciples: 0, departmentsCount: 0, rolesCount: 0 }
};
let rosterBundle = { assignments: [], unavailability: [], departments: [], roles: [], currentMember: null };
let disciplesBundle = { items: [], currentMember: null };

function renderPlaceholderView(container, activeTab) {
  const tabTitle = activeTab === "roster" ? "Sunday Roster" : activeTab === "my-portal" ? "My Portal" : "Disciples (360°)";
  container.innerHTML = `<div class="content-card"><h3>${sanitizeText(tabTitle)}</h3><p>Please sign in to access <strong>${sanitizeText(tabTitle)}</strong> in repository <code>my</code>.</p></div>`;
}

async function refreshProtectedTabData(activeTab, stateSnapshot = getState()) {
  const user = stateSnapshot.auth?.user || null;
  if (!user || !["roster", "disciples", "my-portal"].includes(activeTab)) return;

  const key = `${user.uid}:${activeTab}`;
  if (key === lastProtectedTabKey) return;
  lastProtectedTabKey = key;

  updateState({ ui: { loading: true }, data: { error: null } });
  try {
    if (activeTab === "roster" || activeTab === "my-portal") {
      const [rosterRes, deptRoleRes, memberRes] = await Promise.all([
        fetchRosterBundle(),
        fetchDepartmentsAndRoles(stateSnapshot.auth),
        resolveDiscipleForCurrentUser()
      ]);
      rosterBundle = {
        assignments: rosterRes.assignments || [],
        unavailability: rosterRes.unavailability || [],
        departments: deptRoleRes.departments?.length ? deptRoleRes.departments : (rosterRes.departments || []),
        roles: deptRoleRes.roles || [],
        currentMember: memberRes.record || { id: user.uid, ...(stateSnapshot.auth?.profile || {}) }
      };
    }
    if (activeTab === "disciples") {
      const [listRes, memberRes] = await Promise.all([fetchDisciplesList(), resolveDiscipleForCurrentUser()]);
      disciplesBundle = {
        items: listRes.items || [],
        currentMember: memberRes.record || { id: user.uid, ...(stateSnapshot.auth?.profile || {}) }
      };
    }
    updateState({ data: { ready: true, lastSyncedAt: new Date().toISOString(), error: null }, ui: { loading: false } });
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to load ${activeTab} data:`, error);
    updateState({ data: { error: error?.message || "Failed to load module data." }, ui: { loading: false } });
  }
}

function createPortalHandlers() {
  const reloadMyPortal = async () => {
    lastProtectedTabKey = "";
    await refreshProtectedTabData("my-portal", getState());
  };
  return {
    onRequestRefresh: reloadMyPortal,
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
    renderContentView(viewModel, contentBundle, activeTab);
    return;
  }
  if (activeTab === "my-portal") {
    renderMyPortalView(stateSnapshot, rosterBundle, createPortalHandlers());
    return;
  }
  if (activeTab === "roster") {
    renderRosterView(stateSnapshot, rosterBundle, {
      onAddUnavailable: async (isoDate, reason) => {
        const res = await addUnavailableDate(isoDate, reason);
        if (res?.ok) { lastProtectedTabKey = ""; await refreshProtectedTabData("roster", getState()); }
        return res;
      },
      onRemoveUnavailable: async (docId) => {
        const res = await removeUnavailableDate(docId);
        if (res?.ok) { lastProtectedTabKey = ""; await refreshProtectedTabData("roster", getState()); }
        return res;
      },
      onSaveContactAndInterests: async (docId, payload) => {
        const res = await saveDiscipleContactAndInterests(docId, payload);
        if (res?.ok) { lastProtectedTabKey = ""; await refreshProtectedTabData("roster", getState()); }
        return res;
      }
    });
    return;
  }
  if (activeTab === "disciples") {
    renderDisciplesView(stateSnapshot, disciplesBundle, {
      onSaveContactAndInterests: async (docId, payload) => {
        const res = await saveDiscipleContactAndInterests(docId, payload);
        if (res?.ok) { lastProtectedTabKey = ""; await refreshProtectedTabData("disciples", getState()); }
        return res;
      }
    });
    return;
  }
  const container = document.getElementById("app-view-container");
  if (container) renderPlaceholderView(container, activeTab);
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

function syncActiveTabButtons(activeTab) {
  document.querySelectorAll("[data-tab]").forEach((btn) => {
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
      const nextTab = cleanText(btn.getAttribute("data-tab") || "");
      if (!nextTab) return;
      updateState({ ui: { activeTab: nextTab } });
      refreshProtectedTabData(nextTab, getState());
    });
  });
}

async function fetchAndStorePortalContent() {
  updateState({ ui: { loading: true }, data: { error: null } });
  try {
    const bundle = await fetchPortalContentBundle();
    if (bundle && typeof bundle === "object") contentBundle = bundle;
    updateState({ data: { ready: true, lastSyncedAt: new Date().toISOString(), error: null }, ui: { loading: false } });
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to load portal content:`, error);
    updateState({ data: { ready: false, error: error?.message || "Unexpected error loading content." }, ui: { loading: false } });
  }
}

function initApp() {
  if (appBootstrapped) return;
  appBootstrapped = true;
  bindTabNavigation();
  renderSessionBar(getState());
  renderAuthPanel(getState());
  renderActiveView(getState());

  subscribe((nextState) => {
    syncActiveTabButtons(nextState.ui?.activeTab || "overview");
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
    if (!user) {
      rosterBundle = { assignments: [], unavailability: [], departments: [], roles: [], currentMember: null };
      disciplesBundle = { items: [], currentMember: null };
    }
    authBusy = false;
    await fetchAndStorePortalContent();
    await refreshProtectedTabData(getState().ui?.activeTab || "overview", getState());
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp, { once: true });
} else {
  initApp();
}
