// Nama Script: js/ui/disciples-view.js
// File Terkoneksi / Dipakai: Mengimpor dari js/state/store.js dan js/utils/format-utils.js; dipanggil oleh js/main.js dengan callback dari js/services/disciples-service.js.
// Tujuan Script: Merender daftar disciples dan form Update My Contact & Interests berbasis peran di UI berbahasa Inggris secara idempoten tanpa kueri database langsung.

import { updateState } from "../state/store.js";
import { formatDateAuckland, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-disciples-view]";
let eventsBound = false;
let activeSaveHandler = null;

function renderContactForm(currentMember, statusMessage = "", isError = false) {
  const member = currentMember || {};
  const phoneVal = sanitizeText(member.phone || "");
  const interestsVal = sanitizeText(member.interests || "");
  const recordId = sanitizeText(member.id || member.uid || "");

  const noticeHtml = statusMessage
    ? `<div class="${isError ? "ui-error-banner" : "ui-status-note"}" role="${isError ? "alert" : "status"}">${statusMessage}</div>`
    : "";

  return `
    <section class="disciples-contact-card" aria-label="Update My Contact & Interests">
      <h3>Update My Contact &amp; Interests</h3>
      ${noticeHtml}
      <form id="disciples-contact-form" data-doc-id="${recordId}">
        <div>
          <label for="disciple-phone-input">Phone Number</label><br />
          <input id="disciple-phone-input" name="phone" type="text" value="${phoneVal}" placeholder="e.g. +64 21 000 0000" />
        </div>
        <div>
          <label for="disciple-interests-input">Ministry &amp; Serving Interests</label><br />
          <input id="disciple-interests-input" name="interests" type="text" value="${interestsVal}" placeholder="e.g. Hospitality, Media, Worship" />
        </div>
        <button type="submit" id="disciple-save-btn" class="ui-btn-primary">Save Contact &amp; Interests</button>
      </form>
    </section>
  `;
}

function renderDisciplesTable(items, canViewDirectory) {
  if (!canViewDirectory) {
    return `<p>Sign in with a member or leader account to view the full disciples directory.</p>`;
  }
  if (!Array.isArray(items) || items.length === 0) {
    return `<p>No disciple records found.</p>`;
  }

  const rowsHtml = items
    .map((item) => {
      const joinedDisplay = item.joinedDateDisplay || formatDateAuckland(item.joinedIsoDate);
      const statusBadge = item.active === false ? "Archived" : "Active";
      const deptText = Array.isArray(item.departments) && item.departments.length > 0
        ? item.departments.join(", ")
        : "-";
      return `
        <tr>
          <td>${sanitizeText(item.fullName)}</td>
          <td>${sanitizeText(item.role || "member")}</td>
          <td>${sanitizeText(deptText)}</td>
          <td>${joinedDisplay}</td>
          <td>${statusBadge}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <div class="table-responsive">
      <table class="disciples-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Departments</th>
            <th>Joined (dd/mm/yyyy)</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

// Mengikat event submit secara idempoten melalui delegasi pada kontainer utama.
function bindDisciplesEvents(container) {
  if (eventsBound) return;
  eventsBound = true;

  container.addEventListener("submit", async (event) => {
    const form = event.target.closest("#disciples-contact-form");
    if (!form) return;
    event.preventDefault();

    if (typeof activeSaveHandler !== "function") {
      console.warn(`${MODULE_TAG} No save handler provided for Update My Contact & Interests.`);
      return;
    }

    const docId = sanitizeText(form.getAttribute("data-doc-id") || "");
    const phoneInput = form.querySelector("#disciple-phone-input");
    const interestsInput = form.querySelector("#disciple-interests-input");
    const payload = {
      phone: phoneInput ? phoneInput.value : "",
      interests: interestsInput ? interestsInput.value : ""
    };

    updateState({ ui: { loading: true } });
    const result = await activeSaveHandler(docId, payload);
    updateState({ ui: { loading: false } });

    if (!result || !result.ok) {
      const errMsg = result?.error || "Failed to save contact & interests.";
      console.error(`${MODULE_TAG} Save failed:`, errMsg);
      renderDisciplesView(
        window.__myifgfStateSnapshot || { auth: { user: { uid: docId } }, role: "member" },
        { items: window.__myifgfDisciplesCache || [], currentMember: { id: docId, ...payload } },
        { onSaveContactAndInterests: activeSaveHandler, notice: errMsg, isError: true }
      );
      return;
    }

    renderDisciplesView(
      window.__myifgfStateSnapshot || { auth: { user: { uid: docId } }, role: "member" },
      { items: window.__myifgfDisciplesCache || [], currentMember: { id: docId, ...payload } },
      { onSaveContactAndInterests: activeSaveHandler, notice: "Contact & interests updated.", isError: false }
    );
  });
}

export function renderDisciplesView(stateSnapshot, disciplesData = {}, options = {}) {
  const container = document.getElementById("app-view-container");
  if (!container) {
    console.warn(`${MODULE_TAG} #app-view-container not found.`);
    return;
  }

  activeSaveHandler = options.onSaveContactAndInterests || activeSaveHandler;
  bindDisciplesEvents(container);

  const authState = stateSnapshot?.auth || {};
  const isSignedIn = Boolean(authState.user);
  const role = (authState.role || "guest").toLowerCase();
  const canViewDirectory = isSignedIn && ["admin", "super_admin", "leader", "dept_head", "coordinator", "member"].includes(role);

  if (!isSignedIn) {
    container.innerHTML = `
      <div class="disciples-guest-box">
        <h2>Disciples</h2>
        <p>Please sign in above to view disciples records and update your contact &amp; interests.</p>
      </div>
    `;
    return;
  }

  const items = Array.isArray(disciplesData.items) ? disciplesData.items : [];
  const currentMember = disciplesData.currentMember || {
    id: authState.user.uid,
    phone: authState.profile?.phone || "",
    interests: authState.profile?.interests || ""
  };

  container.innerHTML = `
    <div class="disciples-module">
      <h2>Disciples</h2>
      ${renderContactForm(currentMember, options.notice || "", Boolean(options.isError))}
      <section class="disciples-directory-card" aria-label="Disciples Directory">
        <h3>Directory</h3>
        ${renderDisciplesTable(items, canViewDirectory)}
      </section>
    </div>
  `;
}
