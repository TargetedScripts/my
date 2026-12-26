/**
 * Nama Script: js/service-archives-tab.js
 * File Terkoneksi / Dipakai: ./db-content.js, ./ui-portal.js, ./editor-insight-tab.js
 * Tujuan Script: Mengelola sub-tab Sunday Service Archive dengan merge virtual draft dari weekly_insights, paginasi 2 bulan (Pacific/Auckland), serta edit/save/delete.
 */

import { getSundayServices, getWeeklyInsights, saveSundayService, deleteSundayService } from "./db-content.js";
import { initPublicPortal } from "./ui-portal.js";
import { initEditorInsightTab, refreshEditorsInsights } from "./editor-insight-tab.js";

const OFFICIAL_PANELS = new Set(["panel-public", "panel-myportal", "panel-roster", "panel-care", "panel-disciples", "panel-content", "panel-archives", "panel-roles", "panel-departments"]);
const PROTECTED_SUBPANELS = new Set(["archive-subpanel-sunday-archive", "archive-subpanel-monthly-compass", "archive-subpanel-annual-anchor", "archive-subpanel-editors-insight"]);
const CLEAN_KEYWORDS = ["weekly curriculum", "smart paste monthly bundle", "save month & all weeks", "send to monthly compass"];
const EXCLUDED_ARCHIVE_DATES = new Set(["2026-12-31", "2027-01-01"]);

let state = { items: [], weeklyDrafts: [], renderedItems: [], activeSubtab: "sunday-archive", pageIndex: 0, bound: false, observer: null };

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const toIso = (raw = "") => {
  const s = String(raw || "").trim();
  const iso = s.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  const dmy = s.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  return dmy ? `${dmy[3]}-${String(Number(dmy[2])).padStart(2, "0")}-${String(Number(dmy[1])).padStart(2, "0")}` : "";
};
const getYM = (item) => toIso(item.service_date || item.id).slice(0, 7);

function getAucklandYM() {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  return { year: Number(parts.find(p => p.type === "year")?.value || "2026"), month: Number(parts.find(p => p.type === "month")?.value || "12") };
}
function formatYM(year, month) {
  let y = year, m = month;
  while (m > 12) { y += 1; m -= 12; }
  while (m < 1) { y -= 1; m += 12; }
  return `${y}-${String(m).padStart(2, "0")}`;
}
function formatMonthLabel(ym) {
  const [y, m] = String(ym || "").split("-").map(Number);
  if (!y || !m) return ym;
  return new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", month: "long", year: "numeric" }).format(new Date(Date.UTC(y, m - 1, 15)));
}
const getTwoMonthWindow = (idx) => {
  const { year, month } = getAucklandYM();
  const start = 1 - idx * 2;
  return [formatYM(year, month + start), formatYM(year, month + start - 1)];
};

