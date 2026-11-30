// Nama Script: js/ui/disciples-view.js
// File Terkoneksi / Dipakai: Mengimpor dari js/state/store.js dan js/utils/format-utils.js; dipanggil oleh js/main.js dengan callback dari js/services/disciples-service.js.
// Tujuan Script: Merender daftar disciples dan form Update My Contact & Interests berbasis peran di UI berbahasa Inggris secara idempoten tanpa kueri database langsung.

import { updateState } from "../state/store.js";
import { cleanText, formatDateAuckland, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-disciples-view]";
let eventsBound = false;
let activeSaveHandler = null;
let latestContext = {
  stateSnapshot: null,
  disciplesData: { items: [], currentMember: null },
  notice: "",
  isError: false
};

function renderContactForm(currentMember, statusMessage = "", isError = false) {
  const member = currentMember || {};
  const phoneVal = sanitizeText(cleanText(member.phone || ""));
  const interestsVal = sanitizeText(cleanText(member.interests || ""));
  const recordId = sanitizeText(cleanText(member.id || member.uid || ""));
  const safeNotice = sanitizeText(cleanText(statusMessage));

  const noticeHtml = safeNotice
    ? `<div class="${isError ? "ui-error-banner" : "ui-status-note"}" role="${isError ? "alert" : "status"}">${safeNotice}</div>`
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
      const joinedDisplay = sanitizeText(item.joinedDateDisplay || formatDateAuckland(item.joinedIsoDate) || "-");
      const statusBadge = item.active === false ? "Archived" : "Active";
      const deptText = Array.isArray(item.departments) && item.departments.length > 0
        ? item.departments.map((d) => sanitizeText(d)).join(", ")
        : "-";
      return `
        <tr>
          <td>${sanitizeText(item.fullName || "Unnamed Member")}</td>
          <td>${sanitizeText(item.role || "member")}</td>
          <td>${deptText}</td>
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

function paintView(container) {
  const { stateSnapshot, disciplesData, notice, isError } = latestContext;
  const authState = stateSnapshot?.auth || {};
  const isSignedIn = Boolean(authState.user);
  const role = String(authState.role || "guest").toLowerCase();
  const canViewDirectory =
    isSignedIn && ["admin", "super_admin", "leader", "dept_head", "coordinator", "member"].includes(role);

  if (!isSignedIn) {
    container.innerHTML = `
      <div class="disciples-guest-box">
        <h2>Disciples</h2>
        <p>Please sign in above to view disciples records and update your contact &amp; interests.</p>
      </div>
    `;
    return;
  }

  const items = Array.isArray(disciplesData?.items) ? disciplesData.items : [];
  const currentMember = disciplesData?.currentMember || {
    id: authState.user.uid,
    phone: authState.profile?.phone || "",
    interests: authState.profile?.interests || ""
  };

  container.innerHTML = `
    <div class="disciples-module">
      <h2>Disciples</h2>
      ${renderContactForm(currentMember, notice, isError)}
      <section class="disciples-directory-card" aria-label="Disciples Directory">
        <h3>Directory</h3>
        ${renderDisciplesTable(items, canViewDirectory)}
      </section>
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

    const docId = cleanText(form.getAttribute("data-doc-id") || "");
    const phoneInput = form.querySelector("#disciple-phone-input");
    const interestsInput = form.querySelector("#disciple-interests-input");
    const payload = {
      phone: cleanText(phoneInput ? phoneInput.value : ""),
      interests: cleanText(interestsInput ? interestsInput.value : "")
    };

    updateState({ ui: { loading: true } });
    const result = await activeSaveHandler(docId, payload);
    updateState({ ui: { loading: false } });

    if (!result || !result.ok) {
      const errMsg = result?.error || "Failed to save contact & interests.";
      console.error(`${MODULE_TAG} Save failed:`, errMsg);
      latestContext = {
        ...latestContext,
        disciplesData: {
          ...latestContext.disciplesData,
          currentMember: { ...(latestContext.disciplesData?.currentMember || {}), id: docId, ...payload }
        },
        notice: errMsg,
        isError: true
      };
      paintView(container);
      return;
    }

    latestContext = {
      ...latestContext,
      disciplesData: {
        ...latestContext.disciplesData,
        currentMember: { ...(latestContext.disciplesData?.currentMember || {}), id: docId, ...payload }
      },
      notice: "Contact & interests updated.",
      isError: false
    };
    paintView(container);
  });
}

export function renderDisciplesView(stateSnapshot, disciplesData = {}, options = {}) {
  const container = document.getElementById("app-view-container");
  if (!container) {
    console.warn(`${MODULE_TAG} #app-view-container not found.`);
    return;
  }

  if (typeof options.onSaveContactAndInterests === "function") {
    activeSaveHandler = options.onSaveContactAndInterests;
  }

  latestContext = {
    stateSnapshot,
    disciplesData: {
      items: Array.isArray(disciplesData.items) ? disciplesData.items : [],
      currentMember: disciplesData.currentMember || null
    },
    notice: options.notice || "",
    isError: Boolean(options.isError)
  };

  bindDisciplesEvents(container);
  paintView(container);
}
