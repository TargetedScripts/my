// Nama Script: js/ui/auth-panel.js
// File Terkoneksi / Dipakai: Mengimpor dari js/services/auth-service.js dan js/state/store.js; dipanggil oleh js/main.js.
// Tujuan Script: Merender panel autentikasi (Email/Password dan Google Sign-In) serta status peran di #app-auth-panel secara idempoten tanpa kueri database langsung.

import { loginWithEmail, loginWithGoogle, logoutUser } from "../services/auth-service.js";
import { updateState } from "../state/store.js";

const MODULE_TAG = "[ui-auth-panel]";
let eventsBound = false;

function renderSignedInView(container, authState) {
  const emailText = authState.user?.email || "Signed-in member";
  const roleText = authState.role || "member";
  container.innerHTML = `
    <div class="auth-session-box">
      <p><strong>Signed in:</strong> ${emailText} • <strong>Role:</strong> ${roleText}</p>
      <button type="button" id="auth-logout-btn" class="ui-btn-secondary">Sign Out</button>
    </div>
  `;
}

function renderSignedOutView(container, authState) {
  const errorMarkup = authState.error
    ? `<div class="ui-error-banner" role="alert">${authState.error}</div>`
    : "";

  container.innerHTML = `
    <div class="auth-login-box">
      <h2>Portal Sign In</h2>
      ${errorMarkup}
      <p><button type="button" id="auth-google-btn" class="ui-btn-primary">Continue with Google</button></p>
      <form id="auth-email-form">
        <div>
          <label for="auth-email-input">Email</label><br />
          <input id="auth-email-input" name="email" type="email" required placeholder="name@example.com" />
        </div>
        <div>
          <label for="auth-password-input">Password</label><br />
          <input id="auth-password-input" name="password" type="password" required placeholder="Enter password" />
        </div>
        <button type="submit" id="auth-login-btn" class="ui-btn-secondary">Sign In with Email</button>
      </form>
    </div>
  `;
}

function bindAuthEvents(container) {
  if (eventsBound) return;
  eventsBound = true;

  container.addEventListener("submit", async (event) => {
    const form = event.target.closest("#auth-email-form");
    if (!form) return;
    event.preventDefault();

    const email = form.querySelector("#auth-email-input")?.value || "";
    const password = form.querySelector("#auth-password-input")?.value || "";

    updateState({ ui: { loading: true }, auth: { error: null } });
    const result = await loginWithEmail(email, password);
    if (!result.ok) {
      updateState({ ui: { loading: false }, auth: { error: result.error } });
    }
  });

  container.addEventListener("click", async (event) => {
    if (event.target.closest("#auth-google-btn")) {
      updateState({ ui: { loading: true }, auth: { error: null } });
      const result = await loginWithGoogle();
      if (!result.ok) {
        updateState({ ui: { loading: false }, auth: { error: result.error } });
      }
      return;
    }

    if (event.target.closest("#auth-logout-btn")) {
      updateState({ ui: { loading: true } });
      const result = await logoutUser();
      if (!result.ok) {
        updateState({ ui: { loading: false }, auth: { error: result.error } });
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
