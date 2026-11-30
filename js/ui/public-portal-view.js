/**
 * Nama Script: js/ui/public-portal-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai js/services/public-portal-service.js, js/data/curriculum-defaults.js, dan js/utils/format-helpers.js
 * Tujuan Script: Merender tampilan Church Portal tanpa login menggunakan data Firestore dengan fallback data default kurikulum & kelas DJ.
 */

import { fetchPublicPortalBundle } from "../services/public-portal-service.js";
import {
  MONTHLY_THEMES_2026,
  MONTHS_2027,
  WEEKLY_THEMES_GUIDELINES,
  DJ_CLASSES_DEFAULT
} from "../data/curriculum-defaults.js";
import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";

function getCurrentMonthKeyAuckland() {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Pacific/Auckland",
      year: "numeric",
      month: "2-digit"
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === "year")?.value || "2026";
    const month = parts.find((p) => p.type === "month")?.value || "11";
    return `${year}-${month}`;
  } catch (err) {
    console.warn("[public-portal-view] Fallback month key error:", err);
    return "2026-11";
  }
}

function mergeByKey(defaults, items, keyField) {
  const map = new Map(defaults.map((item) => [item[keyField], { ...item }]));
  (Array.isArray(items) ? items : []).forEach((item) => {
    const key = item[keyField] || item.id;
    if (key) map.set(key, { ...map.get(key), ...item, [keyField]: key });
  });
  return Array.from(map.values());
}

function renderBannerAndCompass(monthlyThemes) {
  const bannerEl = document.getElementById("public-monthly-banner");
  const detailEl = document.getElementById("public-compass-detail");
  if (!bannerEl || !detailEl) return;

  const sorted = [...monthlyThemes].sort((a, b) =>
    String(a.month_key || a.id || "").localeCompare(String(b.month_key || b.id || ""))
  );
  const currentKey = getCurrentMonthKeyAuckland();
  const active = sorted.find((m) => (m.month_key || m.id) === currentKey) || sorted[0];

  if (!active) {
    bannerEl.innerHTML = `<p class="text-xs text-slate-300">No monthly theme available.</p>`;
    detailEl.innerHTML = "";
    return;
  }

  // Menampilkan ringkasan tema bulanan aktif di banner dan rincian di bagian Compass
  bannerEl.innerHTML = `
    <p class="text-[10px] uppercase tracking-wider text-amber-300 font-bold">${escapeHtml(active.phase || active.month_key || "")}</p>
    <h3 class="text-lg font-bold text-white mt-0.5">${escapeHtml(active.title || "Monthly Theme")}</h3>
    <p class="text-xs text-slate-200 mt-1">${escapeHtml(active.scripture || active.passages || "")}</p>
  `;

  detailEl.innerHTML = `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex flex-wrap items-center gap-2">
        <span class="px-2 py-0.5 bg-slate-900 text-amber-400 font-mono font-bold rounded text-[10px]">${escapeHtml(active.month_key || active.id || "")}</span>
        ${active.topic ? `<span class="px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded font-semibold">${escapeHtml(active.topic)}</span>` : ""}
      </div>
      <p class="text-slate-700 leading-relaxed">${escapeHtml(active.synopsis || active.subtitle || "")}</p>
      ${active.preacher_guide ? `<p class="text-slate-500"><strong class="text-slate-700">Teaching Focus:</strong> ${escapeHtml(active.preacher_guide)}</p>` : ""}
    </div>
  `;
}

