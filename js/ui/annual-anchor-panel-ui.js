/**
 * Nama Script: js/ui/annual-anchor-panel-ui.js
 * File Terkoneksi / Dipakai: ./portal-sections.js, ./monthly-compass-panel-ui.js, ../media-publications-tab.js
 * Tujuan Script: Menyisipkan bar sub-tab, panel The Annual Anchor (aa-*), dan panel The Monthly Compass di Media & Services (< 200 baris aktif).
 */

import { ensureMonthlyCompassPanelUI } from "./monthly-compass-panel-ui.js";

function ensureEditorInsightButton(subtabBar) {
  if (!subtabBar || subtabBar.querySelector('[data-archive-subtab="editors-insight"]')) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.archiveSubtab = "editors-insight";
  btn.className = "archive-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
  btn.textContent = "✍️ The Editor's Insight";
  subtabBar.appendChild(btn);
}

export function ensureAnnualAnchorPanelUI() {
  const mount = document.getElementById("media-services-mount");
  if (!mount) return;

  if (document.getElementById("archive-subpanel-annual-anchor")) {
    const existingBar = mount.querySelector(".flex.flex-wrap.gap-2");
    ensureEditorInsightButton(existingBar);
    ensureMonthlyCompassPanelUI(mount, existingBar);
    return;
  }

  const subtabBar = document.createElement("div");
  subtabBar.className = "bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-2";
  subtabBar.innerHTML = `
    <button type="button" data-archive-subtab="sunday-archive" class="archive-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">🎬 Sunday Service Archive</button>
    <button type="button" data-archive-subtab="annual-anchor" class="archive-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">⚓ The Annual Anchor</button>
  `;

  const sundayCard = document.getElementById("sa-tab-archive-card");
  const sundayForm = document.getElementById("sa-tab-form");
  const sundayWrap = document.createElement("div");
  sundayWrap.id = "archive-subpanel-sunday-archive";
  sundayWrap.className = "archive-subpanel space-y-4";
  if (sundayCard) sundayWrap.appendChild(sundayCard);
  if (sundayForm) sundayWrap.appendChild(sundayForm);

  const anchorPanel = document.createElement("div");
  anchorPanel.id = "archive-subpanel-annual-anchor";
  anchorPanel.className = "archive-subpanel hidden space-y-4 text-xs";
  anchorPanel.innerHTML = `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <div><label class="block text-[10px] font-bold uppercase text-slate-500">Select Year (YYYY)</label><select id="aa-year-select" class="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white mt-1"></select></div>
          <div><span class="block text-[10px] font-bold uppercase text-slate-500">Database Status</span><span id="aa-db-badge" class="inline-block px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 mt-1">Checking...</span></div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="aa-regenerate-btn" class="px-3.5 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold rounded-xl">⚡ Regenerate from Curriculum</button>
          <button type="button" id="aa-publish-btn" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl">💾 Save &amp; Publish</button>
        </div>
      </div>
      <p id="aa-status-msg" class="text-xs font-semibold text-emerald-700"></p>
    </div>

    <div id="aa-editor-container" class="hidden space-y-4">
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-bold text-sm text-slate-900">1. Annual Title, Prologue &amp; Welcome</h3>
          <label class="flex items-center gap-2 cursor-pointer font-semibold text-slate-700"><input type="checkbox" id="aa-published-check" checked class="rounded border-slate-300" /><span>Published on Website</span></label>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="font-semibold text-slate-600">Annual Title</label><input type="text" id="aa-title" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-bold" /></div>
          <div><label class="font-semibold text-slate-600">Subtitle / Tagline</label><input type="text" id="aa-subtitle" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
        </div>
        <div><label class="font-semibold text-slate-600">Prologue</label><textarea id="aa-prologue" rows="3" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1"></textarea></div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><label class="font-semibold text-slate-600">Greeting</label><input type="text" id="aa-greeting" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
          <div class="sm:col-span-2"><label class="font-semibold text-slate-600">Welcome / Year Introduction</label><input type="text" id="aa-welcome" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
        </div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-bold text-sm text-slate-900">2. 12-Month Pathway (Editable)</h3>
        <div id="aa-months-editor" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
      </div>

      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <h3 class="font-bold text-sm text-slate-900">3. Annual Reflection &amp; Closing</h3>
        <div><label class="font-semibold text-slate-600">Annual Reflection</label><textarea id="aa-reflection" rows="4" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1"></textarea></div>
        <div><label class="font-semibold text-slate-600">Closing</label><input type="text" id="aa-closing" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
      </div>
    </div>
  `;

  mount.innerHTML = "";
  mount.appendChild(subtabBar);
  mount.appendChild(sundayWrap);
  mount.appendChild(anchorPanel);
  ensureMonthlyCompassPanelUI(mount, subtabBar);
  ensureEditorInsightButton(subtabBar);
}
