/**
 * Nama Script: js/ui/public-portal-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai ../services/public-portal-service.js, ../utils/format-helpers.js, dan ./public-portal-fallback.js
 * Tujuan Script: Memanggil fetchPublicPortalBundle() ke Firestore serta merender data portal atau pesan error fallback tanpa mengarang isi.
 */

import { fetchPublicPortalBundle } from "../services/public-portal-service.js";
import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";
import { renderFallbackChurchPortal } from "./public-portal-fallback.js";

function renderBannerFromThemes(themes) {
  const bannerEl = document.getElementById("public-monthly-banner");
  if (!bannerEl) return;

  const activeTheme = Array.isArray(themes) && themes.length > 0 ? themes[0] : null;
  if (!activeTheme) {
    bannerEl.innerHTML = `<div class="p-4 rounded-xl border border-slate-200 bg-white text-xs text-red-600">Error: No monthly theme record found in Firestore.</div>`;
    return;
  }

  const title = escapeHtml(activeTheme.title || activeTheme.name || "Monthly Theme");
  const subtitle = escapeHtml(activeTheme.subtitle || activeTheme.scripture || "");
  bannerEl.className =
    "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl shadow-md";
  bannerEl.innerHTML = `
    <div class="space-y-1">
      <span class="px-2.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase rounded-full">IFGF PALMERSTON NORTH</span>
      <h2 class="text-2xl font-extrabold">${title}</h2>
      <p class="text-xs text-slate-300">${subtitle}</p>
    </div>
  `;
}

function renderListSection(containerId, heading, items, errorNote, mapItemHtml) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (errorNote) {
    el.innerHTML = `<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs text-red-600">Error: ${escapeHtml(errorNote)}</div>`;
    return;
  }

  if (!Array.isArray(items) || items.length === 0) {
    el.innerHTML = `<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs text-slate-500">No ${escapeHtml(heading)} records available.</div>`;
    return;
  }

  // Render langsung data asli dari dokumen Firestore tanpa menambah teks karangan
  el.innerHTML = `<div class="space-y-2">${items.map(mapItemHtml).join("")}</div>`;
}

export async function renderPublicPortal() {
  try {
    const bundle = await fetchPublicPortalBundle();
    const hasAnyData =
      (bundle.monthlyThemes?.length || 0) +
        (bundle.weeklyInsights?.length || 0) +
        (bundle.djClasses?.length || 0) +
        (bundle.dailyReflections?.length || 0) +
        (bundle.mediaItems?.length || 0) >
      0;

    if (!hasAnyData && bundle.errors?.length) {
      renderFallbackChurchPortal(`Error: ${bundle.errors.join(" | ")}`);
      return;
    }

    renderBannerFromThemes(bundle.monthlyThemes);

    renderListSection(
      "public-upcoming-services",
      "service",
      bundle.weeklyInsights,
      null,
      (item) => {
        const dateLabel = formatDateAuckland(item.date || item.serviceDate || item.createdAt, "-");
        const title = escapeHtml(item.title || item.topic || item.id);
        const speaker = escapeHtml(item.speaker || item.preacher || "");
        return `<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs"><div class="font-mono text-[10px] text-slate-500">${escapeHtml(dateLabel)}</div><div class="font-bold text-slate-900">${title}</div><div class="text-slate-600">${speaker}</div></div>`;
      }
    );

    renderListSection(
      "public-dj-classes-section",
      "DJ class",
      bundle.djClasses,
      null,
      (item) => {
        const title = escapeHtml(item.title || item.name || item.id);
        const facilitator = escapeHtml(item.facilitator || item.leader || "");
        return `<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs"><div class="font-bold text-slate-900">${title}</div><div class="text-slate-600">${facilitator}</div></div>`;
      }
    );

    renderListSection(
      "public-devotions-list",
      "reflection",
      bundle.dailyReflections,
      null,
      (item) => {
        const dateLabel = formatDateAuckland(item.date || item.reflectionDate || item.createdAt, "-");
        const title = escapeHtml(item.title || item.passage || item.id);
        const body = escapeHtml(item.reflection || item.content || item.body || "");
        return `<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs space-y-1"><div class="flex justify-between"><span class="font-bold text-slate-900">${title}</span><span class="font-mono text-[10px] text-slate-500">${escapeHtml(dateLabel)}</span></div><p class="text-slate-700 whitespace-pre-line">${body}</p></div>`;
      }
    );

    renderListSection(
      "public-media-list",
      "media publication",
      bundle.mediaItems,
      null,
      (item) => {
        const title = escapeHtml(item.title || item.name || item.id);
        const typeLabel = escapeHtml(item.category || item.type || "");
        return `<div class="bg-white p-4 rounded-xl border border-slate-200 text-xs"><div class="font-bold text-slate-900">${title}</div><div class="text-slate-500">${typeLabel}</div></div>`;
      }
    );
  } catch (err) {
    console.error("[public-portal-view] Failed to render Church Portal:", err);
    renderFallbackChurchPortal(`Error: ${err?.message || "Failed to load Church Portal data."}`);
  }
}
