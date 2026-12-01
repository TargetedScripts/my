/*
Nama Script: js/ui-content.js
File Terkoneksi / Dipakai: js/db-content.js, js/ui-portal.js, js/content/content-dom-builders.js, js/content/content-service-tabs-ui.js, js/content/content-compass-ops.js, js/content/content-editor-ops.js, js/content/content-sunday-ops.js, js/content/content-sermons-reflections-ops.js
Tujuan Script: Mengkoordinasikan state konten, pemuatan data Firestore, binding event subtab/form, dan sinkronisasi portal publik.
*/

import { getMonthlyThemes, getWeeklyInsights, getDailyReflections, getMediaGalleries, getEditorsInsights, getSundayServices, getSermonArchives } from "./db-content.js";
import { initPublicPortal } from "./ui-portal.js";
import { esc, findRealSubtabBar, switchToSubtab, computeEditorDateLabels, ensureWeeklyPosterFields, ensureMonthlyCompassTabUI, ensureEditorsInsightTabUI, ensureDailyReflectionGeneratorUI } from "./content/content-dom-builders.js";
import { ensureSundayServicesStudioUI, ensureSundayServiceArchiveTabUI, ensureSermonArchivesTabUI } from "./content/content-service-tabs-ui.js";
import { renderMonthlyCompassList, applyCompassDraftToForm, resetMonthlyThemeForm, handleMonthlyThemeSubmit, editMonthlyThemeItem, removeMonthlyThemeItem } from "./content/content-compass-ops.js";
import { setEditorStatus, runEditorInsightParse, renderEditorsInsightsList, applyEditorDraftToForm, saveEditorInsightFromForm, editEditorInsightItem, removeEditorInsightItem } from "./content/content-editor-ops.js";
import { setArchiveStatus, setSundayServiceStatus, resetArchiveForm, renderSundayServiceArchive, handleArchiveFormSubmit, editSundayArchiveItem, renderSundayServicesList, resetSundayServiceForm, handleSundayServiceSubmit, editSundayServiceItem, deleteSundayService } from "./content/content-sunday-ops.js";
import { setSermonArchiveStatus, renderSermonArchivesList, resetSermonArchiveForm, handleSermonArchiveSubmit, editSermonArchiveItem, renderReflections, renderMedia, applyReflectionDraftToForm, openWeeklyModalItem, handleWeeklySubmit, handleReflectionSubmit, handleMediaSubmit, deleteSermonArchive, deleteWeeklyInsight, deleteContentItem } from "./content/content-sermons-reflections-ops.js";

const state = { months: [], weeks: [], reflections: [], media: [], editorsInsights: [], sundayServices: [], sermonArchives: [], parsedDraft: null, bound: false };

export async function initContentStudio() {
  ensureWeeklyPosterFields();
  ensureSermonArchivesTabUI();
  ensureMonthlyCompassTabUI();
  ensureEditorsInsightTabUI();
  ensureDailyReflectionGeneratorUI();
  ensureSundayServicesStudioUI();
  ensureSundayServiceArchiveTabUI();
  bindContentEvents();
  await refreshContentData();
}

async function refreshContentData({ syncPortal = false } = {}) {
  const [months, weeks, reflections, media, editorsInsights, sundayServices, sermonArchives] = await Promise.all([
    getMonthlyThemes().catch(e => (console.warn("[ui-content] monthly_themes:", e), [])),
    getWeeklyInsights().catch(e => (console.warn("[ui-content] weekly_insights:", e), [])),
    getDailyReflections().catch(e => (console.warn("[ui-content] daily_reflections:", e), [])),
    getMediaGalleries().catch(e => (console.warn("[ui-content] media_galleries:", e), [])),
    getEditorsInsights().catch(e => (console.warn("[ui-content] editors_insights:", e), setEditorStatus("Failed to load editors_insights", true), [])),
    getSundayServices().catch(e => (console.warn("[ui-content] sunday_services:", e), setSundayServiceStatus("Failed to load sunday_services", true), setArchiveStatus("Failed to load sunday_services", true), [])),
    getSermonArchives().catch(e => (console.warn("[ui-content] sermon_archives:", e), setSermonArchiveStatus("Failed to load sermon_archives", true), []))
  ]);

  Object.assign(state, { months, weeks, reflections, media, editorsInsights, sundayServices, sermonArchives });
  populateWeekSelects();
  renderMonthlyCompassList(state);
  renderReflections(state);
  renderMedia(state);
  renderSermonArchivesList(state);
  renderEditorsInsightsList(state);
  renderSundayServicesList(state);
  renderSundayServiceArchive(state);
  if (syncPortal) await initPublicPortal();
}

function populateWeekSelects() {
  const html = state.weeks.length
    ? state.weeks.map(w => `<option value="${esc(w.service_date)}">${esc(w.service_date)} • ${esc(w.week_label || "")} — ${esc(w.title || "")}</option>`).join("")
    : `<option value="">No weekly curriculum items</option>`;
  ["ei-source-week", "dev-source-week"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = html;
    if (prev && state.weeks.some(w => w.service_date === prev)) sel.value = prev;
  });
}

