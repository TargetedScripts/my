/**
 * Nama Script: js/ui/public-portal-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; memakai js/services/public-portal-service.js dan js/ui/public-portal-fallback.js
 * Tujuan Script: Merender data Church Portal dari Firestore dengan fallback bawaan dan format tanggal dd/mm/yyyy.
 */

import { fetchPublicPortalBundle } from "../services/public-portal-service.js";
import { escapeHtml, formatDateDdMmYyyy } from "./public-portal-fallback.js";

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

function renderMonthlyCompass(monthlyThemes) {
  const bannerEl = document.getElementById("public-monthly-banner");
  const detailEl = document.getElementById("public-compass-detail");
  if (!bannerEl || !detailEl || !Array.isArray(monthlyThemes) || !monthlyThemes.length) return;

  const sorted = [...monthlyThemes].sort((a, b) =>
    String(a.month_key || a.id || "").localeCompare(String(b.month_key || b.id || ""))
  );
  const currentKey = getCurrentMonthKeyAuckland();
  const active = sorted.find((m) => (m.month_key || m.id) === currentKey) || sorted[sorted.length - 1];
  if (!active) return;

  bannerEl.innerHTML = `
    <p class="text-[10px] uppercase tracking-wider text-amber-300 font-bold">${escapeHtml(active.phase || active.month_key || "")}</p>
    <h3 class="text-lg font-bold text-white mt-0.5">${escapeHtml(active.title || "Monthly Theme")}</h3>
    <p class="text-xs text-slate-200 mt-1">${escapeHtml(active.scripture || active.passages || "Palmerston North, NZ")}</p>
  `;

  if (active.synopsis || active.subtitle) {
    detailEl.innerHTML = `
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-xs text-slate-700">
        ${escapeHtml(active.synopsis || active.subtitle)}
      </div>
    `;
  }
}

function renderDjClassesSection(djClasses) {
  const djEl = document.getElementById("public-dj-classes-section");
  if (!djEl || !Array.isArray(djClasses) || !djClasses.length) return;

  // Urutkan kelas DJ sesuai urutan kurikulum bila tersedia
  const ordered = [...djClasses].sort((a, b) => (a.order || 99) - (b.order || 99));
  djEl.innerHTML = `
    <div class="space-y-1">
      <h3 class="font-bold text-sm uppercase tracking-wider text-slate-700">Discipleship Journey (DJ)</h3>
      <p class="text-xs text-slate-500">Foundational pathways at IFGF Palmerston North</p>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      ${ordered.slice(0, 4).map((cls) => {
        const count = Array.isArray(cls.chapters) ? cls.chapters.length : 0;
        return `
          <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-sm text-slate-900">${escapeHtml(cls.class_name || cls.class_key || "DJ Class")}</span>
              <span class="font-mono text-[10px] px-2 py-0.5 bg-slate-900 text-amber-400 rounded font-bold">${count} Chapters</span>
            </div>
            <p class="text-slate-600">${escapeHtml(cls.tagline || cls.description || "")}</p>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderLists(bundle) {
  const servicesEl = document.getElementById("public-upcoming-services");
  const devotionsEl = document.getElementById("public-devotions-list");
  const mediaEl = document.getElementById("public-media-list");

  if (servicesEl && Array.isArray(bundle.weeklyInsights) && bundle.weeklyInsights.length) {
    const weeks = [...bundle.weeklyInsights].sort((a, b) =>
      String(a.service_date || a.id || "").localeCompare(String(b.service_date || b.id || ""))
    );
    servicesEl.innerHTML = weeks.slice(0, 5).map((w) => `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
        <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${escapeHtml(formatDateDdMmYyyy(w.service_date || w.id))}</span>
        <h4 class="font-bold text-sm text-slate-900">${escapeHtml(w.title || "Weekly Message")}</h4>
        <p class="text-slate-600">${escapeHtml(w.winning_point || w.connection_to_monthly || "")}</p>
      </div>
    `).join("");
  }

  if (devotionsEl && Array.isArray(bundle.dailyReflections) && bundle.dailyReflections.length) {
    const refs = [...bundle.dailyReflections].sort((a, b) =>
      String(b.reflection_date || b.devotion_date || b.id || "").localeCompare(
        String(a.reflection_date || a.devotion_date || a.id || "")
      )
    );
    devotionsEl.innerHTML = refs.slice(0, 3).map((r) => `
      <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
        <span class="font-mono text-[10px] font-bold text-amber-800">${escapeHtml(formatDateDdMmYyyy(r.reflection_date || r.devotion_date || r.id))}</span>
        <h4 class="font-bold text-slate-900">${escapeHtml(r.title || "Daily Reflection")}</h4>
        <p class="text-slate-600 line-clamp-3">${escapeHtml(r.reflection || r.body || "")}</p>
      </div>
    `).join("");
  }

  if (mediaEl && Array.isArray(bundle.mediaItems) && bundle.mediaItems.length) {
    mediaEl.innerHTML = bundle.mediaItems.slice(0, 3).map((m) => `
      <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
        <h4 class="font-bold text-slate-900">${escapeHtml(m.title || "Media Resource")}</h4>
        <p class="text-slate-600 line-clamp-2">${escapeHtml(m.summary || m.description || "")}</p>
      </div>
    `).join("");
  }
}

export async function renderPublicPortal() {
  try {
    const bundle = await fetchPublicPortalBundle();
    renderMonthlyCompass(bundle.monthlyThemes);
    renderDjClassesSection(bundle.djClasses);
    renderLists(bundle);
  } catch (err) {
    console.error("[public-portal-view] Failed to render Church Portal from Firestore:", err);
  }
}
