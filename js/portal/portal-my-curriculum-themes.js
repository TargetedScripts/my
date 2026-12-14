/**
 * Nama Script: js/portal/portal-my-curriculum-themes.js
 * File Terkoneksi / Dipakai: ./portal-my-curriculum.js, ../curriculum/curriculum-data.js, ../curriculum/curriculum-monthly-crud.js
 * Tujuan Script: Merender kartu Monthly Themes dalam tata letak full-width sejajar header/tanggal, membuka pop-up modal Edit/Add Monthly Theme, menangani aksi edit/hapus/simpan, dan merender Weekly Themes Guideline (default Current + Next Month) beserta badge ketersediaan.
 */

import { getMergedMonthlyThemes, formatDateDDMMYYYY } from "../curriculum/curriculum-data.js";
import {
  canEditMonthlyThemes, setMonthlyStatus, resetMonthlyThemeForm,
  populateMonthlyThemeForm, readMonthlyThemeForm, saveMonthlyThemeDoc, deleteMonthlyThemeDoc
} from "../curriculum/curriculum-monthly-crud.js";
import { getCurrentAndNextMonthKeysAuckland } from "./portal-my-curriculum.js";

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function expandContainerFullWidth(el) {
  if (!el || el.tagName === "HTML" || el.tagName === "BODY") return;
  Array.from(el.classList).forEach((cls) => {
    if (cls.startsWith("max-w-") || cls === "mx-auto") {
      el.classList.remove(cls);
    }
  });
  el.classList.add("w-full", "max-w-none");
  el.style.maxWidth = "none";
}

function applyFullWidthLayout(listEl) {
  if (!listEl) return;
  listEl.classList.remove("max-w-6xl", "max-w-5xl", "max-w-4xl", "mx-auto", "grid-cols-1", "sm:grid-cols-2", "lg:grid-cols-2");
  listEl.classList.add("w-full", "max-w-none", "grid", "grid-cols-1", "md:grid-cols-2", "xl:grid-cols-3", "gap-3.5");
  listEl.style.maxWidth = "none";
  listEl.style.width = "100%";

  const parent = listEl.parentElement;
  if (parent) {
    parent.classList.remove("lg:col-span-8", "lg:col-span-9", "md:col-span-8", "col-span-8");
    parent.classList.add("col-span-full", "w-full", "max-w-none");
    parent.style.maxWidth = "none";
  }

  const grandParent = parent?.parentElement;
  if (grandParent) {
    grandParent.classList.remove("lg:grid-cols-12", "md:grid-cols-12", "grid-cols-12");
    grandParent.classList.add("grid-cols-1", "w-full", "max-w-none");
    grandParent.style.maxWidth = "none";
  }

  let cur = grandParent?.parentElement;
  for (let i = 0; i < 6 && cur && cur.tagName !== "BODY"; i += 1) {
    expandContainerFullWidth(cur);
    if (cur.tagName === "MAIN") break;
    cur = cur.parentElement;
  }
}

function ensureWeeklyGuidelineHeaderInDom(listEl) {
  if (!listEl || document.getElementById("curr-weekly-guideline-header")) return;
  const header = document.createElement("div");
  header.id = "curr-weekly-guideline-header";
  header.className = "flex flex-wrap items-center justify-between gap-2 mb-3 w-full";
  header.innerHTML = `
    <div class="flex items-center gap-2 flex-wrap">
      <h5 class="font-bold text-sm text-slate-900">Weekly Themes Guideline</h5>
      <span id="curr-weekly-available-badge" class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Available up to: —</span>
    </div>
  `;
  listEl.parentElement?.insertBefore(header, listEl);
}

function syncWeeklyFilterDropdown(selectEl, state) {
  if (!selectEl) return state.weeklyMonthFilter || "CURRENT_NEXT_2_MONTHS";
  if (!selectEl.querySelector('option[value="CURRENT_NEXT_2_MONTHS"]')) {
    const opt = document.createElement("option");
    opt.value = "CURRENT_NEXT_2_MONTHS";
    opt.textContent = "Current & Next Month";
    selectEl.insertBefore(opt, selectEl.firstChild);
    selectEl.value = "CURRENT_NEXT_2_MONTHS";
    state.weeklyMonthFilter = "CURRENT_NEXT_2_MONTHS";
  }
  return selectEl.value || state.weeklyMonthFilter || "CURRENT_NEXT_2_MONTHS";
}

function removeLegacyLeftEditorCard(listEl) {
  document.getElementById("curr-monthly-editor-card")?.remove();
  const parent = listEl?.parentElement;
  if (!parent) return;
  parent.classList.remove("lg:grid-cols-2", "xl:grid-cols-2", "md:grid-cols-2", "grid-cols-1", "grid-cols-2");
}

