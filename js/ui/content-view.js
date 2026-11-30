/*
Nama Script: js/ui/content-view.js
File Terkoneksi / Dipakai: Mengimpor dari js/utils/format-utils.js; dipanggil oleh js/main.js untuk merender tab overview dan content.
Tujuan Script: Merender tampilan Overview dan Content portal dalam bahasa Inggris secara idempoten tanpa kueri database langsung, dengan format tanggal dd/mm/yyyy dan mata uang NZD.
*/

import { formatCurrencyNZD, formatDateAuckland, sanitizeText } from "../utils/format-utils.js";

const MODULE_TAG = "[ui-content-view]";

function formatItemDate(item = {}) {
  return item.dateDisplay || formatDateAuckland(item.dateIso || item.service_date || item.reflection_date || "");
}

function renderSnapshotGrid(snapshot = {}) {
  const activeDisciples = Number(snapshot.activeDisciples || 0);
  const departmentsCount = Number(snapshot.departmentsCount || 0);
  const rolesCount = Number(snapshot.rolesCount || 0);

  return `
    <section class="content-card">
      <h3>Ministry Hub Snapshot</h3>
      <div class="content-items-grid">
        <article class="content-item">
          <h4>Active Disciples</h4>
          <p><strong>${activeDisciples}</strong></p>
        </article>
        <article class="content-item">
          <h4>Departments</h4>
          <p><strong>${departmentsCount}</strong></p>
        </article>
        <article class="content-item">
          <h4>Ministry Roles</h4>
          <p><strong>${rolesCount}</strong></p>
        </article>
      </div>
    </section>
  `;
}

function renderSpotlightSection(sectionTitle, items, emptyMessage) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) {
    return `
      <section class="content-card">
        <h3>${sanitizeText(sectionTitle)}</h3>
        <p>${sanitizeText(emptyMessage)}</p>
      </section>
    `;
  }

  const topItem = list[0];
  const metaParts = [
    `Date: ${formatItemDate(topItem)}`,
    topItem.speaker ? `Speaker: ${sanitizeText(topItem.speaker)}` : "",
    topItem.scripture ? `Scripture: ${sanitizeText(topItem.scripture)}` : ""
  ].filter(Boolean);

  return `
    <section class="content-card">
      <h3>${sanitizeText(sectionTitle)}</h3>
      <article class="content-item">
        <h4>${sanitizeText(topItem.title)}</h4>
        <p><small>${metaParts.join(" • ")}</small></p>
        ${topItem.summary ? `<p>${sanitizeText(topItem.summary)}</p>` : ""}
        ${topItem.mediaUrl ? `<p><a href="${sanitizeText(topItem.mediaUrl)}" target="_blank" rel="noopener noreferrer">Open Resource</a></p>` : ""}
      </article>
    </section>
  `;
}

function renderCardList(sectionTitle, items, emptyMessage, showFee = false) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) {
    return `
      <section class="content-card">
        <h3>${sanitizeText(sectionTitle)}</h3>
        <p>${sanitizeText(emptyMessage)}</p>
      </section>
    `;
  }

  const cardsHtml = list.map((item) => {
    const dateText = formatItemDate(item);
    const feeVal = typeof item.feeAmount === "number" ? item.feeAmount : 0;
    const feeText = item.feeDisplay || formatCurrencyNZD(feeVal);
    const feeHtml = showFee && feeVal > 0 ? `<p><strong>Fee:</strong> ${sanitizeText(feeText)}</p>` : "";
    const metaText = [
      `Date: ${dateText}`,
      item.speaker ? `Speaker: ${sanitizeText(item.speaker)}` : "",
      item.scripture ? `Scripture: ${sanitizeText(item.scripture)}` : ""
    ].filter(Boolean).join(" • ");
    const linkHtml = item.mediaUrl
      ? `<p><a href="${sanitizeText(item.mediaUrl)}" target="_blank" rel="noopener noreferrer">Open Resource</a></p>`
      : "";

    return `
      <article class="content-item">
        <h4>${sanitizeText(item.title)}</h4>
        <p><small>${metaText}</small></p>
        ${item.summary ? `<p>${sanitizeText(item.summary)}</p>` : ""}
        ${feeHtml}
        ${linkHtml}
      </article>
    `;
  }).join("");

  return `
    <section class="content-card">
      <h3>${sanitizeText(sectionTitle)}</h3>
      <div class="content-items-grid">${cardsHtml}</div>
    </section>
  `;
}

export function renderContentView(stateSnapshot, contentBundle = {}, mode = "content") {
  const container = document.getElementById("app-view-container");
  if (!container) {
    console.warn(`${MODULE_TAG} #app-view-container not found.`);
    return;
  }

  const dataState = stateSnapshot?.data || {};
  if (dataState.error) {
    container.innerHTML = `
      <div class="ui-error-banner" role="alert">
        Unable to load portal content: ${sanitizeText(dataState.error)}
      </div>
    `;
    return;
  }

  if (!dataState.ready && stateSnapshot?.ui?.loading) {
    container.innerHTML = `<p>Loading portal content...</p>`;
    return;
  }

  const announcementsHtml = renderCardList(
    "Announcements",
    contentBundle.announcements,
    "No announcements available yet."
  );
  const reflectionsHtml = renderCardList(
    "Daily Reflections",
    contentBundle.reflections,
    "No daily reflections published yet."
  );
  const archivesHtml = renderCardList(
    "Sermon & Service Archives",
    contentBundle.archives,
    "No service archives available yet.",
    true
  );
  const profileHtml = renderCardList(
    "Church Profile & Services",
    contentBundle.churchProfile,
    "Church profile details will appear here."
  );
  const djClassesHtml = renderCardList(
    "Discipleship Journey (DJ) Classes",
    contentBundle.djClasses,
    "No DJ classes published yet."
  );

  const heading = mode === "overview" ? "Overview" : "Content";
  const bodySections = mode === "overview"
    ? [
        renderSnapshotGrid(contentBundle.snapshot),
        renderSpotlightSection("Next Sunday Service", contentBundle.archives, "No upcoming Sunday service scheduled yet."),
        renderSpotlightSection("Today's Reflection", contentBundle.reflections, "No daily reflection published yet."),
        announcementsHtml,
        djClassesHtml,
        profileHtml
      ].join("")
    : `${announcementsHtml}${djClassesHtml}${reflectionsHtml}${archivesHtml}`;

  container.innerHTML = `
    <div class="content-module">
      <h2>${heading}</h2>
      ${bodySections}
    </div>
  `;
}