function bindContentEvents() {
  if (state.bound) return;
  state.bound = true;

  findRealSubtabBar()?.addEventListener("click", e => {
    const btn = e.target.closest(".content-subtab");
    if (btn?.dataset.subtab) switchToSubtab(btn.dataset.subtab);
  });

  document.getElementById("ssa-search-input")?.addEventListener("input", () => renderSundayServiceArchive(state));
  document.getElementById("ssa-status-filter")?.addEventListener("change", () => renderSundayServiceArchive(state));
  document.getElementById("ssa-btn-reset")?.addEventListener("click", () => { resetArchiveForm(); setArchiveStatus(""); });
  document.getElementById("ssa-archive-form")?.addEventListener("submit", e => handleArchiveFormSubmit(e, () => refreshContentData({ syncPortal: true })));

  document.getElementById("btn-gen-compass-from-curr")?.addEventListener("click", () => applyCompassDraftToForm(state, document.getElementById("mt-key")?.value || state.months[0]?.month_key || "2027-01"));
  document.getElementById("btn-reset-monthly-theme")?.addEventListener("click", resetMonthlyThemeForm);
  document.getElementById("form-monthly-theme")?.addEventListener("submit", e => handleMonthlyThemeSubmit(e, state, () => refreshContentData({ syncPortal: true })));

  document.getElementById("btn-gen-editor-from-week")?.addEventListener("click", () => applyEditorDraftToForm(state, document.getElementById("ei-source-week")?.value || ""));
  document.getElementById("btn-gen-reflection-from-week")?.addEventListener("click", () => applyReflectionDraftToForm(state, document.getElementById("dev-source-week")?.value || ""));
  document.getElementById("btn-reset-sermon-archive")?.addEventListener("click", () => { resetSermonArchiveForm(); setSermonArchiveStatus(""); });
  document.getElementById("form-sermon-archive")?.addEventListener("submit", e => handleSermonArchiveSubmit(e, refreshContentData));

  document.getElementById("sa-type-filter")?.addEventListener("change", () => renderSermonArchivesList(state));
  document.getElementById("sa-search-query")?.addEventListener("input", () => renderSermonArchivesList(state));
  document.getElementById("ss-filter-query")?.addEventListener("input", () => renderSundayServicesList(state));
  document.getElementById("btn-reset-sunday-service")?.addEventListener("click", () => { resetSundayServiceForm(); setSundayServiceStatus(""); });
  document.getElementById("form-sunday-service")?.addEventListener("submit", e => handleSundayServiceSubmit(e, refreshContentData));

  document.getElementById("ei-start-date")?.addEventListener("change", e => {
    const labels = computeEditorDateLabels(e.target.value);
    if (labels.date_label && document.getElementById("ei-date-label")) document.getElementById("ei-date-label").value = labels.date_label;
    if (labels.header_date && document.getElementById("ei-header-date")) document.getElementById("ei-header-date").value = labels.header_date;
    if (document.getElementById("ei-raw-text")?.value.trim()) runEditorInsightParse(state);
  });

  document.getElementById("btn-parse-editor-insight")?.addEventListener("click", () => {
    const parsed = runEditorInsightParse(state);
    setEditorStatus(parsed ? "Preview ready." : "Please paste weekly insight text first.", !parsed);
  });
  document.getElementById("btn-save-editor-insight")?.addEventListener("click", e => saveEditorInsightFromForm(e, state, refreshContentData));
  document.getElementById("btn-reset-editor-insight")?.addEventListener("click", () => {
    document.getElementById("ei-edit-id").value = "";
    document.getElementById("ei-raw-text").value = "";
    document.getElementById("ei-parsed-preview")?.classList.add("hidden");
    setEditorStatus("");
    state.parsedDraft = null;
  });

  document.getElementById("form-weekly")?.addEventListener("submit", e => handleWeeklySubmit(e, () => refreshContentData({ syncPortal: true })));
  document.getElementById("form-devotion")?.addEventListener("submit", e => handleReflectionSubmit(e, () => refreshContentData({ syncPortal: true })));
  document.getElementById("form-media")?.addEventListener("submit", e => handleMediaSubmit(e, () => refreshContentData({ syncPortal: true })));
  registerWindowHandlers();
}

function registerWindowHandlers() {
  window.editSundayArchiveItem = id => editSundayArchiveItem(state, id);
  window.removeSundayArchiveItem = async id => { if (confirm("Delete this Sunday Service archive?")) { await deleteSundayService(id); await refreshContentData({ syncPortal: true }); } };
  window.editSermonArchiveItem = id => editSermonArchiveItem(state, id);
  window.removeSermonArchiveItem = async id => { if (confirm("Delete this sermon archive?")) { await deleteSermonArchive(id); await refreshContentData(); } };
  window.editMonthlyThemeItem = key => editMonthlyThemeItem(state, key);
  window.removeMonthlyThemeItem = key => removeMonthlyThemeItem(key, () => refreshContentData({ syncPortal: true }));
  window.openNewWeeklyModal = () => openWeeklyModalItem(state, null);
  window.openWeeklyModal = d => openWeeklyModalItem(state, d);
  window.removeWeeklyInsightItem = async d => { if (confirm(`Delete weekly entry on ${d}?`)) { await deleteWeeklyInsight(d); await refreshContentData({ syncPortal: true }); } };
  window.editSundayServiceItem = id => editSundayServiceItem(state, id);
  window.removeSundayServiceItem = async id => { if (confirm("Delete this Sunday Service entry?")) { await deleteSundayService(id); await refreshContentData(); } };
  window.editEditorInsightItem = id => editEditorInsightItem(state, id);
  window.removeEditorInsightItem = id => removeEditorInsightItem(id, refreshContentData);
  window.removeReflection = async id => { if (confirm("Delete this daily reflection?")) { await deleteContentItem("daily_reflections", id).catch(() => {}); await deleteContentItem("daily_devotions", id).catch(() => {}); await refreshContentData(); } };
  window.removeDevotion = window.removeReflection;
  window.removeMedia = async id => { if (confirm("Delete this media entry?")) { await deleteContentItem("media_galleries", id); await refreshContentData(); } };
}
