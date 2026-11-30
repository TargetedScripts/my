/**
 * Nama Script: js/main.js
 * File Terkoneksi / Dipakai: index.html, js/state/store.js, js/utils/format-helpers.js, js/auth.js, js/ui-portal.js, js/ui-roster.js, js/ui-care.js, js/ui-master.js, js/ui-curriculum.js, js/service-archives-tab.js, js/media-publications-tab.js
 * Tujuan Script: Entry point utama MyIFGFPalmy untuk mengatur urutan boot (Auth -> State -> UI), navigasi portal, dan sinkronisasi hak akses peran.
 */

import {
  getState,
  updateState,
  resetState,
  getMyPortalAccess,
  normalizeRoleKey
} from "./state/store.js";
import { escapeHtml } from "./utils/format-helpers.js";

const BOOT_TIMEOUT_MS = 15000;
let isBootstrapped = false;

function getEls() {
  return {
    loading: document.getElementById("screen-loading"),
    app: document.getElementById("screen-app"),
    btnOpenLogin: document.getElementById("btn-open-login"),
    btnLogout: document.getElementById("btn-logout"),
    headerUser: document.getElementById("header-user-info"),
    userName: document.getElementById("user-name-badge"),
    userRole: document.getElementById("user-role-badge"),
    navMyPortal: document.getElementById("nav-my-portal"),
    subtabDeptRoles: document.getElementById("subtab-btn-dept-roles"),
    subtabCurriculum: document.getElementById("subtab-btn-curriculum"),
    subtabMediaServices: document.getElementById("subtab-btn-media-services")
  };
}

function renderBootError(message) {
  const { loading } = getEls();
  if (!loading) return;

  loading.classList.remove("hidden");
  loading.innerHTML = `
    <div class="max-w-sm p-5 bg-slate-800 border border-red-500/40 rounded-xl text-center space-y-3 mx-4">
      <p class="text-red-400 font-bold text-sm">Startup Error</p>
      <p class="text-xs text-slate-300 break-words">${escapeHtml(message)}</p>
      <button type="button" id="btn-reload-app" class="px-4 py-2 bg-amber-500 text-slate-950 text-xs font-bold rounded-lg">Reload Page</button>
    </div>
  `;

  document.getElementById("btn-reload-app")?.addEventListener("click", () => {
    window.location.reload();
  });
}

function switchPrimaryTab(tabName) {
  const targetTab = tabName || "public";
  updateState({ activeTab: targetTab });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === targetTab);
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    const isMatch = panel.id === `panel-${targetTab}`;
    panel.classList.toggle("hidden", !isMatch);
    panel.style.display = isMatch ? "block" : "none";
  });
}

function switchMyPortalSubtab(subtabName) {
  const target = subtabName || "profile";
  updateState({ activeMyPortalSubtab: target });

  document.querySelectorAll(".myportal-subtab").forEach((btn) => {
    const active = btn.dataset.myportalSubtab === target;
    btn.classList.toggle("bg-slate-900", active);
    btn.classList.toggle("text-white", active);
    btn.classList.toggle("bg-slate-100", !active);
    btn.classList.toggle("text-slate-700", !active);
  });

  document.querySelectorAll(".myportal-subpanel").forEach((panel) => {
    const isMatch = panel.id === `myportal-subpanel-${target}`;
    panel.classList.toggle("hidden", !isMatch);
    panel.style.display = isMatch ? "block" : "none";
  });
}

function applyRoleVisibility(profile) {
  const els = getEls();
  const access = getMyPortalAccess(profile);
  const roleKey = normalizeRoleKey(profile?.accessLevel || profile?.role);
  const isAdminOrCoord = ["super_admin", "admin", "coordinator"].includes(roleKey);
  const isDeptManager = access.canManageDeptRoles;

  els.navMyPortal?.classList.toggle("hidden", !access.canAccessMyPortal);
  els.subtabDeptRoles?.classList.toggle("hidden", !access.canManageDeptRoles);
  els.subtabCurriculum?.classList.toggle("hidden", !access.canManageCurriculum);
  els.subtabMediaServices?.classList.toggle("hidden", !access.canManageMediaServices);

  // Batasi tab administratif hanya untuk role yang berwenang
  document.querySelectorAll(".admin-only-tab").forEach((el) => {
    el.classList.toggle("hidden", !isAdminOrCoord);
  });
  document.querySelectorAll(".roster-lead-tab").forEach((el) => {
    el.classList.toggle("hidden", !(isAdminOrCoord || isDeptManager));
  });
}

function bindNavigationOnce() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    if (btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.addEventListener("click", () => switchPrimaryTab(btn.dataset.tab));
  });

  document.querySelectorAll(".myportal-subtab").forEach((btn) => {
    if (btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.addEventListener("click", () => switchMyPortalSubtab(btn.dataset.myportalSubtab));
  });
}

async function initApp() {
  if (isBootstrapped) return;
  isBootstrapped = true;

  const els = getEls();
  bindNavigationOnce();
  switchPrimaryTab(getState().activeTab);
  switchMyPortalSubtab(getState().activeMyPortalSubtab);

  const bootTimer = window.setTimeout(() => {
    if (els.loading && !els.loading.classList.contains("hidden")) {
      console.warn("[main] Boot timeout reached while loading modules.");
      renderBootError("Startup timed out while loading modules.");
    }
  }, BOOT_TIMEOUT_MS);

  try {
    const authMod = await import("./auth.js");
    const portalMod = await import("./ui-portal.js");

    els.btnOpenLogin?.addEventListener("click", () => {
      document.getElementById("modal-login")?.classList.remove("hidden");
    });
    els.btnLogout?.addEventListener("click", () => {
      authMod.logoutUser?.();
    });

    if (typeof portalMod.initPublicPortal === "function") {
      await portalMod.initPublicPortal();
    }

    authMod.initAuthObserver?.(
      async (profile) => {
        window.clearTimeout(bootTimer);
        updateState({ profile, isLoading: false });
        els.loading?.classList.add("hidden");
        els.app?.classList.remove("hidden");
        els.btnOpenLogin?.classList.add("hidden");
        els.headerUser?.classList.remove("hidden");
        if (els.userName) els.userName.textContent = profile.displayName || profile.email || "Member";
        if (els.userRole) els.userRole.textContent = normalizeRoleKey(profile.accessLevel || profile.role).toUpperCase();

        applyRoleVisibility(profile);
        if (typeof portalMod.initMemberSelfService === "function") {
          await portalMod.initMemberSelfService(profile);
        }
      },
      () => {
        window.clearTimeout(bootTimer);
        resetState();
        updateState({ isLoading: false });
        els.loading?.classList.add("hidden");
        els.app?.classList.remove("hidden");
        els.btnOpenLogin?.classList.remove("hidden");
        els.headerUser?.classList.add("hidden");
        applyRoleVisibility(null);
        switchPrimaryTab("public");
      }
    );
  } catch (err) {
    window.clearTimeout(bootTimer);
    console.error("[main] Failed to initialize application:", err);
    renderBootError(err?.message || "Failed to initialize application modules.");
  }
}

initApp();
