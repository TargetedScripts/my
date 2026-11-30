// Nama Script: js/ui/roster-view.js
// File Terkoneksi / Dipakai: Mengimpor dari js/utils/format-utils.js; dipanggil oleh js/main.js dengan callback dari js/services/roster-service.js dan js/services/disciples-service.js.
// Tujuan Script: Merender tampilan roster pelayanan, ketidaktersediaan volunteer, kontrol kepala departemen, dan kontak/minat berbasis peran di UI berbahasa Inggris secara idempoten.

import { formatDateAuckland, parseDisplayDateToIso, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-roster-view]";
let eventsBound = false;
let latestContext = { state: null, data: null, handlers: {} };

function renderUpcomingDuties(assignments, userUid) {
  const mine = (assignments || []).filter((a) => !userUid || a.memberUid === userUid || a.memberUid === "");
  const rows = (mine.length ? mine : assignments || []).map((item) => {
    const dateLbl = item.serviceDateDisplay || formatDateAuckland(item.serviceDateIso);
    return `
      <tr>
        <td>${dateLbl}</td>
        <td>${sanitizeText(item.serviceName)}</td>
        <td>${sanitizeText(item.department)}</td>
        <td>${sanitizeText(item.roleName)}</td>
        <td>${sanitizeText(item.status)}</td>
        <td>${sanitizeText(item.allowanceDisplay || "$0.00 NZD")}</td>
      </tr>
    `;
  }).join("");

  const bodyHtml = rows || `<tr><td colspan="6">No upcoming ministry duties found.</td></tr>`;
  return `
    <section class="roster-card" aria-label="My Upcoming Ministry Duties">
      <h3>My Upcoming Ministry Duties</h3>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Date (dd/mm/yyyy)</th>
              <th>Service</th>
              <th>Department</th>
              <th>Role</th>
              <th>Status</th>
              <th>Allowance</th>
            </tr>
          </thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderDeptHeadControl(assignments, departments, isDeptHead) {
  if (!isDeptHead) return "";
  const deptList = (departments || []).map((d) => sanitizeText(d.name)).join(", ") || "All Departments";
  const allRows = (assignments || []).map((a) => `
    <tr>
      <td>${a.serviceDateDisplay || formatDateAuckland(a.serviceDateIso)}</td>
      <td>${sanitizeText(a.department)}</td>
      <td>${sanitizeText(a.memberName)}</td>
      <td>${sanitizeText(a.roleName)}</td>
      <td>${sanitizeText(a.status)}</td>
    </tr>
  `).join("") || `<tr><td colspan="5">No department roster entries available.</td></tr>`;

  return `
    <section class="roster-card roster-head-box" aria-label="Head of Dept — Department Roster Control">
      <h3>Head of Dept — Department Roster Control</h3>
      <p>Managed scope: <strong>${deptList}</strong></p>
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Date (dd/mm/yyyy)</th>
              <th>Department</th>
              <th>Volunteer</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${allRows}</tbody>
        </table>
      </div>
    </section>
  `;
}

function renderUnavailableDatesCard(unavailability) {
  const listItems = (unavailability || []).map((u) => {
    const lbl = u.dateDisplay || formatDateAuckland(u.dateIso);
    return `
      <li>
        <span><strong>${lbl}</strong> — ${sanitizeText(u.reason)}</span>
        <button type="button" class="ui-btn-secondary roster-remove-unavail-btn" data-id="${sanitizeText(u.id)}">Remove</button>
      </li>
    `;
  }).join("") || `<li>No unavailable dates recorded.</li>`;

  return `
    <section class="roster-card" aria-label="My Unavailable Dates">
      <h3>My Unavailable Dates</h3>
      <form id="roster-unavail-form">
        <label for="roster-unavail-date">Date (dd/mm/yyyy)</label><br />
        <input id="roster-unavail-date" name="date" type="text" required placeholder="dd/mm/yyyy" />
        <label for="roster-unavail-reason">Reason</label><br />
        <input id="roster-unavail-reason" name="reason" type="text" placeholder="e.g. Travel, Shift" />
        <button type="submit" class="ui-btn-primary">Add Date</button>
      </form>
      <ul class="roster-unavail-list">${listItems}</ul>
    </section>
  `;
}

function renderContactInterestsCard(member) {
  const phoneVal = sanitizeText(member?.phone || "");
  const interestsVal = sanitizeText(member?.interests || "");
  const docId = sanitizeText(member?.id || member?.uid || "");
  return `
    <section class="roster-card" aria-label="Update My Contact & Interests">
      <h3>Update My Contact &amp; Interests</h3>
      <form id="roster-contact-form" data-doc-id="${docId}">
        <label for="roster-phone-input">Phone Number</label><br />
        <input id="roster-phone-input" name="phone" type="text" value="${phoneVal}" placeholder="+64 21 000 0000" />
        <label for="roster-interests-input">Ministry &amp; Serving Interests</label><br />
        <input id="roster-interests-input" name="interests" type="text" value="${interestsVal}" placeholder="e.g. Hospitality, Media" />
        <button type="submit" class="ui-btn-primary">Save Changes</button>
      </form>
    </section>
  `;
}

// Mengikat event lewat delegasi agar tetap idempoten saat tampilan di-render ulang.
function bindRosterEvents(container) {
  if (eventsBound) return;
  eventsBound = true;

  container.addEventListener("submit", async (event) => {
    const unavailForm = event.target.closest("#roster-unavail-form");
    if (unavailForm) {
      event.preventDefault();
      const rawDate = unavailForm.querySelector("#roster-unavail-date")?.value || "";
      const reason = unavailForm.querySelector("#roster-unavail-reason")?.value || "Unavailable";
      const isoDate = parseDisplayDateToIso(rawDate) || rawDate.trim();
      if (typeof latestContext.handlers.onAddUnavailable === "function") {
        const res = await latestContext.handlers.onAddUnavailable(isoDate, reason);
        if (!res?.ok) console.warn(`${MODULE_TAG} Add unavailable failed:`, res?.error);
      }
      return;
    }

    const contactForm = event.target.closest("#roster-contact-form");
    if (contactForm) {
      event.preventDefault();
      const docId = contactForm.getAttribute("data-doc-id") || "";
      const phone = contactForm.querySelector("#roster-phone-input")?.value || "";
      const interests = contactForm.querySelector("#roster-interests-input")?.value || "";
      if (typeof latestContext.handlers.onSaveContactAndInterests === "function") {
        const res = await latestContext.handlers.onSaveContactAndInterests(docId, { phone, interests });
        if (!res?.ok) console.warn(`${MODULE_TAG} Save contact/interests failed:`, res?.error);
      }
    }
  });

  container.addEventListener("click", async (event) => {
    const removeBtn = event.target.closest(".roster-remove-unavail-btn");
    if (!removeBtn) return;
    const docId = removeBtn.getAttribute("data-id") || "";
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

  const role = (auth.role || "member").toLowerCase();
  const isDeptHead = ["dept_head", "leader", "admin", "super_admin"].includes(role);
  const isRegularMember = !isDeptHead;
  const dutiesHtml = renderUpcomingDuties(rosterData.assignments || [], auth.user.uid);
  const headHtml = renderDeptHeadControl(rosterData.assignments || [], rosterData.departments || [], isDeptHead);
  const sideBySideHtml = `
    <div class="roster-side-by-side" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:1rem;">
      ${renderUnavailableDatesCard(rosterData.unavailability || [])}
      ${renderContactInterestsCard(rosterData.currentMember || { id: auth.user.uid, ...auth.profile })}
    </div>
  `;

  // Urutan seksi mengikuti peran: Head di atas diikuti Duties, non-head menempatkan Duties terlebih dahulu, dan regular member menyandingkan Unavailable Dates + Contact/Interests.
  const sectionsHtml = isDeptHead
    ? `${headHtml}${dutiesHtml}${sideBySideHtml}`
    : isRegularMember
      ? `${sideBySideHtml}${dutiesHtml}`
      : `${dutiesHtml}${sideBySideHtml}`;

  container.innerHTML = `<div class="roster-module"><h2>Roster</h2>${sectionsHtml}</div>`;
}
