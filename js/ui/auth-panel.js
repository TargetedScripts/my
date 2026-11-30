// Nama Script: js/ui/auth-panel.js
// File Terkoneksi / Dipakai: Mengimpor dari js/services/auth-service.js, js/state/store.js, dan js/utils/format-utils.js; dipanggil oleh js/main.js.
// Tujuan Script: Merender panel autentikasi (Email/Password dan Google Sign-In) serta status peran di #app-auth-panel secara idempoten tanpa kueri database langsung.

import { loginWithEmail, loginWithGoogle, logoutUser } from "../services/auth-service.js";
import { updateState } from "../state/store.js";
import { cleanText, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-auth-panel]";
let eventsBound = false;
let authBusy = false;

function renderSignedInView(container, authState) {
  const emailText = sanitizeText(cleanText(authState.user?.email || "Signed-in member"));
  const roleText = sanitizeText(cleanText(authState.role || "member").toUpperCase());
  container.innerHTML = `
    <div class="auth-session-box">
      <p><strong>Signed in:</strong> ${emailText} • <strong>Role:</strong> ${roleText}</p>
      <button type="button" id="auth-logout-btn" class="ui-btn-secondary" ${authBusy ? "disabled" : ""}>Sign Out</button>
    </div>
  `;
}

function renderSignedOutView(container, authState) {
  const cleanErr = cleanText(authState.error || "");
  const errorMarkup = cleanErr
    ? `<div class="ui-error-banner" role="alert">${sanitizeText(cleanErr)}</div>`
    : "";

  container.innerHTML = `
    <div class="auth-login-box">
      <h2>Portal Sign In</h2>
      ${errorMarkup}
      <p>
        <button type="button" id="auth-google-btn" class="ui-btn-primary" ${authBusy ? "disabled" : ""}>
          ${authBusy ? "Signing in..." : "Continue with Google"}
        </button>
      </p>
      <form id="auth-email-form">
        <div>
          <label for="auth-email-input">Email</label><br />
          <input id="auth-email-input" name="email" type="email" required placeholder="name@example.com" ${authBusy ? "disabled" : ""} />
        </div>
        <div>
          <label for="auth-password-input">Password</label><br />
          <input id="auth-password-input" name="password" type="password" required placeholder="Enter password" ${authBusy ? "disabled" : ""} />
        </div>
        <button type="submit" id="auth-login-btn" class="ui-btn-secondary" ${authBusy ? "disabled" : ""}>
          ${authBusy ? "Please wait..." : "Sign In with Email"}
        </button>
      </form>
    </div>
  `;
}

function bindAuthEvents(container) {
  if (eventsBound) return;
  eventsBound = true;

  container.addEventListener("submit", async (event) => {
    const form = event.target.closest("#auth-email-form");
    if (!form || authBusy) return;
    event.preventDefault();

    const email = cleanText(form.querySelector("#auth-email-input")?.value || "");
    const password = form.querySelector("#auth-password-input")?.value || "";

    authBusy = true;
    updateState({ ui: { loading: true }, auth: { error: null } });
    try {
      const result = await loginWithEmail(email, password);
      if (!result?.ok) {
        updateState({ ui: { loading: false }, auth: { error: result?.error || "Unable to sign in with email." } });
      }
    } catch (err) {
      console.error(`${MODULE_TAG} Email login error:`, err);
      updateState({ ui: { loading: false }, auth: { error: "Unexpected error during email sign in." } });
    } finally {
      authBusy = false;
    }
  });

  container.addEventListener("click", async (event) => {
    if (event.target.closest("#auth-google-btn")) {
      if (authBusy) return;
      authBusy = true;
      updateState({ ui: { loading: true }, auth: { error: null } });
      try {
        const result = await loginWithGoogle();
        if (!result?.ok) {
          updateState({ ui: { loading: false }, auth: { error: result?.error || "Unable to sign in with Google." } });
        }
      } catch (err) {
        console.error(`${MODULE_TAG} Google sign-in error:`, err);
        updateState({ ui: { loading: false }, auth: { error: "Unexpected error during Google sign in." } });
      } finally {
        authBusy = false;
      }
      return;
    }

    if (event.target.closest("#auth-logout-btn")) {
      if (authBusy) return;
      authBusy = true;
      updateState({ ui: { loading: true } });
      try {
        const result = await logoutUser();
        if (!result?.ok) {
          updateState({ ui: { loading: false }, auth: { error: result?.error || "Unable to sign out." } });
        }
      } catch (err) {
        console.error(`${MODULE_TAG} Sign-out error:`, err);
        updateState({ ui: { loading: false }, auth: { error: "Unexpected error during sign out." } });
      } finally {
        authBusy = false;
      }
    }
  });
}

export function renderAuthPanel(stateSnapshot) {
  const container = document.getElementById("app-auth-panel");
  if (!container) {
    console.warn(`${MODULE_TAG} #app-auth-panel container not found.`);
    return;
  }

  bindAuthEvents(container);

  const authState = stateSnapshot?.auth || { initialized: false, user: null, role: "guest", error: null };
  if (!authState.initialized) {
    container.innerHTML = `<p>Checking authentication session...</p>`;
    return;
  }

  if (authState.user) {
    renderSignedInView(container, authState);
  } else {
    renderSignedOutView(container, authState);
  }
}