function removeUnwantedCurriculumBlocks() {
  const panel = document.getElementById("panel-archives");
  const mainEl = panel?.parentElement || document.querySelector("main");
  if (!mainEl) return;
  Array.from(mainEl.children).forEach(child => {
    if (OFFICIAL_PANELS.has(child.id) || (panel && child.contains(panel))) return;
    if (CLEAN_KEYWORDS.some(k => (child.textContent || "").toLowerCase().includes(k))) { child.classList.add("hidden"); child.style.display = "none"; }
  });
  panel?.querySelectorAll("div, section, form").forEach(el => {
    if (el.id === "panel-archives" || PROTECTED_SUBPANELS.has(el.id) || el.closest("#archive-subpanel-sunday-archive, #archive-subpanel-monthly-compass, #archive-subpanel-annual-anchor, #archive-subpanel-editors-insight")) return;
    if (CLEAN_KEYWORDS.some(k => (el.textContent || "").toLowerCase().includes(k))) { el.classList.add("hidden"); el.style.display = "none"; }
  });
}
function startObserver() {
  if (state.observer) return;
  const target = document.getElementById("screen-app") || document.body;
  if (!target) return;
  state.observer = new MutationObserver(() => {
    const panel = document.getElementById("panel-archives");
    if (panel && !panel.classList.contains("hidden")) removeUnwantedCurriculumBlocks();
  });
  state.observer.observe(target, { childList: true, subtree: true });
}
function logDiag(msg, isError = false) {
  const cls = isError ? "text-xs font-bold text-red-600" : "text-xs font-bold text-emerald-700";
  const el = document.getElementById("sa-tab-status");
  if (el) { el.textContent = msg; el.className = cls; }
  const banner = document.getElementById("sa-tab-banner-msg");
  if (banner) { banner.textContent = msg; banner.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-blue-700"; }
}
function resetForm() {
  const h = document.getElementById("sa-tab-form-title");
  if (h) h.textContent = "➕ Add Sunday Service Archive";
  const idEl = document.getElementById("sa-tab-edit-id");
  if (idEl) idEl.value = "";
  const dateEl = document.getElementById("sa-tab-date");
  if (dateEl) { dateEl.removeAttribute("readonly"); dateEl.classList.remove("bg-slate-100"); dateEl.value = ""; }
  ["sa-tab-title", "sa-tab-speaker", "sa-tab-youtube", "sa-tab-post", "sa-tab-poster"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
  const pub = document.getElementById("sa-tab-published");
  if (pub) pub.checked = true;
}
function switchSubtab(key, { refresh = true } = {}) {
  if (!key) return;
  state.activeSubtab = key;
  document.querySelectorAll(".archive-subtab").forEach(btn => {
    const active = btn.dataset.archiveSubtab === key;
    btn.className = active ? "archive-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold" : "archive-subtab bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold";
  });
  document.querySelectorAll(".archive-subpanel").forEach(panel => {
    const on = panel.id === `archive-subpanel-${key}`;
    panel.classList.toggle("hidden", !on);
    panel.style.display = on ? "block" : "none";
  });
  if (!refresh) return;
  if (key === "editors-insight") refreshEditorsInsights();
  else if (key === "sunday-archive") refreshServiceArchives();
}

function buildDrafts(windowMonths, hasQuery) {
  const months = hasQuery ? new Set(state.weeklyDrafts.map(w => getYM(w)).filter(Boolean)) : new Set(windowMonths.filter(Boolean));
  const existing = new Set(state.items.map(i => toIso(i.service_date || i.id)).filter(Boolean));
  const map = new Map();
  state.weeklyDrafts.forEach(w => {
    const iso = toIso(w.service_date || w.week_date || w.date || w.id);
    if (!iso || EXCLUDED_ARCHIVE_DATES.has(iso) || !months.has(iso.slice(0, 7)) || existing.has(iso) || map.has(iso)) return;
    map.set(iso, { id: `draft-${iso}`, service_date: iso, title: String(w.title || w.theme || w.weekly_theme || "Sunday Service").trim(), speaker: String(w.speaker || w.preacher || "").trim(), poster_url: "", youtube_url: "", post_url: "", published: false, is_curriculum_draft: true });
  });
  return Array.from(map.values());
}

function renderList() {
  const listEl = document.getElementById("sa-tab-list");
  if (!listEl) return;
  const q = (document.getElementById("sa-tab-search")?.value || "").trim().toLowerCase();
  const statusFilter = document.getElementById("sa-tab-filter")?.value || "ALL";
  const { year, month } = getAucklandYM();
  const currentYM = formatYM(year, month);
  const oldestYM = state.items.map(getYM).filter(Boolean).sort()[0] || "";

  let maxPage = 0;
  if (oldestYM && oldestYM < currentYM) while (maxPage < 120 && getTwoMonthWindow(maxPage)[1] > oldestYM) maxPage += 1;
  state.pageIndex = Math.max(0, Math.min(state.pageIndex, maxPage));
  const [mA, mB] = getTwoMonthWindow(state.pageIndex);

  const combined = [...state.items, ...buildDrafts([mA, mB], Boolean(q))].sort((a, b) => String(b.service_date || b.id || "").localeCompare(String(a.service_date || a.id || "")));
  state.renderedItems = combined;

  const filtered = combined.filter(item => {
    const iso = toIso(item.service_date || item.id);
    if (iso && EXCLUDED_ARCHIVE_DATES.has(iso)) return false;
    const isPub = item.published !== false;
    if (statusFilter === "PUBLISHED" && !isPub) return false;
    if (statusFilter === "DRAFT" && isPub) return false;
    if (!q) return true;
    return [item.service_date, item.title, item.speaker, item.youtube_url, item.post_url, item.poster_url].filter(Boolean).some(v => String(v).toLowerCase().includes(q));
  });

  const pageItems = q ? filtered : filtered.filter(item => [mA, mB].includes(getYM(item)));
  const infoEl = document.getElementById("sa-tab-page-info");
  if (infoEl) infoEl.textContent = q ? `Search results (${pageItems.length})` : `Showing: ${formatMonthLabel(mA)} & ${formatMonthLabel(mB)}`;
  const countEl = document.getElementById("sa-tab-count");
  if (countEl) countEl.textContent = `${pageItems.length} shown (${filtered.length} total)`;

  const prevBtn = document.getElementById("sa-tab-prev-page");
  const nextBtn = document.getElementById("sa-tab-next-page");
  if (prevBtn) { const d = Boolean(q) || state.pageIndex <= 0; prevBtn.disabled = d; prevBtn.classList.toggle("opacity-40", d); prevBtn.classList.toggle("cursor-not-allowed", d); }
  if (nextBtn) { const d = Boolean(q) || state.pageIndex >= maxPage; nextBtn.disabled = d; nextBtn.classList.toggle("opacity-40", d); nextBtn.classList.toggle("cursor-not-allowed", d); }

  if (!pageItems.length) {
    listEl.innerHTML = `<div class="p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500 col-span-full">No Sunday Service archive records for <strong>${esc(formatMonthLabel(mA))}</strong> & <strong>${esc(formatMonthLabel(mB))}</strong>. Click <strong>Next Page</strong> for earlier months.</div>`;
    return;
  }

  listEl.innerHTML = pageItems.map((item, idx) => {
    const isPub = item.published !== false;
    const key = String(item.id ?? item.service_date ?? idx);
    const statusBadge = isPub ? "Published" : item.is_curriculum_draft ? "Draft (Curriculum)" : "Draft";
    const deleteBtn = item.is_curriculum_draft
      ? `<button type="button" disabled title="Draft dari Curriculum (belum tersimpan di Firestore)" class="px-2.5 py-1 rounded bg-slate-100 text-slate-400 font-semibold opacity-50 cursor-not-allowed">Delete</button>`
      : `<button type="button" data-sa-action="delete" data-sa-key="${esc(key)}" class="px-2.5 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 font-semibold cursor-pointer">Delete</button>`;
    const poster = item.poster_url ? `<img src="${esc(item.poster_url)}" alt="${esc(item.title || "")}" class="w-14 h-20 object-cover rounded-lg border border-slate-200 bg-white shrink-0" />` : `<div class="w-14 h-20 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-[10px] text-slate-400 shrink-0 text-center px-1">No Poster</div>`;
    return `<div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-3 text-xs"><div class="flex items-start gap-3 min-w-0">${poster}<div class="min-w-0 space-y-1"><div class="flex flex-wrap items-center gap-1.5"><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${esc(item.service_date || item.id)}</span><span class="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded font-semibold text-[10px]">🎙️ ${esc(item.speaker || "-")}</span><span class="px-2 py-0.5 ${isPub ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-200 text-slate-600"} rounded font-semibold text-[10px]">${statusBadge}</span></div><h4 class="font-bold text-sm text-slate-900 break-words">${esc(item.title || "Sunday Service")}</h4><div class="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">${item.youtube_url ? `<a href="${esc(item.youtube_url)}" target="_blank" rel="noopener" class="text-red-600 hover:underline font-medium">▶️ YouTube</a>` : `<span class="text-slate-400">YouTube: -</span>`}${item.post_url ? `<a href="${esc(item.post_url)}" target="_blank" rel="noopener" class="text-emerald-700 hover:underline font-medium">🔗 Post</a>` : `<span class="text-slate-400">Post: -</span>`}${item.poster_url ? `<a href="${esc(item.poster_url)}" target="_blank" rel="noopener" class="text-blue-600 hover:underline font-medium">🖼️ Poster</a>` : `<span class="text-slate-400">Poster: -</span>`}</div></div></div><div class="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0"><button type="button" data-sa-action="edit" data-sa-key="${esc(key)}" class="px-2.5 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 font-semibold cursor-pointer">Edit</button>${deleteBtn}</div></div>`;
  }).join("");
}

function openEdit(rawKey) {
  const pool = state.renderedItems.length ? state.renderedItems : state.items;
  const item = pool.find(x => String(x.id) === rawKey) || pool.find(x => String(x.service_date) === rawKey);
  if (!item) return logDiag(`Record "${rawKey}" not found in memory (${pool.length} loaded).`, true);
  switchSubtab("sunday-archive", { refresh: false });
  const h = document.getElementById("sa-tab-form-title");
  if (h) h.textContent = `✏️ Edit Sunday Service Archive (${item.service_date || item.id})`;
  const idEl = document.getElementById("sa-tab-edit-id");
  if (idEl) idEl.value = item.is_curriculum_draft ? "" : (item.id ?? item.service_date ?? "");
  const dateEl = document.getElementById("sa-tab-date");
  if (dateEl) { dateEl.value = item.service_date || item.id || ""; dateEl.setAttribute("readonly", "readonly"); dateEl.classList.add("bg-slate-100"); }
  [["sa-tab-title", item.title], ["sa-tab-speaker", item.speaker], ["sa-tab-youtube", item.youtube_url], ["sa-tab-post", item.post_url], ["sa-tab-poster", item.poster_url]].forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v || ""; });
  const pub = document.getElementById("sa-tab-published");
  if (pub) pub.checked = item.is_curriculum_draft ? true : item.published !== false;
  logDiag(item.is_curriculum_draft ? `Draft Curriculum (${item.service_date}) dimuat — lengkapi lalu klik Save Archive.` : `Editing ${item.service_date || item.id}.`);
  const card = document.getElementById("sa-tab-form")?.closest("div");
  if (card) { card.classList.add("ring-2", "ring-amber-400"); card.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => card.classList.remove("ring-2", "ring-amber-400"), 2500); }
  setTimeout(() => document.getElementById("sa-tab-title")?.focus(), 200);
}

