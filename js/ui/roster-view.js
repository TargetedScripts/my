// Nama Script: js/ui/roster-view.js
// File Terkoneksi / Dipakai: Mengimpor dari js/ui/roster-member-cards.js dan js/utils/format-utils.js; dipanggil oleh js/main.js.
// Tujuan Script: Merender tampilan roster pelayanan, kontrol kepala departemen, dan kartu anggota berbasis peran di UI berbahasa Inggris secara idempoten.

import { renderContactInterestsCard, renderUnavailableDatesCard } from "./roster-member-cards.js";
import { cleanText, formatCurrencyNZD, formatDateAuckland, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-roster-view]";
let eventsBound = false;
let latestContext = { state: null, data: null, handlers: {} };

function toIsoDateInput(rawDate = "") {
  const trimmed = String(rawDate || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const nzMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!nzMatch) return "";
  const [, day, month, year] = nzMatch;
  return `${year}-${month}-${day}`;
}

function renderUpcomingDuties(assignments, userUid) {
  const mine = (assignments || []).filter((a) => !userUid || a.memberUid === userUid || a.memberUid === "");
  const rows = (mine.length ? mine : assignments || []).map((item) => {
    const dateLbl = sanitizeText(item.serviceDateDisplay || formatDateAuckland(item.serviceDateIso) || "-");
    const allowanceText = item.allowanceDisplay
      ? sanitizeText(item.allowanceDisplay)
      : formatCurrencyNZD(item.allowanceAmount ?? item.allowance ?? 0);
    return `
      <tr>
        <td>${dateLbl}</td>
        <td>${sanitizeText(item.serviceName || "Sunday Service")}</td>
        <td>${sanitizeText(item.department || "General")}</td>
        <td>${sanitizeText(item.roleName || "Volunteer")}</td>
        <td>${sanitizeText(item.status || "Scheduled")}</td>
        <td>${allowanceText}</td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="6">No upcoming ministry duties found.</td></tr>`;

  return `
    <section class="roster-card" aria-label="My Upcoming Ministry Duties">
      <h3>My Upcoming Ministry Duties</h3>
      <div class="table-responsive">
        <table>
          <thead><tr><th>Date (dd/mm/yyyy)</th><th>Service</th><th>Department</th><th>Role</th><th>Status</th><th>Allowance</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderDeptHeadControl(assignments, departments, isDeptHead) {
  if (!isDeptHead) return "";
  const deptList = (departments || []).map((d) => sanitizeText(d.name)).filter(Boolean).join(", ") || "All Departments";
  const allRows = (assignments || []).map((a) => `
    <tr>
      <td>${sanitizeText(a.serviceDateDisplay || formatDateAuckland(a.serviceDateIso) || "-")}</td>
      <td>${sanitizeText(a.department || "General")}</td>
      <td>${sanitizeText(a.memberName || "Unassigned")}</td>
      <td>${sanitizeText(a.roleName || "Volunteer")}</td>
      <td>${sanitizeText(a.status || "Scheduled")}</td>
    </tr>
  `).join("") || `<tr><td colspan="5">No department roster entries available.</td></tr>`;

  return `
    <section class="roster-card roster-head-box" aria-label="Head of Dept — Department Roster Control">
      <h3>Head of Dept — Department Roster Control</h3>
      <p>Managed scope: <strong>${deptList}</strong></p>
      <div class="table-responsive">
        <table>
          <thead><tr><th>Date (dd/mm/yyyy)</th><th>Department</th><th>Volunteer</th><th>Role</th><th>Status</th></tr></thead>
          <tbody>${allRows}</tbody>
        </table>
      </div>
    </section>
  `;
}

// Delegasi event menjaga listener tetap idempoten saat tampilan di-render ulang.
function bindRosterEvents(container) {
  if (eventsBound) return;
  eventsBound = true;

  container.addEventListener("submit", async (event) => {
    const unavailForm = event.target.closest("#roster-unavail-form");
    if (unavailForm) {
      event.preventDefault();
      const rawDate = (unavailForm.querySelector("#roster-unavail-date")?.value || "").trim();
      const reason = cleanText(unavailForm.querySelector("#roster-unavail-reason")?.value) || "Unavailable";
      const isoDate = toIsoDateInput(rawDate);
      if (!isoDate) {
        console.warn(`${MODULE_TAG} Invalid unavailable date input:`, rawDate);
        return;
      }
      if (typeof latestContext.handlers.onAddUnavailable === "function") {
        const res = await latestContext.handlers.onAddUnavailable(isoDate, reason);
        if (!res?.ok) console.warn(`${MODULE_TAG} Add unavailable failed:`, res?.error);
      }
      return;
    }

    const contactForm = event.target.closest("#roster-contact-form");
    if (contactForm) {
      event.preventDefault();
      const docId = cleanText(contactForm.getAttribute("data-doc-id"));
      const phone = cleanText(contactForm.querySelector("#roster-phone-input")?.value);
      const interests = cleanText(contactForm.querySelector("#roster-interests-input")?.value);
      if (typeof latestContext.handlers.onSaveContactAndInterests === "function") {
        const res = await latestContext.handlers.onSaveContactAndInterests(docId, { phone, interests });
        if (!res?.ok) console.warn(`${MODULE_TAG} Save contact/interests failed:`, res?.error);
      }
    }
  });

  container.addEventListener("click", async (event) => {
    const removeBtn = event.target.closest(".roster-remove-unavail-btn");
    if (!removeBtn) return;
    const docId = cleanText(removeBtn.getAttribute("data-id"));
    if (!docId) return;
    if (typeof latestContext.handlers.onRemoveUnavailable === "function") {
      const res = await latestContext.handlers.onRemoveUnavailable(docId);
      if (!res?.ok) console.warn(`${MODULE_TAG} Remove unavailable failed:`, res?.error);
    }
  });
}

export function renderRosterView(stateSnapshot, rosterData = {}, handlers = {}) {
  const container = document.getElementById("app-view-container");
  if (!container) {
    console.warn(`${MODULE_TAG} #app-view-container not found.`);
    return;
  }

  latestContext = { state: stateSnapshot, data: rosterData, handlers };
  bindRosterEvents(container);

  const auth = stateSnapshot?.auth || {};
  if (!auth.user) {
    container.innerHTML = `<div class="roster-guest"><h2>Roster</h2><p>Please sign in to view your ministry roster and availability.</p></div>`;
    return;
  }

  const role = String(auth.role || "member").toLowerCase();
  const isDeptHead = ["dept_head", "leader", "admin", "super_admin"].includes(role);
  const dutiesHtml = renderUpcomingDuties(rosterData.assignments || [], auth.user.uid);
  const headHtml = renderDeptHeadControl(rosterData.assignments || [], rosterData.departments || [], isDeptHead);
  const sideBySideHtml = `
    <div class="roster-side-by-side">
      ${renderUnavailableDatesCard(rosterData.unavailability || [])}
      ${renderContactInterestsCard(rosterData.currentMember || { id: auth.user.uid, ...auth.profile })}
    </div>
  `;
  const sectionsHtml = isDeptHead
    ? `${headHtml}${dutiesHtml}${sideBySideHtml}`
    : `${dutiesHtml}${sideBySideHtml}`;

  container.innerHTML = `<div class="roster-module"><h2>Roster</h2>${sectionsHtml}</div>`;
}