function ensureMonthlyModalInDom(listEl) {
  removeLegacyLeftEditorCard(listEl);
  if (document.getElementById("modal-curr-monthly-edit")) return;

  const modalMount = document.getElementById("modals-mount") || document.body;
  const modal = document.createElement("div");
  modal.id = "modal-curr-monthly-edit";
  modal.className = "hidden fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4 overflow-y-auto";
  modal.innerHTML = `
    <div class="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-4 text-xs my-auto max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h4 id="curr-m-modal-title" class="font-bold text-base text-slate-900">Edit Monthly Theme</h4>
          <p class="text-[11px] text-slate-500">Update monthly theme details and sermon guidelines for MyIFGFPalmy.</p>
        </div>
        <button type="button" id="curr-m-modal-close" class="px-2.5 py-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 font-bold text-sm" aria-label="Close modal">✕</button>
      </div>
      <form id="form-curr-monthly" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-700">Month Key (YYYY-MM) *</label>
            <input type="text" id="curr-m-key" required placeholder="2026-04" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 font-mono bg-white" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700">Month Name</label>
            <input type="text" id="curr-m-month" placeholder="April" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-700">Phase / Series</label>
            <input type="text" id="curr-m-phase" placeholder="2026 • GENESIS" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700">Monthly Theme Title *</label>
            <input type="text" id="curr-m-title" required placeholder="Monthly theme title" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
        </div>
        <div>
          <label class="block font-semibold text-slate-700">Subtitle / Focus</label>
          <input type="text" id="curr-m-subtitle" placeholder="Genesis • Align in Promise" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-700">Passages</label>
            <input type="text" id="curr-m-passages" placeholder="Gen 12:1-5" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700">Scripture</label>
            <input type="text" id="curr-m-topic" placeholder="Gen 12:4-5" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
        </div>
        <div>
          <label class="block font-semibold text-slate-700">Synopsis</label>
          <textarea id="curr-m-synopsis" rows="3" placeholder="Synopsis..." class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white"></textarea>
        </div>
        <div>
          <label class="block font-semibold text-slate-700">Preacher Sermon Guideline</label>
          <textarea id="curr-m-guideline" rows="2" placeholder="Preacher guideline..." class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white"></textarea>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-700">Topic / Pillar</label>
            <input type="text" id="curr-m-pillar" placeholder="Separated" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700">Keyword</label>
            <input type="text" id="curr-m-keyword" placeholder="Separated, Holiness" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
        </div>
        <div>
          <label class="block font-semibold text-slate-700">Notable Events</label>
          <input type="text" id="curr-m-events" placeholder="Good Friday, Easter" class="w-full px-3 py-1.5 border border-slate-300 rounded-lg mt-1 bg-white" />
        </div>
        <div class="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div class="flex items-center gap-3">
            <button type="button" id="curr-m-reset-btn" class="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold">Reset</button>
            <span id="curr-m-status" class="text-[11px] font-semibold text-emerald-700"></span>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="curr-m-cancel-btn" class="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold">Cancel</button>
            <button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg">Save Theme</button>
          </div>
        </div>
      </form>
    </div>
  `;
  modalMount.appendChild(modal);
}

function openMonthlyThemeModal(state, item = null) {
  ensureMonthlyModalInDom(document.getElementById("curr-monthly-list"));
  const modal = document.getElementById("modal-curr-monthly-edit");
  const titleEl = document.getElementById("curr-m-modal-title");
  if (!modal) return;

  resetMonthlyThemeForm(state);
  setMonthlyStatus("");

  if (item) {
    populateMonthlyThemeForm(state, item);
    const key = item.month_key || item.id || "";
    if (titleEl) titleEl.textContent = key ? `Edit Monthly Theme (${key})` : "Edit Monthly Theme";
    const pillarEl = document.getElementById("curr-m-pillar");
    const keywordEl = document.getElementById("curr-m-keyword");
    const eventsEl = document.getElementById("curr-m-events");
    const guidelineEl = document.getElementById("curr-m-guideline");
    if (pillarEl) pillarEl.value = item.topic || item.pillar || "";
    if (keywordEl) keywordEl.value = item.keyword || item.keywords || "";
    if (eventsEl) eventsEl.value = item.events || item.notable_events || "";
    if (guidelineEl) guidelineEl.value = item.preacher_guideline || item.winning_point || item.guideline || "";
  } else if (titleEl) {
    titleEl.textContent = "Add Monthly Theme";
  }

  modal.classList.remove("hidden");
}

