/**
 * Nama Script: js/main.js
 * File Terkoneksi / Dipakai: index.html, js/ui/header-nav.js, js/ui/media-services-bridge.js, js/ui/portal-sections.js, js/ui/public-portal-fallback.js, js/ui-portal.js, js/auth.js, js/ui/self-register-disciple.js
 * Tujuan Script: Entry point utama MyIFGFPalmy (< 200 baris aktif) yang menginisialisasi portal publik, autentikasi, self-registration disciple baru, serta bridge sub-tab Media & Services.
 */

import { renderFallbackChurchPortal } from "./ui/public-portal-fallback.js";
import { bindThreeTabNavigation, enforceThreeTabHeader, switchPrimaryTab } from "./ui/header-nav.js";
import { bindMediaServicesTabBridge } from "./ui/media-services-bridge.js";
import { openSelfRegisterDiscipleModal, hideSelfRegisterDiscipleModal } from "./ui/self-register-disciple.js";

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
    magicStatus: document.getElementById("magic-status")
  };
}

function showLookupPermissionBanner(els, code) {
  els.modalLogin?.classList.remove("hidden");
  if (!els.magicStatus) return;
  els.magicStatus.classList.remove("hidden", "text-emerald-700");
  els.magicStatus.classList.add("text-red-600");
  els.magicStatus.textContent = code === "permission-denied"
    ? "Access to member records is restricted by Firestore security permissions. Please contact an administrator."
    : "Unable to verify your member record right now. Please try again shortly.";
}

async function loadPortalFeed(portalMod, initMemberFn) {
  try {
    if (typeof portalMod?.initPublicPortal === "function") {
      await portalMod.initPublicPortal();
    }
    if (initMemberFn && portalMod?.initMemberSelfService) {
      await portalMod.initMemberSelfService(initMemberFn);
    }
  } catch (err) {
    console.error("[main] Failed to initialize portal feed:", err);
    renderFallbackChurchPortal(`Error: ${err?.message || "Failed to load Church Portal data."}`);
  }
}

async function applySignedInProfile(els, portalMod, authMod, profile) {
  els.modalLogin?.classList.add("hidden");
  els.btnOpenLogin?.classList.add("hidden");
  els.headerUser?.classList.remove("hidden");
  els.navMyPortal?.classList.remove("hidden");

  const role = String(profile?.accessLevel || profile?.role || "member").toUpperCase();
  if (els.userName) els.userName.textContent = profile?.displayName || profile?.email || "Member";
  if (els.userRole) els.userRole.textContent = role;

  if (profile?.lookupError) {
    hideSelfRegisterDiscipleModal();
    showLookupPermissionBanner(els, profile.lookupError);
    return;
  }

  if (profile && profile.isRegistered === false) {
    openSelfRegisterDiscipleModal(
      profile,
      async () => {
        const refreshed = await authMod.buildUserProfile?.({
          uid: profile.uid,
          email: profile.email,
          displayName: profile.authDisplayName || profile.displayName
        });
        await applySignedInProfile(els, portalMod, authMod, refreshed || { ...profile, isRegistered: true });
      },
      async () => {
        await authMod.logoutUser?.();
      }
    );
    return;
  }

  hideSelfRegisterDiscipleModal();
  enforceThreeTabHeader();
  await loadPortalFeed(portalMod, profile);
}

async function bindAuthFlow(els, portalMod, bootTimer) {
  try {
    const authMod = await import("./auth.js");
    els.btnGoogleLogin?.addEventListener("click", () => authMod.loginWithGoogle?.());
    els.btnLogout?.addEventListener("click", () => authMod.logoutUser?.());
    els.formMagic?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("magic-email")?.value.trim() || "";
      const res = await authMod.sendMagicLink?.(email);
      if (els.magicStatus && res) {
        els.magicStatus.classList.remove("hidden");
        els.magicStatus.textContent = res.success ? "Sign-in link sent! Check your email inbox." : `Error: ${res.message}`;
      }
    });

    authMod.observeAuthState?.(
      async (profile) => {
        window.clearTimeout(bootTimer);
        await applySignedInProfile(els, portalMod, authMod, profile);
      },
      async () => {
        window.clearTimeout(bootTimer);
        hideSelfRegisterDiscipleModal();
        els.btnOpenLogin?.classList.remove("hidden");
        els.headerUser?.classList.add("hidden");
        els.navMyPortal?.classList.add("hidden");
        switchPrimaryTab("public");
        enforceThreeTabHeader();
        await loadPortalFeed(portalMod, null);
      }
    );
  } catch (err) {
    window.clearTimeout(bootTimer);
    console.error("[main] Failed to bind auth module:", err);
    renderFallbackChurchPortal(`Error: ${err?.message || "Authentication module failed to load."}`);
  }
}

async function initApp() {
  if (isBootstrapped) return;
  isBootstrapped = true;

  let portalMod = null;
  try {
    const sectionsMod = await import("./ui/portal-sections.js");
    sectionsMod.mountPortalSections?.("portal-panels-mount");
  } catch (err) {
    console.warn("[main] portal-sections module not available:", err);
  }

  try {
    portalMod = await import("./ui-portal.js");
  } catch (err) {
    console.warn("[main] ui-portal module failed to load:", err);
  }

  ensureLoginModalMounted();
  const els = getEls();
  els.loading?.classList.add("hidden");
  els.app?.classList.remove("hidden");

  bindThreeTabNavigation();
  bindMediaServicesTabBridge();
  switchPrimaryTab("public");
  await loadPortalFeed(portalMod, null);

  els.btnOpenLogin?.addEventListener("click", () => els.modalLogin?.classList.remove("hidden"));
  els.btnCloseLogin?.addEventListener("click", () => els.modalLogin?.classList.add("hidden"));

  const bootTimer = window.setTimeout(() => {
    els.loading?.classList.add("hidden");
    els.app?.classList.remove("hidden");
  }, BOOT_TIMEOUT_MS);

  await bindAuthFlow(els, portalMod, bootTimer);
}

initApp();
