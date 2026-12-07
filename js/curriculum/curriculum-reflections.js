/*
Nama Script: js/curriculum/curriculum-reflections.js
File Terkoneksi / Dipakai: ../db-content.js, ./curriculum-data.js, ../portal/portal-my-curriculum.js
Tujuan Script: Merender daftar (Ayat 1 & 2 lengkap TB, 1-Year Reading reference only) serta menangani CRUD/bulk/seed Daily Reflection.
*/

import { saveDailyReflection, saveBulkDailyReflections, deleteDailyReflection, seedNov20toDec31Reflections } from "../db-content.js";
import { formatDateDDMMYYYY } from "./curriculum-data.js";

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };

function extractYearMonth(item = {}) {
  const candidates = [item.dateKey, item.reflection_date, item.devotion_date, item.tanggal, item.date, item.id].filter(Boolean);
  for (const raw of candidates) {
    const s = String(raw).trim();
    const iso = s.match(/\b(\d{4})-(\d{2})(?:-\d{2})?\b/);
    if (iso) return `${iso[1]}-${iso[2]}`;
    const dmy = s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
    if (dmy) return `${dmy[3]}-${String(Number(dmy[2])).padStart(2, "0")}`;
  }
  return "";
}

function formatMonthLabel(ym = "") {
  const [y, m] = String(ym || "").split("-");
  const yearNum = Number(y);
  const monthIdx = Number(m) - 1;
  if (!yearNum || monthIdx < 0 || monthIdx > 11) return ym;
  return new Date(Date.UTC(yearNum, monthIdx, 1)).toLocaleDateString("en-NZ", {
    month: "long", year: "numeric", timeZone: "UTC"
  });
}

function syncReflectionMonthOptions(currState) {
  const selectEl = document.getElementById("curr-ref-month-filter");
  if (!selectEl) return;
  const months = Array.from(
    new Set((currState.dailyReflections || []).map(extractYearMonth).filter((ym) => /^\d{4}-\d{2}$/.test(ym)))
  ).sort();
  const currentVal = selectEl.value || currState.reflectionMonthFilter || "ALL";
  const optionsHtml = [
    `<option value="ALL">All Periods</option>`,
    ...months.map((ym) => `<option value="${esc(ym)}">${esc(formatMonthLabel(ym))}</option>`)
  ].join("");
  if (selectEl.innerHTML !== optionsHtml) selectEl.innerHTML = optionsHtml;
  selectEl.value = Array.from(selectEl.options).some((o) => o.value === currentVal) ? currentVal : "ALL";
}

function buildScriptureBlocks(item = {}) {
  const blocks = [];
  const v1Ref = String(item.verse1Ref || item.ayat1Ref || "").trim();
  const v1Text = String(item.verse1Text || item.ayat1Teks || "").trim();
  const v2Ref = String(item.verse2Ref || item.ayat2Ref || "").trim();
  const v2Text = String(item.verse2Text || item.ayat2Teks || "").trim();
  const yearReading = String(item.annualReading || item.bacaanAlkitab1Tahun || "").trim();

  if (v1Ref || v1Text) {
    blocks.push(`<div class="bg-amber-50/70 border border-amber-200/70 rounded-lg p-2">${v1Ref ? `<div class="font-semibold text-amber-900">Verse 1 (TB): ${esc(v1Ref)}</div>` : ""}${v1Text ? `<p class="text-slate-700 mt-0.5 whitespace-pre-line">${esc(v1Text)}</p>` : ""}</div>`);
  }
  if (v2Ref || v2Text) {
    blocks.push(`<div class="bg-amber-50/70 border border-amber-200/70 rounded-lg p-2">${v2Ref ? `<div class="font-semibold text-amber-900">Verse 2 (TB): ${esc(v2Ref)}</div>` : ""}${v2Text ? `<p class="text-slate-700 mt-0.5 whitespace-pre-line">${esc(v2Text)}</p>` : ""}</div>`);
  }
  if (!blocks.length && item.scripture) {
    blocks.push(`<div class="text-amber-800 font-semibold">${esc(item.scripture)}</div>`);
  }
  if (yearReading) {
    blocks.push(`<div class="text-[11px] text-slate-600"><span class="font-semibold">1-Year Bible Reading:</span> ${esc(yearReading)}</div>`);
  }
  return blocks.join("");
}