function closeMonthlyThemeModal(state) {
  document.getElementById("modal-curr-monthly-edit")?.classList.add("hidden");
  resetMonthlyThemeForm(state);
  setMonthlyStatus("");
}

function renderMonthlyCard(m, canEdit) {
  const key = esc(m.month_key || m.id || "");
  const guideline = m.preacher_guideline || m.winning_point || m.guideline || "";
  const topic = m.topic || m.pillar || "";
  const keyword = m.keyword || m.keywords || "";
  const events = m.events || m.notable_events || "";
  const scriptureLine = [m.passages, m.scripture ? `Verse: ${m.scripture}` : ""].filter(Boolean).join(" • ");
  const metaPills = [
    topic ? `<span class="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded font-semibold text-[10px]">Topic / Pillar: ${esc(topic)}</span>` : "",
    keyword ? `<span class="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded font-semibold text-[10px]">Keyword: ${esc(keyword)}</span>` : "",
    events ? `<span class="px-2 py-0.5 bg-purple-50 text-purple-800 border border-purple-200 rounded font-semibold text-[10px]">Notable Events: ${esc(events)}</span>` : ""
  ].filter(Boolean).join("");

  return `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex items-start justify-between gap-2">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${key}</span>
          ${m.phase ? `<span class="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold text-[10px]">${esc(m.phase)}</span>` : ""}
          ${m.month_name ? `<span class="text-[11px] font-semibold text-slate-500">${esc(m.month_name)}</span>` : ""}
        </div>
        ${canEdit ? `<div class="flex items-center gap-2 shrink-0"><button type="button" data-m-action="edit" data-m-key="${key}" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" data-m-action="delete" data-m-key="${key}" class="text-red-600 hover:underline font-semibold">Delete</button></div>` : ""}
      </div>
      <div>
        <h5 class="font-bold text-sm text-slate-900">${esc(m.title || "")}</h5>
        ${m.subtitle ? `<p class="text-slate-600 font-medium mt-0.5">${esc(m.subtitle)}</p>` : ""}
      </div>
      ${scriptureLine ? `<p class="text-[11px] font-semibold text-amber-800">📖 ${esc(scriptureLine)}</p>` : ""}
      ${m.synopsis ? `<p class="text-slate-700 leading-relaxed">${esc(m.synopsis)}</p>` : ""}
      ${guideline ? `<div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"><strong class="text-slate-900">Preacher Sermon Guideline:</strong> ${esc(guideline)}</div>` : ""}
      ${metaPills ? `<div class="flex flex-wrap gap-1.5 pt-0.5">${metaPills}</div>` : ""}
    </div>
  `;
}

export function renderMonthlySubtab(state) {
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl) return;
  applyFullWidthLayout(listEl);
  ensureMonthlyModalInDom(listEl);

  const canEdit = canEditMonthlyThemes(state.profile);
  const yearFilter = document.getElementById("curr-year-filter")?.value || state.yearFilter || "ALL";
  state.yearFilter = yearFilter;

  const items = getMergedMonthlyThemes(state.monthlyItems).filter(item =>
    yearFilter === "ALL" ? true : String(item.month_key || "").startsWith(yearFilter)
  );

  if (!items.length) {
    listEl.innerHTML = `<div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 col-span-full text-center">No Monthly Themes found for ${esc(yearFilter)}.</div>`;
    return;
  }
  listEl.innerHTML = items.map(m => renderMonthlyCard(m, canEdit)).join("");
}