async function handleDelete(rawKey) {
  const key = String(rawKey || "").trim();
  const pool = state.renderedItems.length ? state.renderedItems : state.items;
  const item = pool.find(x => String(x.id) === key) || pool.find(x => String(x.service_date) === key);
  if (item?.is_curriculum_draft) return logDiag(`"${item.service_date}" masih Draft Curriculum (belum tersimpan di Firestore).`, true);
  const targetId = String(item?.id || item?.service_date || key || "").trim();
  if (!targetId) return logDiag("Delete gagal: ID dokumen kosong.", true);
  if (!window.confirm(`Delete Sunday Service archive "${targetId}" from Firestore?`)) return;
  try {
    logDiag(`Deleting ${targetId}...`);
    await deleteSundayService(targetId);
    state.items = state.items.filter(x => String(x.id) !== targetId && String(x.service_date) !== targetId);
    await refreshServiceArchives();
    await initPublicPortal();
    logDiag(`Archive "${targetId}" deleted.`);
  } catch (err) { console.error("[service-archives-tab] Delete failed:", err); logDiag("Failed to delete: " + (err?.message || err), true); }
}

export async function refreshServiceArchives() {
  try {
    removeUnwantedCurriculumBlocks();
    const [services, weekly] = await Promise.all([getSundayServices(), getWeeklyInsights().catch(() => [])]);
    state.items = services;
    state.weeklyDrafts = weekly;
    renderList();
  } catch (err) { console.error("Failed to load sunday_services:", err); logDiag("Failed to load archives: " + (err?.message || err), true); }
}