export function setReflectionStatus(msg, isError = false) {
  const el = document.getElementById("curr-ref-status");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

export function resetReflectionForm() {
  setText("curr-ref-form-title", "➕ Single Entry / Edit Reflection");
  ["curr-ref-date", "curr-ref-verse", "curr-ref-title", "curr-ref-body", "curr-ref-prayer"].forEach((id) => setVal(id, ""));
}

export function parseBulkReflectionsInput(rawText) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error("Bulk JSON must be an array [...]");
    return parsed.map((item) => ({
      date: String(item.reflection_date || item.devotion_date || item.date || item.id || "").trim(),
      title: String(item.title || "").trim(),
      scripture: String(item.scripture || item.verse || "").trim(),
      reflection: String(item.reflection || item.body || "").trim(),
      prayer: String(item.prayer || "").trim()
    })).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.date) && (x.title || x.reflection));
  }
  const entries = [];
  let cur = null;
  for (const line of trimmed.split(/\r?\n/)) {
    const m = line.trim().match(/^(\d{4}-\d{2}-\d{2})(?:\s*\|\s*(.*))?$/);
    if (m) {
      if (cur) entries.push(cur);
      cur = { date: m[1], title: (m[2] || "").trim(), scripture: "", reflection: "", prayer: "" };
      continue;
    }
    if (!cur) continue;
    if (/^(ayat|verse)\s*:/i.test(line.trim())) cur.scripture = line.trim().replace(/^(ayat|verse)\s*:\s*/i, "").trim();
    else if (/^(doa|prayer)\s*:/i.test(line.trim())) cur.prayer = line.trim().replace(/^(doa|prayer)\s*:\s*/i, "").trim();
    else cur.reflection = cur.reflection ? `${cur.reflection}\n${line}` : line;
  }
  if (cur) entries.push(cur);
  return entries.map((e) => ({ ...e, title: e.title || `Reflection ${formatDateDDMMYYYY(e.date)}`, reflection: e.reflection.trim() })).filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.reflection);
}

export function renderDailyReflectionsList(currState) {
  const listEl = document.getElementById("curr-ref-list");
  if (!listEl) return;
  syncReflectionMonthOptions(currState);
  const monthFilter = document.getElementById("curr-ref-month-filter")?.value || currState.reflectionMonthFilter || "ALL";
  const search = (document.getElementById("curr-ref-search")?.value || currState.reflectionSearch || "").trim().toLowerCase();
  currState.reflectionMonthFilter = monthFilter;
  currState.reflectionSearch = search;

  const items = [...(currState.dailyReflections || [])]
    .sort((a, b) => String(a.dateKey || a.reflection_date || "").localeCompare(String(b.dateKey || b.reflection_date || "")))
    .filter((item) => {
      if (monthFilter !== "ALL" && extractYearMonth(item) !== monthFilter) return false;
      if (!search) return true;
      return [item.dateKey, formatDateDDMMYYYY(item.dateKey), item.title, item.scripture, item.verse1Text, item.verse2Text, item.annualReading, item.reflection, item.prayer]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(search));
    });

  if (!items.length) {
    listEl.innerHTML = `<div class="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500 col-span-full">No Daily Reflections found for filter <strong>${esc(monthFilter)}</strong>${search ? ` matching "<strong>${esc(search)}</strong>"` : ""}.</div>`;
    return;
  }

  listEl.innerHTML = items.map((item) => {
    const key = item.id || item.dateKey || "";
    const dispDate = formatDateDDMMYYYY(item.dateKey || item.id);
    const scriptureHtml = buildScriptureBlocks(item);
    return `<div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2 text-xs"><div class="flex items-start justify-between gap-2"><div><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(dispDate)}</span><h5 class="font-bold text-sm text-slate-900 mt-1">${esc(item.title || "")}</h5></div><div class="flex items-center gap-2 shrink-0"><button type="button" data-curr-action="edit-reflection" data-curr-key="${esc(key)}" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" data-curr-action="delete-reflection" data-curr-key="${esc(key)}" class="text-red-600 hover:underline font-semibold">Delete</button></div></div>${scriptureHtml}<p class="text-slate-700 whitespace-pre-line leading-relaxed">${esc(item.reflection || "")}</p>${item.prayer ? `<p class="text-[11px] italic text-slate-600 pt-1 border-t border-slate-100">🙏 ${esc(item.prayer)}</p>` : ""}</div>`;
  }).join("");
}