export function bindMonthlyThemeEvents(state, refreshFn) {
  if (state.monthlyBound) return;
  state.monthlyBound = true;
  ensureMonthlyModalInDom(document.getElementById("curr-monthly-list"));

  document.getElementById("curr-year-filter")?.addEventListener("change", () => renderMonthlySubtab(state));
  document.getElementById("curr-m-reset-btn")?.addEventListener("click", () => { resetMonthlyThemeForm(state); setMonthlyStatus(""); });
  document.getElementById("curr-m-modal-close")?.addEventListener("click", () => closeMonthlyThemeModal(state));
  document.getElementById("curr-m-cancel-btn")?.addEventListener("click", () => closeMonthlyThemeModal(state));

  document.getElementById("modal-curr-monthly-edit")?.addEventListener("click", e => {
    if (e.target.id === "modal-curr-monthly-edit") closeMonthlyThemeModal(state);
  });

  document.getElementById("curr-monthly-list")?.addEventListener("click", async e => {
    if (!canEditMonthlyThemes(state.profile)) return;
    const btn = e.target.closest("button[data-m-action]");
    if (!btn) return;
    const key = btn.dataset.mKey || "";
    const item = getMergedMonthlyThemes(state.monthlyItems).find(x => String(x.month_key || x.id) === key);

    if (btn.dataset.mAction === "edit" && item) {
      openMonthlyThemeModal(state, item);
    } else if (btn.dataset.mAction === "delete" && key && confirm(`Delete monthly theme "${key}"?`)) {
      btn.disabled = true;
      try {
        await deleteMonthlyThemeDoc(key);
        await refreshFn();
        setMonthlyStatus(`Deleted ${key}`);
      } catch (err) {
        btn.disabled = false;
        setMonthlyStatus("Delete failed: " + (err?.message || err), true);
      }
    }
  });

  document.getElementById("form-curr-monthly")?.addEventListener("submit", async e => {
    e.preventDefault();
    if (!canEditMonthlyThemes(state.profile)) return setMonthlyStatus("Access denied.", true);
    try {
      setMonthlyStatus("Saving theme...");
      const basePayload = readMonthlyThemeForm();
      const payload = {
        ...basePayload,
        preacher_guideline: document.getElementById("curr-m-guideline")?.value.trim() || "",
        topic: document.getElementById("curr-m-pillar")?.value.trim() || "",
        keyword: document.getElementById("curr-m-keyword")?.value.trim() || "",
        events: document.getElementById("curr-m-events")?.value.trim() || ""
      };
      await saveMonthlyThemeDoc(payload);
      await refreshFn();
      setMonthlyStatus(`Saved ${payload.month_key}!`);
      window.setTimeout(() => closeMonthlyThemeModal(state), 250);
    } catch (err) {
      setMonthlyStatus("Save failed: " + (err?.message || err), true);
    }
  });
}

export function renderWeeklySubtab(state) {
  const listEl = document.getElementById("curr-weekly-list");
  if (!listEl) return;
  ensureWeeklyGuidelineHeaderInDom(listEl);

  const selectEl = document.getElementById("curr-weekly-month-filter");
  const monthFilter = syncWeeklyFilterDropdown(selectEl, state);
  state.weeklyMonthFilter = monthFilter;

  const allowedTwoMonths = new Set(getCurrentAndNextMonthKeysAuckland());
  const items = [...(state.weeklyItems || [])]
    .sort((a, b) => String(a.service_date || a.id || "").localeCompare(String(b.service_date || b.id || "")))
    .filter(w => {
      const mKey = String(w.month_key || w.service_date || w.id || "").slice(0, 7);
      if (monthFilter === "ALL") return true;
      if (monthFilter === "CURRENT_NEXT_2_MONTHS") return allowedTwoMonths.has(mKey);
      return mKey.startsWith(monthFilter);
    });

  if (!items.length) {
    const scopeLabel = monthFilter === "CURRENT_NEXT_2_MONTHS"
      ? Array.from(allowedTwoMonths).join(" & ")
      : monthFilter;
    listEl.innerHTML = `<div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 text-center">No Weekly Themes Guidelines found for ${esc(scopeLabel)}.</div>`;
    return;
  }

  listEl.innerHTML = items.map(w => {
    const rawDate = w.service_date || w.id || "";
    const verseLine = [w.scripture_reading, w.key_verse ? `Key Verse: ${w.key_verse}` : ""].filter(Boolean).join(" • ");
    return `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(formatDateDDMMYYYY(rawDate))}</span>
            ${w.week_label ? `<span class="text-[11px] font-semibold text-slate-700">${esc(w.week_label)}</span>` : ""}
            ${w.phase ? `<span class="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-bold text-[10px]">${esc(w.phase)}</span>` : ""}
          </div>
          <span class="text-[11px] font-mono text-slate-500">${esc(w.month_key || String(rawDate).slice(0, 7))}</span>
        </div>
        <h5 class="font-bold text-sm text-slate-900">${esc(w.title || "")}</h5>
        ${verseLine ? `<p class="text-[11px] font-semibold text-amber-800">📖 ${esc(verseLine)}</p>` : ""}
        ${w.verse_text ? `<p class="text-[11px] italic text-slate-600">"${esc(w.verse_text)}"</p>` : ""}
        ${w.connection_to_monthly ? `<p class="text-slate-700 leading-relaxed">${esc(w.connection_to_monthly)}</p>` : ""}
        ${w.winning_point ? `<div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"><strong class="text-slate-900">Winning Point:</strong> ${esc(w.winning_point)}</div>` : ""}
      </div>
    `;
  }).join("");
}
