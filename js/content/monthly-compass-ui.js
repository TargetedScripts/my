/**
 * Nama Script: js/content/monthly-compass-ui.js
 * File Terkoneksi / Dipakai: ../media-publications-tab.js, ./gemini-compass-ai.js, ./publications-draft-helpers.js
 * Tujuan Script: Menyiapkan tombol AI di Bagian 1 & 3, tab/panel record Gemini API key, dan opsi bulan 2027 (< 200 baris aktif).
 */

import { MONTH_NAMES_ID, esc } from "./publications-draft-helpers.js";
import { getSavedGeminiApiKey } from "./gemini-compass-ai.js";

export function buildCompassMonthOptions(rawMonths = []) {
  const base2027 = Array.from({ length: 12 }, (_, idx) =>
    `2027-${String(idx + 1).padStart(2, "0")}`
  );
  const merged = [...new Set([...rawMonths, ...base2027])]
    .filter(k => /^\d{4}-\d{2}$/.test(k))
    .sort();
  const from2027 = merged.filter(k => k >= "2027-01");
  return from2027.length > 0 ? from2027 : merged;
}

export function ensureCompassActionButtons() {
  const introEl = document.getElementById("mc-intro");
  if (introEl && !document.getElementById("mc-regen-intro-btn")) {
    const bar = document.createElement("div");
    bar.className = "flex flex-wrap items-center justify-between gap-2 mt-1.5";
    bar.innerHTML = `
      <span class="text-[11px] text-slate-500">AI Intro based on monthly theme</span>
      <button type="button" id="mc-regen-intro-btn" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300">
        ✨ Generate Intro with AI
      </button>
    `;
    introEl.parentElement?.appendChild(bar);
  }

  const reflEl = document.getElementById("mc-reflection");
  if (reflEl && !document.getElementById("mc-regen-reflection-btn")) {
    const bar = document.createElement("div");
    bar.className = "flex flex-wrap items-center justify-between gap-2 mt-1.5";
    bar.innerHTML = `
      <span class="text-[11px] text-slate-500">AI Reflection connected to Monthly Pathway weeks</span>
      <button type="button" id="mc-regen-reflection-btn" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300">
        ✨ Regenerate Reflection Draft (AI)
      </button>
    `;
    reflEl.parentElement?.appendChild(bar);
  }
}

function findCompassContainer() {
  const monthSelect = document.getElementById("mc-month-select");
  return (
    monthSelect?.closest("#archive-subpanel-monthly-compass") ||
    monthSelect?.closest(".bg-white, .rounded-2xl, .rounded-xl") ||
    document.getElementById("media-services-mount") ||
    document.getElementById("myportal-subpanel-media-services") ||
    document.body
  );
}

export function ensureGeminiApiKeyTabUI() {
  if (document.getElementById("mc-apikey-tab-bar")) return;
  const target = findCompassContainer();
  if (!target) return;

  const savedKey = getSavedGeminiApiKey();
  const tabBar = document.createElement("div");
  tabBar.id = "mc-apikey-tab-bar";
  tabBar.className = "flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-white text-xs";
  tabBar.innerHTML = `
    <div class="flex items-center gap-2">
      <button type="button" id="mc-toggle-apikey-tab" class="px-3 py-1.5 rounded-lg font-bold bg-slate-900 text-amber-400 hover:bg-slate-800">
        🔑 Gemini API Key Tab
      </button>
      <span id="mc-apikey-status-badge" class="px-2.5 py-1 rounded-full text-[11px] font-bold ${
        savedKey ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
      }">
        ${savedKey ? `Key Recorded (...${esc(savedKey.slice(-4))})` : "No Key Recorded"}
      </span>
    </div>
    <span class="text-[11px] text-slate-500">Stored in browser localStorage (not in GitHub repo)</span>
  `;

  const panel = document.createElement("div");
  panel.id = "mc-apikey-panel";
  panel.className = "hidden p-3.5 rounded-xl border border-slate-300 bg-slate-50 space-y-2 text-xs";
  panel.innerHTML = `
    <div class="font-bold text-slate-900">Record Gemini API Key</div>
    <p class="text-[11px] text-slate-600">Save your Gemini API key for AI draft generation. Revoke any key previously shared in chat and use a fresh key.</p>
    <div class="flex flex-col sm:flex-row gap-2">
      <input type="password" id="mc-gemini-key-input" value="${esc(savedKey)}" placeholder="Enter Gemini API key..." class="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs" />
      <button type="button" id="mc-save-apikey-btn" class="px-3.5 py-1.5 rounded-lg font-bold bg-slate-900 text-amber-400 hover:bg-slate-800">
        Save Key
      </button>
      <button type="button" id="mc-clear-apikey-btn" class="px-3 py-1.5 rounded-lg font-semibold bg-white text-red-700 hover:bg-red-50 border border-red-200">
        Clear Key
      </button>
    </div>
    <p id="mc-apikey-feedback" class="text-[11px] text-slate-600"></p>
  `;

  target.appendChild(tabBar);
  target.appendChild(panel);
}

export function formatMonthOptionLabel(monthKey = "") {
  const [yr, mm] = String(monthKey).split("-");
  return `${MONTH_NAMES_ID[mm] || mm} ${yr} (${monthKey})`;
}
