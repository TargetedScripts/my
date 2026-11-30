// Nama Script: js/ui/roster-member-cards.js
// File Terkoneksi / Dipakai: Mengimpor dari js/utils/format-utils.js; diimpor oleh js/ui/roster-view.js.
// Tujuan Script: Merender kartu My Unavailable Dates dan Update My Contact & Interests di UI berbahasa Inggris tanpa kueri database langsung.

import { cleanText, formatDateAuckland, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-roster-member-cards]";

export function renderUnavailableDatesCard(unavailability) {
  const listItems = (unavailability || []).map((u) => {
    const lbl = sanitizeText(u.dateDisplay || formatDateAuckland(u.dateIso) || "-");
    const reasonText = sanitizeText(cleanText(u.reason || "Unavailable"));
    const itemId = sanitizeText(cleanText(u.id || ""));
    return `
      <li>
        <span><strong>${lbl}</strong> — ${reasonText}</span>
        <button type="button" class="ui-btn-secondary roster-remove-unavail-btn" data-id="${itemId}">Remove</button>
      </li>
    `;
  }).join("") || `<li>No unavailable dates recorded.</li>`;

  if (!Array.isArray(unavailability)) {
    console.warn(`${MODULE_TAG} Expected array for unavailability, received fallback empty list.`);
  }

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

export function renderContactInterestsCard(member) {
  const phoneVal = sanitizeText(cleanText(member?.phone || ""));
  const interestsVal = sanitizeText(cleanText(member?.interests || ""));
  const docId = sanitizeText(cleanText(member?.id || member?.uid || ""));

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