function renderDjClassesPublic(djClasses) {
  const container = document.getElementById("public-dj-classes-section");
  if (!container) return;

  const list = [...djClasses].sort((a, b) => (a.order || 99) - (b.order || 99));
  container.innerHTML = `
    <div class="space-y-1">
      <h3 class="font-bold text-sm uppercase tracking-wider text-slate-700">Discipleship Journey (DJ)</h3>
      <p class="text-xs text-slate-500">Foundational pathways for growth and serving at IFGF Palmerston North</p>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      ${list.map((cls) => {
        const chapters = Array.isArray(cls.chapters) ? cls.chapters : [];
        return `
          <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-sm text-slate-900">${escapeHtml(cls.class_name || cls.class_key || "")}</span>
              <span class="font-mono text-[10px] px-2 py-0.5 bg-slate-900 text-amber-400 rounded font-bold">${chapters.length} Chapters</span>
            </div>
            <p class="text-slate-600 line-clamp-2">${escapeHtml(cls.tagline || cls.description || "")}</p>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderWeeklyAndSideLists(weeklyInsights, dailyReflections, mediaItems) {
  const servicesEl = document.getElementById("public-upcoming-services");
  const devotionsEl = document.getElementById("public-devotions-list");
  const mediaEl = document.getElementById("public-media-list");

  if (servicesEl) {
    const weeks = [...weeklyInsights].sort((a, b) =>
      String(a.service_date || a.id || "").localeCompare(String(b.service_date || b.id || ""))
    );
    servicesEl.innerHTML = weeks.slice(0, 6).map((w) => `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(formatDateAuckland(w.service_date || w.id))}</span>
          ${w.speaker_guideline ? `<span class="text-slate-500 font-medium">${escapeHtml(w.speaker_guideline)}</span>` : ""}
        </div>
        <h4 class="font-bold text-sm text-slate-900">${escapeHtml(w.title || "Weekly Message")}</h4>
        ${w.winning_point ? `<p class="text-slate-600">${escapeHtml(w.winning_point)}</p>` : ""}
      </div>
    `).join("");
  }

  if (devotionsEl) {
    const refs = [...dailyReflections].sort((a, b) =>
      String(b.reflection_date || b.devotion_date || b.id || "").localeCompare(
        String(a.reflection_date || a.devotion_date || a.id || "")
      )
    );
    devotionsEl.innerHTML = refs.length
      ? refs.slice(0, 4).map((r) => `
          <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
            <span class="font-mono text-[10px] font-bold text-amber-800">${escapeHtml(formatDateAuckland(r.reflection_date || r.devotion_date || r.id))}</span>
            <h4 class="font-bold text-slate-900">${escapeHtml(r.title || "Daily Reflection")}</h4>
            <p class="text-slate-600 line-clamp-3">${escapeHtml(r.reflection || r.body || "")}</p>
          </div>
        `).join("")
      : `<div class="bg-white p-3.5 rounded-xl border border-slate-200 text-xs text-slate-500">Daily reflections will appear here once published.</div>`;
  }

  if (mediaEl) {
    mediaEl.innerHTML = mediaItems.length
      ? mediaItems.slice(0, 4).map((m) => `
          <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
            <h4 class="font-bold text-slate-900">${escapeHtml(m.title || "Media Resource")}</h4>
            ${m.summary || m.description ? `<p class="text-slate-600 line-clamp-2">${escapeHtml(m.summary || m.description)}</p>` : ""}
          </div>
        `).join("")
      : `<div class="bg-white p-3.5 rounded-xl border border-slate-200 text-xs text-slate-500">Media and sermons will appear here once published.</div>`;
  }
}

export async function renderPublicPortal() {
  // Render data default terlebih dahulu agar halaman publik langsung tampil tanpa menunggu jaringan
  const defaultMonths = [...MONTHLY_THEMES_2026, ...MONTHS_2027];
  renderBannerAndCompass(defaultMonths);
  renderDjClassesPublic(DJ_CLASSES_DEFAULT);
  renderWeeklyAndSideLists(WEEKLY_THEMES_GUIDELINES, [], []);

  try {
    const bundle = await fetchPublicPortalBundle();
    renderBannerAndCompass(mergeByKey(defaultMonths, bundle.monthlyThemes, "month_key"));
    renderDjClassesPublic(mergeByKey(DJ_CLASSES_DEFAULT, bundle.djClasses, "class_key"));
    renderWeeklyAndSideLists(
      mergeByKey(WEEKLY_THEMES_GUIDELINES, bundle.weeklyInsights, "service_date"),
      bundle.dailyReflections,
      bundle.mediaItems
    );
  } catch (err) {
    console.warn("[public-portal-view] Using default public data after fetch issue:", err);
  }
}
