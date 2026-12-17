/**
 * Nama Script: js/portal/portal-my-curriculum-view.js
 * File Terkoneksi / Dipakai: ./portal-my-curriculum.js, ./portal-reflection-modal.js, ../curriculum/curriculum-reflections.js, ../curriculum/curriculum-reflections-events.js
 * Tujuan Script: Membangun struktur DOM sub-tab Curriculum di My Portal lengkap dengan indikator ketersediaan data,
 *                filter bulan, preset 7 hari (Next Mon–Sun), dan input rentang tanggal custom di header Query & Daily Reflections List.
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
            <h3 class="font-bold text-sm text-slate-900">Curriculum Hub</h3>
            <p class="text-[11px] text-slate-500">Monthly Themes, Weekly Themes Guideline, and Daily Reflection.</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-curr-subtab="monthly" class="curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">Monthly Themes</button>
            <button type="button" data-curr-subtab="weekly" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">Weekly Themes Guideline</button>
            <button type="button" data-curr-subtab="daily-reflection" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">Daily Reflection</button>
          </div>
        </div>
      </div>

      <div id="curr-subpanel-monthly" class="curr-subpanel space-y-4">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div id="curr-monthly-editor-card" class="hidden lg:col-span-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <h4 id="curr-monthly-form-title" class="font-bold text-sm text-slate-900">Add / Edit Monthly Theme</h4>
              <button type="button" id="curr-m-reset-btn" class="text-[11px] text-slate-600 hover:underline font-semibold">Reset</button>
            </div>
            <form id="form-curr-monthly" class="space-y-2">
              <div class="grid grid-cols-2 gap-2">
                <div><label class="font-semibold text-slate-700">Month Key (YYYY-MM) *</label><input type="text" id="curr-m-key" required placeholder="2027-01" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
                <div><label class="font-semibold text-slate-700">Month Name</label><input type="text" id="curr-m-name" placeholder="January" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
              </div>
              <div><label class="font-semibold text-slate-700">Phase / Series</label><input type="text" id="curr-m-phase" placeholder="2027 • Align in Purpose" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
              <div><label class="font-semibold text-slate-700">Monthly Theme Title *</label><input type="text" id="curr-m-title" required placeholder="Begin to See" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5 font-semibold" /></div>
              <div><label class="font-semibold text-slate-700">Subtitle / Focus</label><input type="text" id="curr-m-subtitle" placeholder="Exodus • Align in Purpose" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
              <div class="grid grid-cols-2 gap-2">
                <div><label class="font-semibold text-slate-700">Passages</label><input type="text" id="curr-m-passages" placeholder="Exodus 1-2" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
                <div><label class="font-semibold text-slate-700">Scripture</label><input type="text" id="curr-m-scripture" placeholder="Mat 6:22" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
              </div>
              <div><label class="font-semibold text-slate-700">Synopsis</label><textarea id="curr-m-synopsis" rows="3" placeholder="Synopsis..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea></div>
              <div><label class="font-semibold text-slate-700">Preacher Sermon Guideline</label><textarea id="curr-m-guideline" rows="2" placeholder="Preacher guideline..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5"></textarea></div>
              <div class="grid grid-cols-2 gap-2">
                <div><label class="font-semibold text-slate-700">Topic / Pillar</label><input type="text" id="curr-m-topic" placeholder="Vision (Mat 6:22)" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
                <div><label class="font-semibold text-slate-700">Keyword</label><input type="text" id="curr-m-keyword" placeholder="Vision, Purpose" class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
              </div>
              <div><label class="font-semibold text-slate-700">Notable Events</label><input type="text" id="curr-m-events" placeholder="New Year, iDeclare..." class="w-full px-2.5 py-1.5 border rounded-lg mt-0.5" /></div>
              <div class="flex items-center justify-between gap-2 pt-1">
                <span id="curr-monthly-editing-badge" class="text-[11px] font-semibold text-emerald-700"></span>
                <button type="submit" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold rounded-lg text-xs">Save Theme</button>
              </div>
              <p id="curr-monthly-status" class="text-xs font-semibold text-emerald-700"></p>
            </form>
          </div>
          <div class="lg:col-span-8 space-y-3">
            <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-bold text-sm text-slate-800">Monthly Themes List</span>
              <select id="curr-year-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
                <option value="ALL">All Years (2026–2029)</option>
                <option value="2026">2026 — Align in Promise</option>
                <option value="2027">2027 — Align in Purpose</option>
                <option value="2028">2028 — Align in Principle</option>
                <option value="2029">2029 — Align in Power</option>
              </select>
            </div>
            <div id="curr-monthly-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
          </div>
        </div>
      </div>

      <div id="curr-subpanel-weekly" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-800">Weekly Themes Guideline</span>
          <select id="curr-weekly-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
            <option value="ALL">All Months</option>
            <option value="2026-11">2026-11</option>
            <option value="2026-12">2026-12</option>
            <option value="2027-01">2027-01</option>
            <option value="2027-02">2027-02</option>
            <option value="2027-03">2027-03</option>
            <option value="2027-04">2027-04</option>
            <option value="2027-05">2027-05</option>
            <option value="2027-06">2027-06</option>
            <option value="2027-07">2027-07</option>
            <option value="2027-08">2027-08</option>
            <option value="2027-09">2027-09</option>
            <option value="2027-10">2027-10</option>
            <option value="2027-11">2027-11</option>
            <option value="2027-12">2027-12</option>
          </select>
        </div>
        <div id="curr-weekly-list" class="space-y-3"></div>
      </div>

      <div id="curr-subpanel-daily-reflection" class="curr-subpanel hidden space-y-4">
        <span id="curr-ref-status" class="hidden"></span>
        <form id="form-curr-reflection" class="hidden"></form>
        <input type="hidden" id="curr-ref-date" /><input type="hidden" id="curr-ref-verse" /><input type="hidden" id="curr-ref-title" />
        <textarea id="curr-ref-body" class="hidden"></textarea><input type="hidden" id="curr-ref-prayer" />
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <h5 class="font-bold text-sm text-slate-900">Query &amp; Daily Reflections List</h5>
              <span id="curr-ref-available-badge" class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">Available up to: —</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <select id="curr-ref-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
                <option value="NEXT_4_DAYS" selected>Next 4 Days (Today + 3)</option>
                <option value="CUSTOM_RANGE">Custom Date Range</option>
                <option value="ALL">All Periods</option>
              </select>
              <input type="search" id="curr-ref-search" placeholder="Search date, title, verse..." class="px-2.5 py-1.5 border rounded-lg bg-white text-xs w-52" />
              <button type="button" id="curr-ref-refresh-btn" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs">Refresh</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <button type="button" id="curr-ref-next-week-btn" class="px-2.5 py-1.5 rounded-lg bg-slate-900 text-amber-400 font-semibold hover:bg-slate-800">Next Mon–Sun (7d)</button>
            <label class="flex items-center gap-1.5 text-slate-600">
              <span>From:</span>
              <input type="date" id="curr-ref-date-from" class="px-2 py-1 border border-slate-300 rounded-lg bg-white text-xs" />
            </label>
            <label class="flex items-center gap-1.5 text-slate-600">
              <span>To:</span>
              <input type="date" id="curr-ref-date-to" class="px-2 py-1 border border-slate-300 rounded-lg bg-white text-xs" />
            </label>
            <button type="button" id="curr-ref-clear-range-btn" class="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium">Reset 4d</button>
            <span id="curr-ref-active-range" class="text-[11px] font-semibold text-indigo-700"></span>
          </div>
          <div id="curr-ref-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        </div>
      </div>
    `;
    bodyEl.appendChild(panel);
  }
  return panel;
}
