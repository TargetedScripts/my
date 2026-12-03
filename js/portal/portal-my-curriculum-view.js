/*
Nama Script: js/portal/portal-my-curriculum-view.js
File Terkoneksi / Dipakai: ./portal-my-curriculum.js
Tujuan Script: Membangun elemen DOM sub-tab Curriculum di dalam My Portal (Monthly Themes, Weekly Themes Guideline, dan Daily Reflection).
*/

export function getOrCreateMyPortalCurriculumPanel(bodyEl) {
  if (!bodyEl) return null;
  let panel = document.getElementById("myportal-curriculum-subpanel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "myportal-curriculum-subpanel";
    panel.className = "hidden space-y-4";
    panel.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-sm text-slate-900">🎓 Curriculum Hub</h3>
            <p class="text-[11px] text-slate-500">Monthly Themes, Weekly Themes Guideline, and Daily Reflection.</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-curr-subtab="monthly" class="curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">📅 Monthly Themes</button>
            <button type="button" data-curr-subtab="weekly" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">🗓️ Weekly Themes Guideline</button>
            <button type="button" data-curr-subtab="daily-reflection" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">📖 Daily Reflection</button>
          </div>
        </div>
      </div>

      <div id="curr-subpanel-monthly" class="curr-subpanel space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-800">Monthly Themes</span>
          <select id="curr-year-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
            <option value="ALL">All Years</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>
        </div>
        <div id="curr-monthly-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
      </div>

      <div id="curr-subpanel-weekly" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-800">Weekly Themes Guideline</span>
          <select id="curr-weekly-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
            <option value="ALL">All Months</option>
            <option value="2026-11">2026-11</option>
            <option value="2026-12">2026-12</option>
            <option value="2027-01">2027-01</option>
          </select>
        </div>
        <div id="curr-weekly-list" class="space-y-3"></div>
      </div>

      <div id="curr-subpanel-daily-reflection" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="font-bold text-sm text-slate-900">📖 Daily Reflection Manager</h4>
              <p class="text-[11px] text-slate-500">Single entry, bulk import, search, and delete daily reflections.</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="curr-ref-seed-novdec-btn" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs">⚡ Seed Nov 20–Dec 31, 2026</button>
              <span id="curr-ref-status" class="text-[11px] font-semibold text-emerald-700"></span>
            </div>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <form id="form-curr-reflection" class="space-y-2.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div class="flex items-center justify-between">
                <h5 id="curr-ref-form-title" class="font-bold text-slate-900">➕ Single Entry / Edit Reflection</h5>
                <button type="button" id="curr-ref-reset-btn" class="text-[11px] text-slate-600 hover:underline">Reset</button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="date" id="curr-ref-date" required class="px-2.5 py-1.5 border rounded-lg bg-white" />
                <input type="text" id="curr-ref-verse" placeholder="Scripture / Verse" class="px-2.5 py-1.5 border rounded-lg bg-white" />
              </div>
              <input type="text" id="curr-ref-title" required placeholder="Reflection Title" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
              <textarea id="curr-ref-body" rows="4" required placeholder="Reflection text..." class="w-full px-2.5 py-1.5 border rounded-lg bg-white"></textarea>
              <input type="text" id="curr-ref-prayer" placeholder="Prayer (Optional)" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
              <button type="submit" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">💾 Save Daily Reflection</button>
            </form>
            <div class="space-y-2.5 bg-amber-50/50 p-3.5 rounded-xl border border-amber-200 text-xs">
              <div class="flex items-center justify-between gap-2">
                <h5 class="font-bold text-slate-900">⚡ Bulk Import / Batch Update</h5>
                <button type="button" id="curr-ref-sample-btn" class="text-[11px] font-semibold text-amber-900 hover:underline">Insert Sample</button>
              </div>
              <textarea id="curr-ref-bulk-input" rows="8" placeholder='[{"date":"2026-12-31","title":"...","scripture":"...","reflection":"...","prayer":"..."}]' class="w-full px-2.5 py-2 border border-amber-300 rounded-lg font-mono text-[11px] bg-white"></textarea>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" id="curr-ref-bulk-save-btn" class="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs">🚀 Save Bulk Reflections</button>
                <button type="button" id="curr-ref-bulk-clear-btn" class="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs">Clear</button>
              </div>
            </div>
          </div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h5 class="font-bold text-sm text-slate-900">🔎 Query &amp; Daily Reflections List</h5>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <select id="curr-ref-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
                <option value="ALL">All Periods</option>
                <option value="2026-11">November 2026</option>
                <option value="2026-12" selected>December 2026</option>
                <option value="2027-01">January 2027</option>
              </select>
              <input type="search" id="curr-ref-search" placeholder="Search date, title, verse..." class="px-2.5 py-1.5 border rounded-lg bg-white text-xs w-52" />
              <button type="button" id="curr-ref-refresh-btn" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs">↻ Refresh</button>
            </div>
          </div>
          <div id="curr-ref-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        </div>
      </div>
    `;
    bodyEl.appendChild(panel);
  }
  return panel;
}
