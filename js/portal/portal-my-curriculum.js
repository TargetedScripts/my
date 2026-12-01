/*
Nama Script: js/portal/portal-my-curriculum.js
File Terkoneksi / Dipakai: js/portal/portal-my-subtabs.js, ../curriculum/curriculum-data.js, ../firebase-config.js
Tujuan Script: Merender dan mengelola aksi simpan, edit, hapus, filter tahun, dan seed pada panel Monthly Themes di My Portal.
*/

import { db } from "../firebase-config.js";
import { doc, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
  getMergedMonthlyThemes,
  seed2026MonthlyThemes,
  seedNovDec2026WeeklyGuidelines,
  seed2027FullCurriculum
} from "../curriculum/curriculum-data.js";

const currViewState = {
  yearFilter: "ALL",
  editingKey: "",
  statusMsg: ""
};

function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderMonthlyCard(item) {
  const key = item.month_key || item.id || "";
  return `
    <div class="p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-2 text-xs">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="px-2 py-0.5 rounded bg-slate-900 text-amber-400 font-mono font-bold text-[10px]">${esc(key)}</span>
          ${item.phase ? `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold text-[10px]">${esc(item.phase)}</span>` : ""}
        </div>
        <div class="flex items-center gap-2 font-semibold">
          <button type="button" data-edit-theme="${esc(key)}" class="text-blue-600 hover:underline">Edit</button>
          <button type="button" data-delete-theme="${esc(key)}" class="text-red-600 hover:underline">Delete</button>
        </div>
      </div>
      <h4 class="font-bold text-sm text-slate-900">${esc(item.title || "")}</h4>
      ${item.subtitle ? `<p class="text-[11px] text-slate-600">${esc(item.subtitle)}</p>` : ""}
      ${(item.passages || item.scripture) ? `<p class="text-[11px] font-semibold text-amber-800">📖 ${esc(item.passages || "")}${item.scripture ? ` • Verse: ${esc(item.scripture)}` : ""}</p>` : ""}
      ${item.synopsis ? `<p class="text-slate-700 leading-relaxed">${esc(item.synopsis)}</p>` : ""}
      ${item.preacher_guide ? `<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700"><strong>Preacher Guideline:</strong> ${esc(item.preacher_guide)}</div>` : ""}
      <div class="flex flex-wrap gap-1.5 pt-0.5">
        ${item.topic ? `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold text-[10px]">Topic: ${esc(item.topic)}</span>` : ""}
        ${item.keyword ? `<span class="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-semibold text-[10px]">Keyword: ${esc(item.keyword)}</span>` : ""}
        ${item.notable_events ? `<span class="px-2 py-0.5 rounded bg-purple-50 text-purple-900 font-semibold text-[10px]">Events: ${esc(item.notable_events)}</span>` : ""}
      </div>
    </div>
  `;
}

export function renderCurriculumSubtabPanel(portalState) {
  const allMonths = getMergedMonthlyThemes(portalState.months);
  const years = [...new Set(allMonths.map(m => String(m.month_key || m.id || "").slice(0, 4)).filter(Boolean))].sort().reverse();
  const filtered = currViewState.yearFilter && currViewState.yearFilter !== "ALL"
    ? allMonths.filter(m => String(m.month_key || m.id || "").startsWith(`${currViewState.yearFilter}-`))
    : allMonths;
  const e = allMonths.find(m => (m.month_key || m.id) === currViewState.editingKey) || {};

  return `
    <div id="myportal-curriculum-host" class="space-y-4 text-xs">
      <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-5 rounded-2xl shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1">
          <p class="text-[10px] uppercase tracking-widest font-extrabold text-amber-400">CURRICULUM • PREACHER SERMON GUIDELINE (2026 &amp; 2027)</p>
          <h2 class="text-xl sm:text-2xl font-extrabold">Monthly &amp; Weekly Themes for Preachers</h2>
          <p class="text-xs text-slate-300">Sermon preparation guidelines separate from website &amp; newsletter publishing in Media &amp; Services</p>
          <p id="curr-status-banner" class="text-[11px] font-semibold text-emerald-300 pt-1">${esc(currViewState.statusMsg)}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0 font-bold">
          <button type="button" id="btn-seed-2026-months" class="px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white">⚡ Seed 2026 Months</button>
          <button type="button" id="btn-seed-novdec-weeks" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white">⚡ Seed Nov–Dec 2026 Weeks</button>
          <button type="button" id="btn-seed-2027-all" class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950">⚡ Seed 2027 (Months + Sundays)</button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button type="button" data-curr-subtab="monthly" class="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold shadow-sm">📅 Monthly Themes</button>
        <button type="button" data-curr-subtab="weekly" class="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold">🗓️ Weekly Themes Guideline</button>
        <button type="button" data-curr-subtab="reflection" class="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold">📖 Daily Reflection</button>
        <button type="button" data-curr-subtab="dj" class="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold">🎓 DJ Class</button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form id="form-curr-monthly-theme" class="lg:col-span-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5 self-start">
          <div class="flex items-center justify-between">
            <h3 class="font-bold text-sm text-slate-900">${e.month_key || e.id ? "Edit Monthly Theme" : "+ Add / Edit Monthly Theme (Preacher Guideline)"}</h3>
            <button type="button" id="btn-reset-monthly-theme" class="text-[11px] text-slate-500 hover:underline">Reset</button>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="block font-semibold text-slate-700 mb-1">Month Key (YYYY-MM) *</label><input id="mt-key" type="text" required value="${esc(e.month_key || e.id || "")}" placeholder="2027-01" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
            <div><label class="block font-semibold text-slate-700 mb-1">Month Name</label><input id="mt-month-name" type="text" value="${esc(e.month_name || "")}" placeholder="January" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          </div>
          <div><label class="block font-semibold text-slate-700 mb-1">Phase / Series</label><input id="mt-phase" type="text" value="${esc(e.phase || "")}" placeholder="PHASE 1: SEE (Jan–Apr 2027)" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-semibold text-slate-700 mb-1">Monthly Theme Title *</label><input id="mt-title" type="text" required value="${esc(e.title || "")}" placeholder="GOD SEES OUR CRY" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div><label class="block font-semibold text-slate-700 mb-1">Subtitle / Focus</label><input id="mt-subtitle" type="text" value="${esc(e.subtitle || "")}" placeholder="Monthly focus / subtitle" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="block font-semibold text-slate-700 mb-1">Passages</label><input id="mt-passages" type="text" value="${esc(e.passages || "")}" placeholder="Exodus 1–3" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
            <div><label class="block font-semibold text-slate-700 mb-1">Scripture</label><input id="mt-scripture" type="text" value="${esc(e.scripture || "")}" placeholder="Exodus 1–3" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          </div>
          <div><label class="block font-semibold text-slate-700 mb-1">Synopsis</label><textarea id="mt-synopsis" rows="3" placeholder="Monthly theme synopsis..." class="w-full px-3 py-2 rounded-xl border border-slate-300">${esc(e.synopsis || e.description || "")}</textarea></div>
          <div><label class="block font-semibold text-slate-700 mb-1">Preacher Sermon Guideline</label><textarea id="mt-guideline" rows="3" placeholder="Sermon preparation notes for preachers..." class="w-full px-3 py-2 rounded-xl border border-slate-300">${esc(e.preacher_guide || e.preacher_guideline || "")}</textarea></div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="block font-semibold text-slate-700 mb-1">Topic / Pillar</label><input id="mt-topic" type="text" value="${esc(e.topic || e.pillar || "")}" placeholder="Compassionate Awareness" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
            <div><label class="block font-semibold text-slate-700 mb-1">Keyword</label><input id="mt-keyword" type="text" value="${esc(e.keyword || "")}" placeholder="Planning, Reflection" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          </div>
          <div><label class="block font-semibold text-slate-700 mb-1">Notable Events</label><input id="mt-events" type="text" value="${esc(e.notable_events || "")}" placeholder="Christmas, End of Year" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
          <div class="flex justify-end pt-1"><button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl">💾 Save Theme</button></div>
        </form>

        <div class="lg:col-span-8 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <h3 class="font-bold text-sm text-slate-900">Monthly Themes List</h3>
            <select id="curr-theme-year-filter" class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="ALL">All Years (2026 &amp; 2027)</option>
              ${years.map(y => `<option value="${esc(y)}" ${currViewState.yearFilter === y ? "selected" : ""}>${esc(y)}</option>`).join("")}
            </select>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${filtered.length ? filtered.map(renderMonthlyCard).join("") : `<p class="text-slate-500 col-span-full">No monthly themes available for this filter.</p>`}
          </div>
        </div>
      </div>
    </div>
  `;
}

function redrawMonthly(portalState) {
  const host = document.getElementById("myportal-curriculum-host");
  if (host) host.outerHTML = renderCurriculumSubtabPanel(portalState);
}

export function bindCurriculumSubtabEvents(portalState) {
  const selfBody = document.getElementById("member-selfservice-body");
  if (!selfBody || selfBody.dataset.currMonthlyBound) return;
  selfBody.dataset.currMonthlyBound = "true";

  selfBody.addEventListener("click", async e => {
    if (!document.getElementById("myportal-curriculum-host")) return;
    if (e.target.closest("#btn-seed-2026-months")) {
      currViewState.statusMsg = "Seeding 2026 monthly themes...";
      redrawMonthly(portalState);
      const count = await seed2026MonthlyThemes().catch(() => 0);
      currViewState.statusMsg = count ? `Seeded ${count} monthly themes for 2026.` : "Failed to seed 2026 monthly themes.";
      redrawMonthly(portalState);
    } else if (e.target.closest("#btn-seed-novdec-weeks")) {
      currViewState.statusMsg = "Seeding Nov–Dec 2026 weekly guidelines...";
      redrawMonthly(portalState);
      const count = await seedNovDec2026WeeklyGuidelines().catch(() => 0);
      currViewState.statusMsg = count ? `Seeded ${count} weekly guidelines for Nov–Dec 2026.` : "Failed to seed Nov–Dec 2026 weekly guidelines.";
      redrawMonthly(portalState);
    } else if (e.target.closest("#btn-seed-2027-all")) {
      currViewState.statusMsg = "Seeding 2027 months & Sunday guidelines...";
      redrawMonthly(portalState);
      const res = await seed2027FullCurriculum().catch(() => null);
      currViewState.statusMsg = res ? `Seeded ${res.months} months and ${res.weeks} Sundays for 2027.` : "Failed to seed 2027 curriculum.";
      redrawMonthly(portalState);
    } else if (e.target.closest("#btn-reset-monthly-theme")) {
      currViewState.editingKey = "";
      currViewState.statusMsg = "";
      redrawMonthly(portalState);
    } else if (e.target.closest("button[data-edit-theme]")) {
      currViewState.editingKey = e.target.closest("button[data-edit-theme]").dataset.editTheme || "";
      redrawMonthly(portalState);
    } else if (e.target.closest("button[data-delete-theme]")) {
      const key = e.target.closest("button[data-delete-theme]").dataset.deleteTheme || "";
      if (!key || !confirm(`Delete monthly theme ${key}?`)) return;
      await deleteDoc(doc(db, "monthly_themes", key)).catch(err => console.error("[portal-my-curriculum] Delete error:", err));
      portalState.months = (portalState.months || []).filter(m => (m.month_key || m.id) !== key);
      if (currViewState.editingKey === key) currViewState.editingKey = "";
      currViewState.statusMsg = `Deleted ${key}.`;
      redrawMonthly(portalState);
    }
  });

  selfBody.addEventListener("change", e => {
    if (e.target.id === "curr-theme-year-filter") {
      currViewState.yearFilter = e.target.value || "ALL";
      redrawMonthly(portalState);
    }
  });

  selfBody.addEventListener("submit", async e => {
    if (e.target.id !== "form-curr-monthly-theme") return;
    e.preventDefault();
    const monthKey = document.getElementById("mt-key")?.value.trim() || "";
    const title = document.getElementById("mt-title")?.value.trim() || "";
    if (!monthKey || !title) return;
    const is2027 = monthKey.startsWith("2027-");
    const payload = {
      month_key: monthKey,
      month_name: document.getElementById("mt-month-name")?.value.trim() || "",
      phase: document.getElementById("mt-phase")?.value.trim() || (is2027 ? "2027 • ALIGN IN PURPOSE" : "2026 • GENESIS"),
      annual_theme: is2027 ? "Align in Purpose" : "Align in Promise",
      book: is2027 ? "Exodus" : "Genesis",
      title,
      subtitle: document.getElementById("mt-subtitle")?.value.trim() || "",
      passages: document.getElementById("mt-passages")?.value.trim() || "",
      scripture: document.getElementById("mt-scripture")?.value.trim() || "",
      synopsis: document.getElementById("mt-synopsis")?.value.trim() || "",
      preacher_guide: document.getElementById("mt-guideline")?.value.trim() || "",
      topic: document.getElementById("mt-topic")?.value.trim() || "",
      keyword: document.getElementById("mt-keyword")?.value.trim() || "",
      notable_events: document.getElementById("mt-events")?.value.trim() || "",
      status: "Published",
      updated_at: serverTimestamp()
    };
    await setDoc(doc(db, "monthly_themes", monthKey), payload, { merge: true }).catch(err => console.error("[portal-my-curriculum] Save error:", err));
    const idx = (portalState.months || []).findIndex(m => (m.month_key || m.id) === monthKey);
    if (idx >= 0) portalState.months[idx] = { ...portalState.months[idx], id: monthKey, ...payload };
    else portalState.months.push({ id: monthKey, ...payload });
    currViewState.editingKey = "";
    currViewState.statusMsg = `Saved ${monthKey}.`;
    redrawMonthly(portalState);
  });
}
