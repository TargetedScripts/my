/*
Nama Script: js/content/content-service-tabs-ui.js
File Terkoneksi / Dipakai: js/ui-content.js, js/content/content-dom-builders.js
Tujuan Script: Menyediakan builder UI subtab Sunday Services, Sunday Service Archive, dan Sermon Archives agar tetap terpisah dan ringkas.
*/

import { findRealSubtabBar, safeInsertBefore } from "./content-dom-builders.js";

export function ensureSundayServicesStudioUI() {
  const bar = findRealSubtabBar();
  const mediaPanel = document.getElementById("subpanel-media");
  if (!bar || !mediaPanel || document.getElementById("subpanel-sunday")) return;

  const tab = document.createElement("button");
  tab.type = "button";
  tab.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  tab.dataset.subtab = "sunday";
  tab.textContent = "🎬 Sunday Services";
  bar.appendChild(tab);

  const panel = document.createElement("div");
  panel.id = "subpanel-sunday";
  panel.className = "content-subpanel hidden space-y-4";
  panel.innerHTML = `
    <div class="space-y-2.5"><div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">🎞️ Published Sunday Services</h3><div class="flex items-center gap-2"><input type="text" id="ss-filter-query" placeholder="Search date, title, preacher..." class="px-2.5 py-1 border rounded-lg text-xs bg-white" /><span id="ss-count-badge" class="text-xs text-slate-500"></span></div></div><div id="list-sunday-services" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div></div>
    <form id="form-sunday-service" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-xs">
      <div class="flex items-center justify-between"><h3 class="font-bold text-sm text-slate-900">🎬 Sunday Service Poster & Cinema Data</h3><button type="button" id="btn-reset-sunday-service" class="text-[11px] text-slate-500 hover:underline">New Entry</button></div>
      <input type="hidden" id="ss-edit-id" value="" />
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div><label class="font-semibold text-slate-600">Service Date *</label><input type="date" id="ss-date" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">Preacher *</label><input type="text" id="ss-speaker" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">Service Title *</label><input type="text" id="ss-title" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div><label class="font-semibold text-slate-600">Poster Image URL *</label><input type="url" id="ss-poster" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">YouTube URL</label><input type="url" id="ss-youtube" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
        <div><label class="font-semibold text-slate-600">Post URL</label><input type="url" id="ss-post" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      </div>
      <label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" id="ss-published" checked class="rounded border-slate-300" /><span class="font-semibold text-slate-700">Published in Public Gallery</span></label>
      <div class="flex items-center gap-2"><button type="submit" id="btn-save-sunday-service" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Sunday Service</button><span id="ss-status-msg" class="text-[11px] font-medium text-slate-600"></span></div>
    </form>
  `;
  mediaPanel.parentElement?.appendChild(panel);
}

export function ensureSundayServiceArchiveTabUI() {
  const bar = findRealSubtabBar();
  if (!bar || document.getElementById("subpanel-sunday-archive")) return;

  const tab = document.createElement("button");
  tab.type = "button";
  tab.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  tab.dataset.subtab = "sunday-archive";
  tab.textContent = "🎬 Sunday Service Archive";
  bar.appendChild(tab);

  const panel = document.createElement("div");
  panel.id = "subpanel-sunday-archive";
  panel.className = "content-subpanel hidden space-y-4 text-xs mt-4";
  panel.innerHTML = `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between"><h3 class="font-bold text-sm text-slate-900">🗂️ Sunday Service Archive Inquiry</h3><span id="ssa-count-badge" class="text-xs font-semibold text-slate-500"></span></div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input type="text" id="ssa-search-input" placeholder="Search date, sermon title, preacher, link..." class="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white" />
        <select id="ssa-status-filter" class="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"><option value="ALL">All Status</option><option value="PUBLISHED">Published Only</option><option value="DRAFT">Draft Only</option></select>
      </div>
      <div id="ssa-archive-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
    </div>
    <form id="ssa-archive-form" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between"><h3 id="ssa-form-heading" class="font-bold text-sm text-slate-900">➕ Add Sunday Service Archive</h3><button type="button" id="ssa-btn-reset" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs">New Entry</button></div>
      <input type="hidden" id="ssa-edit-id" value="" />
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><label class="font-semibold text-slate-700">Service Date *</label><input type="date" id="ssa-date" required class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
        <div><label class="font-semibold text-slate-700">Sermon Title *</label><input type="text" id="ssa-title" required class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-semibold" /></div>
        <div><label class="font-semibold text-slate-700">Preacher / Speaker *</label><input type="text" id="ssa-speaker" required class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div><label class="font-semibold text-slate-700">YouTube Link</label><input type="url" id="ssa-youtube" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
        <div><label class="font-semibold text-slate-700">Post Link</label><input type="url" id="ssa-post" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
        <div><label class="font-semibold text-slate-700">Poster Image Link *</label><input type="url" id="ssa-poster" required class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-3"><label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" id="ssa-published" checked class="rounded border-slate-300" /><span class="font-semibold text-slate-700">Published</span></label><div class="flex items-center gap-3"><span id="ssa-status-msg" class="text-xs font-semibold text-emerald-700"></span><button type="submit" id="ssa-btn-save" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Archive</button></div></div>
    </form>
  `;
  bar.insertAdjacentElement("afterend", panel);
}

