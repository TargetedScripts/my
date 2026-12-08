/**
 * Nama Script: js/content/monthly-compass-ui.js
 * File Terkoneksi / Dipakai: ../media-publications-tab.js, ./gemini-compass-ai.js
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

export function ensureGeminiApiKeyTabUI() {
  const monthSelect = document.getElementById("mc-month-select");
  const anchorContainer = monthSelect?.closest(".space-y-4, .grid, div")?.parentElement;
  if (!anchorContainer || document.getElementById("mc-apikey-tab-bar")) return;

  const savedKey = getSavedGeminiApiKey();
  const tabBar = document.createElement("div");
  tabBar.id = "mc-apikey-tab-bar";
  tabBar.className = "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs";
  tabBar.innerHTML = `
    <div class="flex items-center gap-2">
      <button type="button" id="mc-toggle-apikey-tab" class="px-3 py-1.5 rounded-lg font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300">
        🔑 Gemini API Key Tab
      </button>
      <span id="mc-apikey-status-badge" class="px-2.5 py-1 rounded-full text-[11px] font-bold ${
        savedKey ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
      }">
        ${savedKey ? `Key Recorded (...${esc(savedKey.slice(-4))})` : "No Key Recorded"}
      </span>
    </div>
    <span class="text-[11px] text-slate-500">Saved locally in browser (not committed to GitHub)</span>
  `;

  const panel = document.createElement("div");
  panel.id = "mc-apikey-panel";
  panel.className = "hidden p-3.5 rounded-xl border border-slate-300 bg-slate-50 space-y-2 text-xs";
  panel.innerHTML = `
    <div class="font-bold text-slate-900">Record Gemini API Key (Browser Storage)</div>
    <p class="text-[11px] text-slate-600">Enter your Gemini API key from Google AI Studio for AI draft generation. If you previously pasted a key in chat, revoke it and record a new key here.</p>
    <div class="flex flex-col sm:flex-row gap-2">
      <input type="password" id="mc-gemini-key-input" value="${esc(savedKey)}" placeholder="Paste Gemini API key here..." class="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs" />
      <button type="button" id="mc-save-apikey-btn" class="px-3.5 py-1.5 rounded-lg font-bold bg-slate-900 text-amber-400 hover:bg-slate-800">
        Save Key
      </button>
      <button type="button" id="mc-clear-apikey-btn" class="px-3 py-1.5 rounded-lg font-semibold bg-white text-red-700 hover:bg-red-50 border border-red-200">
        Clear Key
      </button>
    </div>
    <p id="mc-apikey-feedback" class="text-[11px] text-slate-600"></p>
  `;

  anchorContainer.appendChild(tabBar);
  anchorContainer.appendChild(panel);
}

export function formatMonthOptionLabel(monthKey = "") {
  const [yr, mm] = String(monthKey).split("-");
  return `${MONTH_NAMES_ID[mm] || mm} ${yr} (${monthKey})`;
}
