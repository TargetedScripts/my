/*
Nama Script: js/portal/portal-my-curriculum.js
File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-member-events.js, js/ui-curriculum.js, js/curriculum/curriculum-themes-ui.js, js/curriculum/curriculum-reflections-ui.js, js/curriculum/curriculum-dj-ui.js
Tujuan Script: Menyediakan dan merender sub-tab Curriculum di dalam My Portal (Monthly Themes, Weekly Guidelines, Daily Reflections, dan DJ Classes).
*/

import { refreshCurriculumData } from "../ui-curriculum.js";
import { renderMonthlyThemes, renderWeeklyThemes, bindThemeEvents } from "../curriculum/curriculum-themes-ui.js";
import { renderDailyReflectionsList, bindReflectionEvents } from "../curriculum/curriculum-reflections-ui.js";
import { renderDJClasses, bindDjClassEvents } from "../curriculum/curriculum-dj-ui.js";

let currPanelState = {
  monthlyItems: [],
  weeklyItems: [],
  dailyReflections: [],
  djClasses: [],
  activeSubtab: "monthly",
  activeDjClass: "come",
  editingChapterIdx: null,
  yearFilter: "ALL",
  weeklyMonthFilter: "ALL",
  reflectionMonthFilter: "2026-12",
  reflectionSearch: "",
  bound: false
};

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
            <h3 class="font-bold text-sm text-slate-900">🎓 Curriculum Management</h3>
            <p class="text-[11px] text-slate-500">Manage Monthly Themes, Weekly Guidelines, Daily Reflections, and DJ Classes (Come, Grow, Serve, Lead).</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="curr-seed-2026-btn" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs">⚡ Seed 2026 Themes</button>
            <button type="button" id="curr-seed-2027-btn" class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">⚡ Seed 2027 Curriculum</button>
            <span id="curr-status" class="text-[11px] font-semibold text-emerald-700"></span>
          </div>
        </div>
        <div class="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          <button type="button" data-curr-subtab="monthly" class="curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold">📅 Monthly Themes</button>
          <button type="button" data-curr-subtab="weekly" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">🗓️ Weekly Guidelines</button>
          <button type="button" data-curr-subtab="daily-reflection" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">📖 Daily Reflection</button>
          <button type="button" data-curr-subtab="dj-class" class="curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold">🎓 DJ Class</button>
        </div>
      </div>

      <div id="curr-subpanel-monthly" class="curr-subpanel space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-bold text-slate-800">Monthly Themes &amp; Speaker Guidelines</span>
          <select id="curr-year-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
            <option value="ALL">All Years</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>
        </div>
        <div id="curr-monthly-list" class="grid grid-cols-1 md:grid-cols-2 gap-3"></div>
        <form id="form-curr-monthly" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-xs">
          <div class="flex items-center justify-between">
            <h4 id="curr-form-title" class="font-bold text-slate-900">➕ Add / Edit Monthly Theme</h4>
            <button type="button" id="curr-reset-btn" class="text-[11px] text-slate-600 hover:underline">Reset</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input type="text" id="curr-month-key" required placeholder="Month Key (e.g., 2027-02)" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="curr-month-name" required placeholder="Month Name (e.g., February)" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="curr-phase" placeholder="Phase" class="px-2.5 py-1.5 border rounded-lg" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input type="text" id="curr-title" required placeholder="Theme Title" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="curr-subtitle" placeholder="Subtitle / Focus" class="px-2.5 py-1.5 border rounded-lg" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input type="text" id="curr-passages" placeholder="Passages" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="curr-scripture" placeholder="Key Scripture" class="px-2.5 py-1.5 border rounded-lg" />
          </div>
          <textarea id="curr-synopsis" rows="2" placeholder="Synopsis" class="w-full px-2.5 py-1.5 border rounded-lg"></textarea>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input type="text" id="curr-topic" placeholder="Topic / Pillar" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="curr-keyword" placeholder="Keyword" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="curr-events" placeholder="Notable Events" class="px-2.5 py-1.5 border rounded-lg" />
          </div>
          <input type="text" id="curr-preacher-guide" placeholder="Speaker Guideline" class="w-full px-2.5 py-1.5 border rounded-lg" />
          <button type="submit" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">💾 Save Monthly Theme</button>
        </form>
      </div>

      <div id="curr-subpanel-weekly" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <button type="button" id="curr-seed-nov-dec-btn" class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">⚡ Seed Nov &amp; Dec 2026</button>
            <span id="curr-weekly-status" class="text-[11px] font-semibold text-emerald-700"></span>
          </div>
          <select id="curr-weekly-month-filter" class="px-2.5 py-1.5 border rounded-lg bg-white text-xs font-semibold">
            <option value="ALL">All Months</option>
            <option value="2026-11">2026-11</option>
            <option value="2026-12">2026-12</option>
            <option value="2027-01">2027-01</option>
          </select>
        </div>
        <div id="curr-weekly-list" class="space-y-3"></div>
        <form id="form-curr-weekly" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-xs">
          <div class="flex items-center justify-between">
            <h4 id="curr-weekly-form-title" class="font-bold text-slate-900">➕ Add / Edit Weekly Guideline</h4>
            <button type="button" id="curr-weekly-reset-btn" class="text-[11px] text-slate-600 hover:underline">Reset</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input type="date" id="wk-guide-date" required class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="wk-guide-month" placeholder="Month Key (YYYY-MM)" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="wk-guide-label" placeholder="Week Label" class="px-2.5 py-1.5 border rounded-lg" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input type="text" id="wk-guide-speaker" placeholder="Speaker Guideline" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="wk-guide-title" required placeholder="Weekly Sermon Title" class="px-2.5 py-1.5 border rounded-lg" />
          </div>
          <input type="text" id="wk-guide-monthly-focus" placeholder="Monthly Focus" class="w-full px-2.5 py-1.5 border rounded-lg" />
          <input type="text" id="wk-guide-flow" placeholder="Flow Position" class="w-full px-2.5 py-1.5 border rounded-lg" />
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input type="text" id="wk-guide-reading" placeholder="Scripture Reading" class="px-2.5 py-1.5 border rounded-lg" />
            <input type="text" id="wk-guide-verse" placeholder="Key Verse" class="px-2.5 py-1.5 border rounded-lg" />
          </div>
          <input type="text" id="wk-guide-connection" placeholder="Connection to Monthly Theme" class="w-full px-2.5 py-1.5 border rounded-lg" />
          <textarea id="wk-guide-winning" rows="3" placeholder="Winning Point / Sermon Guideline" class="w-full px-2.5 py-1.5 border rounded-lg"></textarea>
          <button type="submit" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">💾 Save Weekly Guideline</button>
        </form>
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

      <div id="curr-subpanel-dj-class" class="curr-subpanel hidden space-y-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="font-bold text-sm text-slate-900">🎓 Discipleship Journey (DJ) Classes</h4>
              <p class="text-[11px] text-slate-500">4 classes: <strong>Come</strong>, <strong>Grow</strong>, <strong>Serve</strong>, and <strong>Lead</strong>.</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="curr-dj-seed-btn" class="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">⚡ Seed Default 4 DJ Classes</button>
              <span id="curr-dj-status" class="text-[11px] font-semibold text-emerald-700"></span>
            </div>
          </div>
          <div id="curr-dj-class-tabs" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1"></div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="lg:col-span-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
            <div class="border-b border-slate-100 pb-3 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span id="curr-dj-active-badge" class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">CLASS • COME</span>
                <span id="curr-dj-chapter-count" class="text-[11px] font-semibold text-slate-500">0 Chapters</span>
              </div>
              <h5 id="curr-dj-active-title" class="font-bold text-base text-slate-900">Come</h5>
              <p id="curr-dj-active-tagline" class="text-xs font-medium text-amber-800"></p>
              <p id="curr-dj-active-desc" class="text-xs text-slate-600 leading-relaxed"></p>
            </div>
            <div id="curr-dj-chapters-list" class="space-y-2"></div>
          </div>
          <form id="form-curr-dj-chapter" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5 text-xs h-fit">
            <div class="flex items-center justify-between">
              <h5 id="curr-dj-form-title" class="font-bold text-slate-900">➕ Add / Edit Chapter</h5>
              <button type="button" id="curr-dj-chapter-reset-btn" class="text-[11px] text-slate-600 hover:underline">Reset</button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input type="number" min="1" id="curr-dj-chap-no" required placeholder="Chapter No." class="px-2.5 py-1.5 border rounded-lg bg-white" />
              <input type="text" id="curr-dj-chap-page" placeholder="Page (Optional)" class="px-2.5 py-1.5 border rounded-lg bg-white" />
            </div>
            <input type="text" id="curr-dj-chap-title" required placeholder="Chapter Title" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
            <textarea id="curr-dj-chap-summary" rows="3" placeholder="Summary / Focus (Optional)" class="w-full px-2.5 py-1.5 border rounded-lg bg-white"></textarea>
            <input type="text" id="curr-dj-chap-notes" placeholder="Notes / Key Verse (Optional)" class="w-full px-2.5 py-1.5 border rounded-lg bg-white" />
            <button type="submit" class="w-full px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">💾 Save Chapter to Class</button>
          </form>
        </div>
      </div>
    `;
    bodyEl.appendChild(panel);
  }
  return panel;
}

function switchInternalCurrSubtab(subtab) {
  const target = subtab || "monthly";
  currPanelState.activeSubtab = target;
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subtab").forEach(btn => {
    const active = btn.dataset.currSubtab === target;
    btn.className = active
      ? "curr-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold"
      : "curr-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
  });
  document.querySelectorAll("#myportal-curriculum-subpanel .curr-subpanel").forEach(p => {
    p.classList.toggle("hidden", p.id !== `curr-subpanel-${target}`);
  });
}

async function reloadMyPortalCurriculumData() {
  await refreshCurriculumData(currPanelState);
  renderMonthlyThemes(currPanelState);
  renderWeeklyThemes(currPanelState);
  renderDailyReflectionsList(currPanelState);
  renderDJClasses(currPanelState);
}

export async function renderMyPortalCurriculumSubtab(bodyEl) {
  const panel = getOrCreateMyPortalCurriculumPanel(bodyEl);
  if (!panel) return;
  panel.classList.remove("hidden");
  switchInternalCurrSubtab(currPanelState.activeSubtab);

  if (!currPanelState.bound) {
    currPanelState.bound = true;
    panel.addEventListener("click", e => {
      const subBtn = e.target.closest(".curr-subtab");
      if (subBtn?.dataset.currSubtab) switchInternalCurrSubtab(subBtn.dataset.currSubtab);
    });
    bindThemeEvents(currPanelState, reloadMyPortalCurriculumData);
    bindReflectionEvents(currPanelState, reloadMyPortalCurriculumData);
    bindDjClassEvents(currPanelState, reloadMyPortalCurriculumData);
  }

  await reloadMyPortalCurriculumData();
}

export function hideMyPortalCurriculumSubtab() {
  document.getElementById("myportal-curriculum-subpanel")?.classList.add("hidden");
}