export function bindReflectionEvents(currState, refreshFn) {
  document.getElementById("curr-ref-month-filter")?.addEventListener("change", () => renderDailyReflectionsList(currState));
  document.getElementById("curr-ref-search")?.addEventListener("input", () => renderDailyReflectionsList(currState));
  document.getElementById("curr-ref-refresh-btn")?.addEventListener("click", async () => {
    setReflectionStatus("Refreshing...");
    await refreshFn();
    setReflectionStatus(`Loaded ${currState.dailyReflections.length} entries`);
  });
  document.getElementById("curr-ref-seed-novdec-btn")?.addEventListener("click", async () => {
    try {
      setReflectionStatus("Seeding Nov 20 – Dec 31, 2026...");
      const count = await seedNov20toDec31Reflections();
      await refreshFn();
      setReflectionStatus(`Seeded ${count} reflections!`);
    } catch (err) {
      console.error("[curriculum-reflections] Seed failed:", err);
      setReflectionStatus("Seed failed: " + (err?.message || err), true);
    }
  });
  document.getElementById("curr-ref-reset-btn")?.addEventListener("click", () => { resetReflectionForm(); setReflectionStatus(""); });
  document.getElementById("curr-ref-bulk-clear-btn")?.addEventListener("click", () => {
    const a = document.getElementById("curr-ref-bulk-input");
    if (a) a.value = "";
    setReflectionStatus("");
  });
  document.getElementById("curr-ref-sample-btn")?.addEventListener("click", () => {
    const a = document.getElementById("curr-ref-bulk-input");
    if (a) a.value = JSON.stringify([{ date: "2026-12-31", title: "Finish with Thanksgiving", scripture: "Genesis 50:24", reflection: "Finish the year with thanksgiving.", prayer: "Amen." }], null, 2);
  });
  document.getElementById("curr-ref-bulk-save-btn")?.addEventListener("click", async () => {
    try {
      const entries = parseBulkReflectionsInput(document.getElementById("curr-ref-bulk-input")?.value || "");
      if (!entries.length) return setReflectionStatus("No valid entries found.", true);
      setReflectionStatus(`Saving ${entries.length} reflections...`);
      const count = await saveBulkDailyReflections(entries);
      await refreshFn();
      setReflectionStatus(`Saved ${count} daily reflections!`);
    } catch (err) {
      console.error("[curriculum-reflections] Bulk save failed:", err);
      setReflectionStatus("Bulk save failed: " + (err?.message || err), true);
    }
  });
  document.getElementById("form-curr-reflection")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const refDate = document.getElementById("curr-ref-date").value.trim();
    if (!refDate) return;
    try {
      setReflectionStatus("Saving...");
      await saveDailyReflection(refDate, {
        reflection_date: refDate, devotion_date: refDate,
        title: document.getElementById("curr-ref-title").value.trim(),
        scripture: document.getElementById("curr-ref-verse").value.trim(),
        reflection: document.getElementById("curr-ref-body").value.trim(),
        prayer: document.getElementById("curr-ref-prayer").value.trim()
      });
      resetReflectionForm();
      await refreshFn();
      setReflectionStatus(`Saved ${formatDateDDMMYYYY(refDate)}!`);
    } catch (err) {
      console.error("[curriculum-reflections] Save failed:", err);
      setReflectionStatus("Save failed: " + (err?.message || err), true);
    }
  });
  document.getElementById("curr-ref-list")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-curr-action]");
    if (!btn) return;
    const key = btn.dataset.currKey || "";
    const item = currState.dailyReflections.find((x) => x.id === key || x.dateKey === key);
    const dispDate = formatDateDDMMYYYY(item?.dateKey || key);
    if (btn.dataset.currAction === "edit-reflection" && item) {
      setText("curr-ref-form-title", `✏️ Edit Reflection (${dispDate})`);
      setVal("curr-ref-date", item.dateKey || "");
      setVal("curr-ref-verse", item.scripture || "");
      setVal("curr-ref-title", item.title || "");
      setVal("curr-ref-body", item.reflection || "");
      setVal("curr-ref-prayer", item.prayer || "");
      setReflectionStatus(`Editing ${dispDate}`);
    } else if (btn.dataset.currAction === "delete-reflection" && key && confirm(`Delete daily reflection ${dispDate}?`)) {
      btn.disabled = true;
      try {
        await deleteDailyReflection(key);
        currState.dailyReflections = currState.dailyReflections.filter((x) => x.id !== key && x.dateKey !== key);
        renderDailyReflectionsList(currState);
        setReflectionStatus(`Deleted ${dispDate}`);
      } catch (err) {
        btn.disabled = false;
        console.error("[curriculum-reflections] Delete failed:", err);
        setReflectionStatus("Delete failed: " + (err?.message || err), true);
      }
    }
  });
}
