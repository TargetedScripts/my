/**
 * Nama Script: js/ui/monthly-compass-panel-ui.js
 * File Terkoneksi / Dipakai: ./annual-anchor-panel-ui.js, ../media-publications-tab.js, ../content/gemini-compass-ai.js
 * Tujuan Script: Merender sub-tab, tab Gemini API Key, dan form 3 bagian The Monthly Compass (mc-*) (< 200 baris aktif).
 */

import { esc } from "../content/publications-draft-helpers.js";
import { getSavedGeminiApiKey } from "../content/gemini-compass-ai.js";

function buildApiKeySectionHtml() {
  const savedKey = getSavedGeminiApiKey();
  return `
    <div class="pt-3 border-t border-slate-200 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button type="button" id="mc-toggle-apikey-tab" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-amber-400 hover:bg-slate-800">
            🔑 Gemini API Key Tab
          </button>
          <span id="mc-apikey-status-badge" class="px-2.5 py-1 rounded-full text-[11px] font-bold ${
            savedKey ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
          }">
            ${savedKey ? `Key Recorded (...${esc(savedKey.slice(-4))})` : "No Key Recorded"}
          </span>
        </div>
        <span class="text-[11px] text-slate-500">Stored in browser localStorage</span>
      </div>
      <div id="mc-apikey-panel" class="hidden p-3.5 rounded-xl border border-slate-300 bg-slate-50 space-y-2">
        <div class="font-bold text-slate-900">Record Gemini API Key</div>
        <p class="text-[11px] text-slate-600">Save your Gemini API key for AI draft generation. If you shared a key in chat earlier, revoke it and enter a new key.</p>
        <div class="flex flex-col sm:flex-row gap-2">
          <input type="password" id="mc-gemini-key-input" value="${esc(savedKey)}" placeholder="Enter Gemini API key..." class="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs" />
          <button type="button" id="mc-save-apikey-btn" class="px-3.5 py-1.5 rounded-lg font-bold bg-slate-900 text-amber-400 hover:bg-slate-800">Save Key</button>
          <button type="button" id="mc-clear-apikey-btn" class="px-3 py-1.5 rounded-lg font-semibold bg-white text-red-700 hover:bg-red-50 border border-red-200">Clear Key</button>
        </div>
        <p id="mc-apikey-feedback" class="text-[11px] text-slate-600"></p>
      </div>
    </div>
  `;
}

export function ensureMonthlyCompassPanelUI(mount, subtabBar) {
  if (!mount || !subtabBar) return;

  if (!subtabBar.querySelector('[data-archive-subtab="monthly-compass"]')) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.archiveSubtab = "monthly-compass";
    btn.className = "archive-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
    btn.textContent = "🧭 The Monthly Compass";
    subtabBar.appendChild(btn);
  }

  if (document.getElementById("archive-subpanel-monthly-compass")) return;

  const panel = document.createElement("div");
  panel.id = "archive-subpanel-monthly-compass";
  panel.className = "archive-subpanel hidden space-y-4 text-xs";
  panel.innerHTML = `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <div>
            <label class="block text-[10px] font-bold uppercase text-slate-500">Select Month (YYYY-MM)</label>
            <select id="mc-month-select" class="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white mt-1"></select>
          </div>
          <div>
            <span class="block text-[10px] font-bold uppercase text-slate-500">Database Status</span>
            <span id="mc-db-badge" class="inline-block px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 mt-1">Checking...</span>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="mc-sync-roster-btn" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl">🔄 Sync Speakers from Roster</button>
          <button type="button" id="mc-regenerate-btn" class="px-3.5 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded-xl">⚡ Regenerate Draft</button>
          <button type="button" id="mc-publish-btn" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl">💾 Save &amp; Publish</button>
        </div>
      </div>
      <p id="mc-status-msg" class="text-xs font-semibold text-emerald-700"></p>
      ${buildApiKeySectionHtml()}
    </div>

    <div id="mc-editor-container" class="hidden space-y-4">
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-sm text-slate-900">1. Monthly Opening &amp; Publishing Status</h3>
          <label class="flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
            <input type="checkbox" id="mc-published-check" checked class="rounded border-slate-300" />
            <span>Published on Website</span>
          </label>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><label class="font-semibold text-slate-600">Greeting</label><input type="text" id="mc-greeting" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
          <div class="sm:col-span-2"><label class="font-semibold text-slate-600">Monthly Theme Reference</label><input type="text" id="mc-theme-ref" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-bold" /></div>
        </div>
        <div>
          <label class="font-semibold text-slate-600">Intro / Monthly Opening</label>
          <textarea id="mc-intro" rows="3" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1"></textarea>
          <div class="flex flex-wrap items-center justify-between gap-2 mt-1.5">
            <span class="text-[11px] text-slate-500">AI Intro based on monthly theme</span>
            <button type="button" id="mc-regen-intro-btn" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300">✨ Generate Intro with AI</button>
          </div>
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div>
          <h3 class="font-bold text-sm text-slate-900">2. Monthly Pathway (Weekly Themes &amp; Speakers)</h3>
          <p class="text-[11px] text-slate-500">Pulled from Weekly Themes Guideline &amp; Sunday Roster, editable directly here.</p>
        </div>
        <div id="mc-weeks-editor" class="space-y-3"></div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-bold text-sm text-slate-900">3. Monthly Reflection &amp; Closing</h3>
        <div>
          <label class="font-semibold text-slate-600">Monthly Reflection</label>
          <textarea id="mc-reflection" rows="4" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1"></textarea>
          <div class="flex flex-wrap items-center justify-between gap-2 mt-1.5">
            <span class="text-[11px] text-slate-500">AI Reflection connected to Monthly Pathway weeks</span>
            <button type="button" id="mc-regen-reflection-btn" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300">✨ Regenerate Reflection Draft (AI)</button>
          </div>
        </div>
        <div><label class="font-semibold text-slate-600">Closing</label><input type="text" id="mc-closing" readonly class="w-full px-3 py-2 border border-slate-200 bg-slate-50 text-slate-700 rounded-lg mt-1" /></div>
      </div>
    </div>
  `;

  mount.appendChild(panel);
}
