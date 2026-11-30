/**
 * Nama Script: js/main.js
 * File Terkoneksi / Dipakai: index.html, js/ui/portal-sections.js, js/ui/public-portal-fallback.js, js/ui/public-portal-view.js, js/auth.js
 * Tujuan Script: Entry point utama MyIFGFPalmy di bawah 200 baris aktif untuk me-mount panel & modal, merender Church Portal, serta menghubungkan auth.
 */

import { renderFallbackChurchPortal } from "./ui/public-portal-fallback.js";

const BOOT_TIMEOUT_MS = 15000;
let isBootstrapped = false;
let currentProfile = null;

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
    navMyPortal: document.getElementById("nav-my-portal")
  };
}

function switchPrimaryTab(tabName) {
  const targetTab = tabName || "public";
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === targetTab);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    const isMatch = panel.id === `panel-${targetTab}`;
    panel.classList.toggle("hidden", !isMatch);
    panel.style.display = isMatch ? "block" : "none";
  });
}

function bindNavigationOnce() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    if (btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.addEventListener("click", () => switchPrimaryTab(btn.dataset.tab));
  });
}

async function bindAuthFlow(els, bootTimer) {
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
        currentProfile = profile;
        els.modalLogin?.classList.add("hidden");
        els.btnOpenLogin?.classList.add("hidden");
        els.headerUser?.classList.remove("hidden");
        els.navMyPortal?.classList.remove("hidden");
        const role = String(profile?.accessLevel || profile?.role || "member").toUpperCase();
        if (els.userName) els.userName.textContent = profile?.displayName || profile?.email || "Member";
        if (els.userRole) els.userRole.textContent = role;
      },
      () => {
        window.clearTimeout(bootTimer);
        currentProfile = null;
        els.btnOpenLogin?.classList.remove("hidden");
        els.headerUser?.classList.add("hidden");
        els.navMyPortal?.classList.add("hidden");
        switchPrimaryTab("public");
      }
    );
  } catch (err) {
    window.clearTimeout(bootTimer);
    console.warn("[main] auth module not yet ready:", err);
  }
}

async function initApp() {
  if (isBootstrapped) return;
  isBootstrapped = true;

  try {
    const portalMod = await import("./ui/portal-sections.js");
    portalMod.mountPortalSections?.("portal-panels-mount");
  } catch (err) {
    console.warn("[main] portal-sections module not yet available:", err);
  }

  ensureLoginModalMounted();
  const els = getEls();
  els.loading?.classList.add("hidden");
  els.app?.classList.remove("hidden");

  bindNavigationOnce();
  switchPrimaryTab("public");
  renderFallbackChurchPortal();

  try {
    const publicView = await import("./ui/public-portal-view.js");
    await publicView.renderPublicPortal?.();
  } catch (err) {
    console.warn("[main] public-portal-view fallback active:", err);
  }

  els.btnOpenLogin?.addEventListener("click", () => els.modalLogin?.classList.remove("hidden"));
  els.btnCloseLogin?.addEventListener("click", () => els.modalLogin?.classList.add("hidden"));

  const bootTimer = window.setTimeout(() => {
    els.loading?.classList.add("hidden");
    els.app?.classList.remove("hidden");
  }, BOOT_TIMEOUT_MS);

  await bindAuthFlow(els, bootTimer);
}

initApp();