export function initMediaServicesTab() {
  initEditorInsightTab(); removeUnwantedCurriculumBlocks(); startObserver();
  if (state.bound) { refreshServiceArchives(); return; }
  state.bound = true;

  const listEl = document.getElementById("sa-tab-list");
  if (listEl && !document.getElementById("sa-tab-pagination-bar")) {
    const pager = document.createElement("div");
    pager.id = "sa-tab-pagination-bar";
    pager.className = "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100";
    pager.innerHTML = `<span id="sa-tab-page-info" class="text-[11px] font-semibold text-slate-600"></span><div class="flex items-center gap-2"><button type="button" id="sa-tab-prev-page" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs">← Newer Months</button><button type="button" id="sa-tab-next-page" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs">Next Page →</button></div>`;
    listEl.parentElement.appendChild(pager);
  }
  if (listEl && !document.getElementById("sa-tab-banner-msg")) {
    const msg = document.createElement("p");
    msg.id = "sa-tab-banner-msg";
    msg.className = "text-[11px] font-semibold text-blue-700";
    listEl.parentElement.insertBefore(msg, listEl);
  }

  const initSub = document.querySelector(".archive-subtab.bg-slate-900")?.dataset.archiveSubtab || state.activeSubtab || "sunday-archive";
  switchSubtab(initSub, { refresh: false });

  document.getElementById("nav-archives")?.addEventListener("click", () => {
    initEditorInsightTab(); removeUnwantedCurriculumBlocks(); state.pageIndex = 0;
    const sub = document.querySelector(".archive-subtab.bg-slate-900")?.dataset.archiveSubtab || state.activeSubtab || "sunday-archive";
    switchSubtab(sub, { refresh: true });
  });
  document.getElementById("sa-tab-prev-page")?.addEventListener("click", () => { if (state.pageIndex > 0) { state.pageIndex -= 1; renderList(); } });
  document.getElementById("sa-tab-next-page")?.addEventListener("click", () => { state.pageIndex += 1; renderList(); });
  listEl?.addEventListener("click", e => {
    const btn = e.target.closest("button[data-sa-action]");
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    if (btn.dataset.saAction === "edit") openEdit(btn.dataset.saKey || "");
    if (btn.dataset.saAction === "delete") handleDelete(btn.dataset.saKey || "");
  });
  document.getElementById("panel-archives")?.addEventListener("click", e => {
    const btn = e.target.closest(".archive-subtab");
    if (btn?.dataset.archiveSubtab) switchSubtab(btn.dataset.archiveSubtab, { refresh: true });
  });
  document.getElementById("sa-tab-search")?.addEventListener("input", renderList);
  document.getElementById("sa-tab-filter")?.addEventListener("change", () => { state.pageIndex = 0; renderList(); });
  document.getElementById("sa-tab-reset")?.addEventListener("click", () => { resetForm(); logDiag("Form siap untuk entri baru."); });
  document.getElementById("sa-tab-form")?.addEventListener("submit", async e => {
    e.preventDefault();
    const editId = document.getElementById("sa-tab-edit-id")?.value.trim() || "";
    const serviceDate = document.getElementById("sa-tab-date")?.value.trim() || "";
    const payload = {
      service_date: serviceDate,
      title: document.getElementById("sa-tab-title")?.value.trim() || "",
      speaker: document.getElementById("sa-tab-speaker")?.value.trim() || "",
      youtube_url: document.getElementById("sa-tab-youtube")?.value.trim() || "",
      post_url: document.getElementById("sa-tab-post")?.value.trim() || "",
      poster_url: document.getElementById("sa-tab-poster")?.value.trim() || "",
      published: Boolean(document.getElementById("sa-tab-published")?.checked)
    };
    try {
      logDiag("Saving...");
      await saveSundayService(editId || serviceDate, payload);
      resetForm();
      await refreshServiceArchives();
      await initPublicPortal();
      logDiag(`Saved (${serviceDate} — ${payload.title})`);
    } catch (err) { console.error("Error saving sunday service:", err); logDiag("Failed to save: " + (err?.message || err), true); }
  });
  refreshServiceArchives();
}
