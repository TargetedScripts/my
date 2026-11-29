// Nama Script: js/ui/auth-panel.js
// File Terkoneksi / Dipakai: Mengimpor dari js/services/auth-service.js dan js/state/store.js; dipanggil oleh js/main.js.
// Tujuan Script: Merender panel autentikasi dan status peran di #app-auth-panel serta mengikat event login/logout secara idempoten tanpa kueri database langsung.

import { loginWithEmail, logoutUser } from "../services/auth-service.js";
import { updateState } from "../state/store.js";

const MODULE_TAG = "[ui-auth-panel]";
let eventsBound = false;

function renderSignedInView(container, authState) {
  const emailText = authState.user?.email || "Signed-in member";
  const roleText = authState.role || "member";
  container.innerHTML = `
    <div class="auth-session-box">
      <p><strong>Signed in:</strong> ${emailText}</p>
      <p><strong>Role:</strong> ${roleText}</p>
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
      <form id="auth-email-form">
        <div>
          <label for="auth-email-input">Email</label><br />
          <input id="auth-email-input" name="email" type="email" required placeholder="name@example.com" />
        </div>
        <div>
          <label for="auth-password-input">Password</label><br />
          <input id="auth-password-input" name="password" type="password" required placeholder="Enter password" />
        </div>
        <button type="submit" id="auth-login-btn" class="ui-btn-primary">Sign In</button>
      </form>
    </div>
  `;
}

// Mengikat event lewat delegasi pada kontainer agar tidak menumpuk listener saat UI di-render ulang.
function bindAuthEvents(container) {
  if (eventsBound) return;
  eventsBound = true;

  container.addEventListener("submit", async (event) => {
    const form = event.target.closest("#auth-email-form");
    if (!form) return;
    event.preventDefault();

    const emailInput = form.querySelector("#auth-email-input");
    const passwordInput = form.querySelector("#auth-password-input");
    const email = emailInput ? emailInput.value : "";
    const password = passwordInput ? passwordInput.value : "";

    updateState({ ui: { loading: true }, auth: { error: null } });
    const result = await loginWithEmail(email, password);
    if (!result.ok) {
      console.warn(`${MODULE_TAG} Login attempt rejected:`, result.error);
      updateState({ ui: { loading: false }, auth: { error: result.error } });
    }
  });

  container.addEventListener("click", async (event) => {
    const logoutBtn = event.target.closest("#auth-logout-btn");
    if (!logoutBtn) return;

    updateState({ ui: { loading: true } });
    const result = await logoutUser();
    if (!result.ok) {
      console.error(`${MODULE_TAG} Logout failed:`, result.error);
      updateState({ ui: { loading: false }, auth: { error: result.error } });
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