export function ensureSermonArchivesTabUI() {
  const bar = findRealSubtabBar();
  const mediaPanel = document.getElementById("subpanel-media");
  if (!bar || !mediaPanel || document.getElementById("subpanel-sermons")) return;

  const tab = document.createElement("button");
  tab.type = "button";
  tab.className = "content-subtab bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold";
  tab.dataset.subtab = "sermons";
  tab.textContent = "🎙️ Sermon Archives";
  const editorsPanel = document.getElementById("subpanel-editors");
  safeInsertBefore(bar, tab, editorsPanel && editorsPanel.parentNode === bar ? editorsPanel : null);

  const panel = document.createElement("div");
  panel.id = "subpanel-sermons";
  panel.className = "content-subpanel hidden grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs";
  panel.innerHTML = `
    <div class="lg:col-span-7 space-y-2.5"><div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-bold text-sm text-slate-900">🗂️ Sermon Archives</h3><div class="flex items-center gap-2"><select id="sa-type-filter" class="px-2.5 py-1 border rounded-lg text-xs bg-white"><option value="ALL">All Tags</option><option value="Sunday Service">Sunday Service</option><option value="Worship Night">Worship Night</option><option value="Prayer & Fasting">Prayer & Fasting</option><option value="Special Service">Special Service</option><option value="iCare / Fellowship">iCare / Fellowship</option></select><input type="text" id="sa-search-query" placeholder="Search..." class="px-2.5 py-1 border rounded-lg text-xs bg-white" /><span id="sa-count-badge" class="text-xs text-slate-500"></span></div></div><div id="list-sermon-archives" class="space-y-2.5"></div></div>
    <form id="form-sermon-archive" class="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 h-fit">
      <div class="flex items-center justify-between"><h3 id="sa-form-title" class="font-bold text-sm text-slate-900">🎙️ Add / Edit Sermon Archive</h3><button type="button" id="btn-reset-sermon-archive" class="text-[11px] text-slate-500 hover:underline">New</button></div>
      <input type="hidden" id="sa-edit-id" value="" />
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><div><label class="font-semibold text-slate-600">Date *</label><input type="date" id="sa-date" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div><div><label class="font-semibold text-slate-600">Service Tag *</label><select id="sa-type" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 bg-white"><option value="Sunday Service">Sunday Service</option><option value="Worship Night">Worship Night</option><option value="Prayer & Fasting">Prayer & Fasting</option><option value="Special Service">Special Service</option><option value="iCare / Fellowship">iCare / Fellowship</option></select></div></div>
      <div><label class="font-semibold text-slate-600">Sermon Title *</label><input type="text" id="sa-title" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 font-semibold" /></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><div><label class="font-semibold text-slate-600">Preacher *</label><input type="text" id="sa-speaker" required class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div><div><label class="font-semibold text-slate-600">Time</label><input type="time" id="sa-time" value="10:30" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div></div>
      <div><label class="font-semibold text-slate-600">YouTube URL</label><input type="url" id="sa-youtube" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      <div><label class="font-semibold text-slate-600">Poster Image URL</label><input type="url" id="sa-poster" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      <div><label class="font-semibold text-slate-600">Post URL</label><input type="url" id="sa-post" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
      <div><label class="font-semibold text-slate-600">Notes</label><textarea id="sa-notes" rows="2" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea></div>
      <div class="flex items-center justify-between"><button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Sermon Archive</button><span id="sa-status-msg" class="text-[11px] font-semibold text-emerald-700"></span></div>
    </form>
  `;
  mediaPanel.parentElement?.appendChild(panel);
}
