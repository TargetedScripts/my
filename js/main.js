/*
Nama Script: js/main.js
File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/services/auth-service.js, js/services/content-service.js, js/ui/content-view.js, dan js/utils/format-utils.js.
Tujuan Script: Mengorkestrasi siklus hidup aplikasi MyIFGFPalmy, autentikasi, navigasi tab, dan perenderan tampilan utama dengan format dd/mm/yyyy serta mata uang NZD.
*/

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth, db } from "./config/firebase-config.js";
import * as authService from "./services/auth-service.js";
import { fetchPortalContentBundle } from "./services/content-service.js";
import { renderContentView } from "./ui/content-view.js";
import { sanitizeText } from "./utils/format-utils.js";

const MODULE_TAG = "[main]";

const appState = {
  activeTab: "overview",
  user: null,
  profile: null,
  authBusy: false,
  contentBundle: {
    announcements: [],
    churchProfile: [],
    reflections: [],
    archives: [],
    djClasses: [],
    snapshot: { activeDisciples: 0, departmentsCount: 0, rolesCount: 0 }
  },
  data: { ready: false, error: "" },
  ui: { loading: true }
};

function getStateSnapshot() {
  return {
    activeTab: appState.activeTab,
    user: appState.user,
    profile: appState.profile,
    data: { ...appState.data },
    ui: { ...appState.ui }
  };
}

function renderActiveView() {
  if (appState.activeTab === "overview") {
    renderContentView(getStateSnapshot(), appState.contentBundle, "overview");
    return;
  }
  if (appState.activeTab === "content") {
    renderContentView(getStateSnapshot(), appState.contentBundle, "content");
    return;
  }

  const container = document.getElementById("app-view-container");
  if (!container) return;
  const tabTitle = appState.activeTab === "roster" ? "Sunday Roster" : "Disciples (360°)";
  container.innerHTML = `
    <div class="content-card">
      <h3>${sanitizeText(tabTitle)}</h3>
      <p>Module ready in repository <code>my</code>. Select <strong>Overview</strong> or <strong>Content</strong> to view live portal data.</p>
    </div>
  `;
}

async function triggerGoogleLogin() {
  if (!auth || appState.authBusy) return;
  appState.authBusy = true;
  renderSessionBar();
  try {
    if (typeof authService.signInWithGoogle === "function") {
      await authService.signInWithGoogle();
    } else {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    }
  } catch (error) {
    console.error(`${MODULE_TAG} Google sign-in failed:`, error);
  } finally {
    appState.authBusy = false;
    renderSessionBar();
  }
}

async function triggerLogout() {
  if (!auth || appState.authBusy) return;
  appState.authBusy = true;
  renderSessionBar();
  try {
    if (typeof authService.signOutUser === "function") {
      await authService.signOutUser();
    } else {
      await signOut(auth);
    }
  } catch (error) {
    console.error(`${MODULE_TAG} Sign-out failed:`, error);
  } finally {
    appState.authBusy = false;
    renderSessionBar();
  }
}

function renderSessionBar() {
  const host = document.getElementById("session-status-bar");
  if (!host) return;

  if (!auth || !db) {
    host.innerHTML = `<p>Firebase configuration is missing. Please check <code>js/config/firebase-config.js</code>.</p>`;
    return;
  }

  if (appState.user) {
    const email = sanitizeText(appState.user.email || "Signed-in User");
    const role = sanitizeText(appState.profile?.role || appState.profile?.accessLevel || "member");
    host.innerHTML = `
      <div class="session-box">
        <p><strong>Signed in:</strong> ${email} • <strong>Role:</strong> ${role}</p>
        <button type="button" id="btn-sign-out" ${appState.authBusy ? "disabled" : ""}>Sign Out</button>
      </div>
    `;
    document.getElementById("btn-sign-out")?.addEventListener("click", triggerLogout);
    return;
  }

  host.innerHTML = `
    <div class="session-box">
      <p>${appState.authBusy ? "Signing in with Google..." : "Viewing public portal mode."}</p>
      <button type="button" id="btn-google-signin" ${appState.authBusy ? "disabled" : ""}>Sign in with Google</button>
    </div>
  `;
  document.getElementById("btn-google-signin")?.addEventListener("click", triggerGoogleLogin);
}

function bindTabNavigation() {
  const buttons = document.querySelectorAll("[data-tab]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTab = btn.getAttribute("data-tab");
      if (!nextTab) return;
      appState.activeTab = nextTab;
      buttons.forEach((b) => b.classList.toggle("active", b.getAttribute("data-tab") === nextTab));
      renderActiveView();
    });
  });
}

async function loadPortalContent() {
  appState.ui.loading = true;
  renderActiveView();
  try {
    const bundle = await fetchPortalContentBundle();
    appState.contentBundle = bundle;
    appState.data.ready = true;
    appState.data.error = "";
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to load portal content:`, error);
    appState.data.error = error?.message || "Unexpected error loading content.";
  } finally {
    appState.ui.loading = false;
    renderActiveView();
  }
}

function attachAuthObserver() {
  if (typeof authService.observeAuthState === "function") {
    authService.observeAuthState(async (payload = {}) => {
      appState.user = payload.user || null;
      appState.profile = payload.profile || null;
      appState.authBusy = false;
      renderSessionBar();
      await loadPortalContent();
    });
    return;
  }

  if (auth) {
    onAuthStateChanged(auth, async (firebaseUser) => {
      appState.user = firebaseUser || null;
      appState.profile = null;
      appState.authBusy = false;
      renderSessionBar();
      await loadPortalContent();
    });
  }
}

async function initApp() {
  bindTabNavigation();
  renderSessionBar();
  renderActiveView();
  await loadPortalContent();
  attachAuthObserver();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
