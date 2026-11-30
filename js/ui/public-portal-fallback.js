/**
 * Nama Script: js/ui/public-portal-fallback.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js dan js/ui/public-portal-view.js; memakai js/utils/format-helpers.js
 * Tujuan Script: Menampilkan pesan error fallback pada 5 bagian Church Portal tanpa mengarang isi data (format tanggal dd/mm/yyyy via format-helpers.js).
 */

import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";

function ensureReflectionModal() {
  if (document.getElementById("modal-reflection-full")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div id="modal-reflection-full" class="hidden fixed inset-0 bg-slate-900/75 flex items-center justify-center p-4 z-50">
      <div class="w-full max-w-lg bg-white rounded-2xl shadow-xl p-6 relative text-slate-900 space-y-3 max-h-[85vh] overflow-y-auto">
        <button type="button" id="btn-close-reflection" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-sm font-bold">✕</button>
        <h3 id="reflection-modal-title" class="text-lg font-extrabold text-slate-900 pr-6">Daily Reflection</h3>
        <div id="reflection-modal-body" class="text-xs sm:text-sm text-red-600 leading-relaxed whitespace-pre-line">Error: Reflection data is unavailable.</div>
        <div class="pt-3 border-t border-slate-200 flex justify-end text-xs">
          <button type="button" id="btn-done-reflection" class="px-4 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">Close</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap.firstElementChild);
  const closeModal = () => document.getElementById("modal-reflection-full")?.classList.add("hidden");
  document.getElementById("btn-close-reflection")?.addEventListener("click", closeModal);
  document.getElementById("btn-done-reflection")?.addEventListener("click", closeModal);
}

function bindReflectionModalTrigger() {
  ensureReflectionModal();
  const btnRead = document.getElementById("btn-read-full-reflection");
  if (btnRead && btnRead.dataset.bound !== "1") {
    btnRead.dataset.bound = "1";
    // Buka modal pesan error refleksi tanpa menyisipkan isi karangan
    btnRead.addEventListener("click", () => {
      try {
        document.getElementById("modal-reflection-full")?.classList.remove("hidden");
      } catch (err) {
        console.error("[public-portal-fallback] Failed to open reflection modal:", err);
      }
    });
  }
}

function renderTopChurchBanner(bannerEl) {
  bannerEl.className =
    "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl shadow-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4";
  bannerEl.innerHTML = `
    <div class="space-y-1.5">
      <div class="flex flex-wrap items-center gap-2">
        <span class="px-2.5 py-0.5 bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider rounded-full">IFGF PALMERSTON NORTH</span>
        <span class="px-2.5 py-0.5 bg-white/10 text-slate-200 text-[11px] font-semibold rounded-full">Sunday • 4:30 PM</span>
      </div>
      <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">Church Portal &amp; Internal Hub</h2>
      <p class="text-xs sm:text-sm text-slate-300">27 Matipo St, Palmerston North, New Zealand</p>
    </div>
    <div class="flex flex-wrap items-center gap-2.5">
      <a href="https://ifgfpalmy.org" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition">Public Website (ifgfpalmy.org) ↗</a>
      <button type="button" id="btn-church-info" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition">Church Info</button>
    </div>
  `;
}

export function renderFallbackChurchPortal(errorMessage = "Error: Failed to load Church Portal data.") {
  const safeError = escapeHtml(errorMessage || "Error: Failed to load Church Portal data.");
  const bannerEl = document.getElementById("public-monthly-banner");
  const detailEl = document.getElementById("public-compass-detail");
  const djEl = document.getElementById("public-dj-classes-section");
  const servicesEl = document.getElementById("public-upcoming-services");
  const devotionsEl = document.getElementById("public-devotions-list");
  const mediaEl = document.getElementById("public-media-list");

  if (bannerEl) renderTopChurchBanner(bannerEl);

  if (detailEl) {
    detailEl.innerHTML = `
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2 text-xs">
        <div class="flex items-center justify-between"><h3 class="font-bold text-sm text-slate-900">Announcement Board</h3><span class="text-red-600 font-semibold">Error</span></div>
        <p class="text-red-600">${safeError}</p>
      </div>
    `;
  }

  if (djEl) {
    djEl.innerHTML = `
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1 text-xs">
        <h3 class="font-bold text-sm text-slate-900">Discipleship Journey (DJ) Classes</h3>
        <p class="text-red-600">${safeError}</p>
      </div>
    `;
  }

  if (servicesEl) {
    servicesEl.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
        <h4 class="font-bold text-sm text-slate-900">Next Sunday Service</h4>
        <p class="text-red-600">${safeError}</p>
      </div>
    `;
  }

  if (devotionsEl) {
    devotionsEl.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <span class="font-bold text-sm text-slate-900">Today's Reflection</span>
          <span class="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">${escapeHtml(formatDateAuckland("2026-11-30"))}</span>
        </div>
        <p class="text-red-600">${safeError}</p>
        <div class="pt-1 flex items-center justify-between">
          <button type="button" id="btn-read-full-reflection" class="font-semibold text-blue-700 hover:underline">Read full ↗</button>
          <span class="text-slate-500">Manage →</span>
        </div>
      </div>
    `;
    bindReflectionModalTrigger();
  }

  if (mediaEl) {
    mediaEl.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
        <h4 class="font-bold text-sm text-slate-900">Ministry Hub Snapshot</h4>
        <p class="text-red-600">${safeError}</p>
      </div>
    `;
  }
}
