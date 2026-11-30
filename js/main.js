/**
 * Nama Script: js/main.js
 * File Terkoneksi / Dipakai: index.html, js/state/store.js, js/utils/format-helpers.js, js/ui/portal-sections.js, js/auth.js
 * Tujuan Script: Entry point utama MyIFGFPalmy untuk me-mount panel & modal, mengatur navigasi, dan menghubungkan autentikasi secara aman.
 */

import { getState, updateState, resetState, getMyPortalAccess, normalizeRoleKey } from "./state/store.js";
import { escapeHtml } from "./utils/format-helpers.js";
import { mountPortalSections } from "./ui/portal-sections.js";

const BOOT_TIMEOUT_MS = 15000;
let isBootstrapped = false;

function ensureLoginModalMounted() {
  if (document.getElementById("modal-login")) return;
  const target = document.getElementById("modals-mount") || document.body;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div id="modal-login" class="hidden fixed inset-0 bg-slate-900/75 flex items-center justify-center p-4 z-50">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 sm:p-8 relative text-slate-900">
        <button type="button" id="btn-close-login" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-sm font-bold">✕</button>
        <div class="text-center mb-6">
          <span class="inline-block px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full mb-2">IFGF PALMERSTON NORTH</span>
          <h2 class="text-2xl font-bold text-slate-900">Member Sign In</h2>
          <p class="text-sm text-slate-500 mt-1">Access your personal ministry roster, availability &amp; profile</p>
        </div>
        <button type="button" id="btn-google-login" class="w-full flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl transition">
          <span>Sign in with Google</span>
        </button>
        <div class="relative my-6">
          <div class="absolute inset-0 flex items-center"><div class="w-full border-t border-slate-200"></div></div>
          <div class="relative flex justify-center text-xs uppercase"><span class="bg-white px-2 text-slate-400">Or passwordless email link</span></div>
        </div>
        <form id="form-magic-link" class="space-y-3">
          <input type="email" id="magic-email" required placeholder="your.email@example.com" class="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-slate-900" />
          <button type="submit" id="btn-magic-link" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold py-2.5 px-4 rounded-xl text-sm transition">Send Magic Sign-In Link</button>
        </form>
        <p id="magic-status" class="text-xs text-center text-emerald-700 mt-3 hidden"></p>
      </div>
    </div>
  `;
  while (wrap.firstElementChild) {
    target.appendChild(wrap.firstElementChild);
  }
}

function getEls() {
  return {
    loading: document.getElementById("screen-loading"),
    app: document.getElementById("screen-app"),
    modalLogin: document.getElementById("modal-login"),
    btnOpenLogin: document.getElementById("btn-open-login"),
    btnCloseLogin: document.getElementById("btn-close-login"),
    btnGoogleLogin: document.getElementById("btn-google-login"),
    formMagic: document.getElementById("form-magic-link"),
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
  document.getElementById("btn-reload-app")?.addEventListener("click", () => window.location.reload());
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
    btn.className = active
      ? "myportal-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold"
      : "myportal-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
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

  document.querySelectorAll(".admin-only-tab").forEach((el) => el.classList.toggle("hidden", !isAdminOrCoord));
  document.querySelectorAll(".roster-lead-tab").forEach((el) => el.classList.toggle("hidden", !(isAdminOrCoord || isDeptManager)));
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

  mountPortalSections("portal-panels-mount");
  ensureLoginModalMounted();
  const els = getEls();
  bindNavigationOnce();
  switchPrimaryTab(getState().activeTab);
  switchMyPortalSubtab(getState().activeMyPortalSubtab);

  els.btnOpenLogin?.addEventListener("click", () => els.modalLogin?.classList.remove("hidden"));
  els.btnCloseLogin?.addEventListener("click", () => els.modalLogin?.classList.add("hidden"));

  const bootTimer = window.setTimeout(() => {
    if (els.loading && !els.loading.classList.contains("hidden")) {
      console.warn("[main] Boot timeout reached while loading modules.");
      renderBootError("Startup timed out while loading modules.");
    }
  }, BOOT_TIMEOUT_MS);

  try {
    const authMod = await import("./auth.js");
    els.btnGoogleLogin?.addEventListener("click", () => authMod.loginWithGoogle?.());
    els.btnLogout?.addEventListener("click", () => authMod.logoutUser?.());
    els.formMagic?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("magic-email")?.value.trim() || "";
      const statusEl = document.getElementById("magic-status");
      const res = await authMod.sendMagicLink?.(email);
      if (statusEl && res) {
        statusEl.classList.remove("hidden");
        statusEl.textContent = res.success ? "Sign-in link sent! Check your email inbox." : `Error: ${res.message}`;
      }
    });

    authMod.observeAuthState?.(
      (profile) => {
        window.clearTimeout(bootTimer);
        updateState({ profile, isLoading: false });
        els.loading?.classList.add("hidden");
        els.app?.classList.remove("hidden");
        els.modalLogin?.classList.add("hidden");
        els.btnOpenLogin?.classList.add("hidden");
        els.headerUser?.classList.remove("hidden");
        if (els.userName) els.userName.textContent = profile.displayName || profile.email || "Member";
        if (els.userRole) els.userRole.textContent = normalizeRoleKey(profile.accessLevel || profile.role).toUpperCase();
        applyRoleVisibility(profile);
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
