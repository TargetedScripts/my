/*
Nama Script: js/ui-content.js
File Terkoneksi / Dipakai: js/db-content.js, js/ui-portal.js, js/content/content-helpers.js, js/content/content-compass-editor.js, js/content/content-services-media.js
Tujuan Script: Mengkoordinasikan state konten, pemuatan data Firestore, binding event subtab/form, dan sinkronisasi tampilan portal publik.
*/

import {
  getMonthlyThemes, getWeeklyInsights, getDailyReflections,
  getMediaGalleries, getEditorsInsights, getSundayServices, getSermonArchives
} from "./db-content.js";
import { initPublicPortal } from "./ui-portal.js";
import {
  esc, findRealSubtabBar, switchToSubtab, computeEditorDateLabels,
  ensureWeeklyPosterFields, ensureSermonArchivesTabUI, ensureMonthlyCompassTabUI,
  ensureEditorsInsightTabUI, ensureDailyReflectionGeneratorUI,
  ensureSundayServicesStudioUI, ensureSundayServiceArchiveTabUI
} from "./content/content-helpers.js";
import {
  setEditorStatus, renderMonthlyCompassList, applyCompassDraftToForm,
  resetMonthlyThemeForm, handleMonthlyThemeSubmit, editMonthlyThemeItem,
  removeMonthlyThemeItem, runEditorInsightParse, renderEditorsInsightsList,
  applyEditorDraftToForm, saveEditorInsightFromForm, editEditorInsightItem,
  removeEditorInsightItem
} from "./content/content-compass-editor.js";
import {
  setArchiveStatus, setSundayServiceStatus, setSermonArchiveStatus,
  resetArchiveForm, renderSundayServiceArchive, handleArchiveFormSubmit,
  editSundayArchiveItem, removeSundayArchiveItem, renderSundayServicesList,
  resetSundayServiceForm, handleSundayServiceSubmit, editSundayServiceItem,
  renderSermonArchivesList, resetSermonArchiveForm, handleSermonArchiveSubmit,
  editSermonArchiveItem, renderReflections, renderMedia,
  applyReflectionDraftToForm, openWeeklyModalItem, handleWeeklySubmit,
  handleReflectionSubmit, handleMediaSubmit, deleteSundayService,
  deleteSermonArchive, deleteWeeklyInsight, deleteContentItem
} from "./content/content-services-media.js";

const contentState = {
  months: [], weeks: [], reflections: [], media: [],
  editorsInsights: [], sundayServices: [], sermonArchives: [],
  parsedDraft: null, eventsBound: false
};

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
    getMonthlyThemes().catch(err => (console.warn("[ui-content] monthly_themes failed:", err), [])),
    getWeeklyInsights().catch(err => (console.warn("[ui-content] weekly_insights failed:", err), [])),
    getDailyReflections().catch(err => (console.warn("[ui-content] daily_reflections failed:", err), [])),
    getMediaGalleries().catch(err => (console.warn("[ui-content] media_galleries failed:", err), [])),
    getEditorsInsights().catch(err => (console.warn("[ui-content] editors_insights failed:", err), setEditorStatus("Failed to load editors_insights: " + (err.message || err), true), [])),
    getSundayServices().catch(err => (console.warn("[ui-content] sunday_services failed:", err), setSundayServiceStatus("Failed to load sunday_services: " + (err.message || err), true), setArchiveStatus("Failed to load sunday_services: " + (err.message || err), true), [])),
    getSermonArchives().catch(err => (console.warn("[ui-content] sermon_archives failed:", err), setSermonArchiveStatus("Failed to load sermon_archives: " + (err.message || err), true), []))
  ]);

  Object.assign(contentState, { months, weeks, reflections, media, editorsInsights, sundayServices, sermonArchives });
  populateWeekSourceDropdowns();
  renderMonthlyCompassList(contentState);
  renderReflections(contentState);
  renderMedia(contentState);
  renderSermonArchivesList(contentState);
  renderEditorsInsightsList(contentState);
  renderSundayServicesList(contentState);
  renderSundayServiceArchive(contentState);
  if (syncPortal) await initPublicPortal();
}

function populateWeekSourceDropdowns() {
  const optionsHtml = contentState.weeks.length
    ? contentState.weeks.map(w => `<option value="${esc(w.service_date)}">${esc(w.service_date)} • ${esc(w.week_label || "")} — ${esc(w.title || "")}</option>`).join("")
    : `<option value="">No weekly curriculum items</option>`;
  ["ei-source-week", "dev-source-week"].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = optionsHtml;
    if (prev && contentState.weeks.some(w => w.service_date === prev)) sel.value = prev;
  });
}

function bindContentEvents() {
  if (contentState.eventsBound) return;
  contentState.eventsBound = true;

  const subtabBar = findRealSubtabBar();
  if (subtabBar) {
    subtabBar.addEventListener("click", e => {
      const btn = e.target.closest(".content-subtab");
      if (btn?.dataset.subtab) switchToSubtab(btn.dataset.subtab);
    });
  }

  document.getElementById("ssa-search-input")?.addEventListener("input", () => renderSundayServiceArchive(contentState));
  document.getElementById("ssa-status-filter")?.addEventListener("change", () => renderSundayServiceArchive(contentState));
  document.getElementById("ssa-btn-reset")?.addEventListener("click", () => { resetArchiveForm(); setArchiveStatus(""); });
  document.getElementById("ssa-archive-form")?.addEventListener("submit", e => handleArchiveFormSubmit(e, () => refreshContentData({ syncPortal: true })));

  document.getElementById("btn-gen-compass-from-curr")?.addEventListener("click", () => applyCompassDraftToForm(contentState, document.getElementById("mt-key")?.value || contentState.months[0]?.month_key || "2027-01"));
  document.getElementById("btn-reset-monthly-theme")?.addEventListener("click", resetMonthlyThemeForm);
  document.getElementById("form-monthly-theme")?.addEventListener("submit", e => handleMonthlyThemeSubmit(e, contentState, () => refreshContentData({ syncPortal: true })));

  document.getElementById("btn-gen-editor-from-week")?.addEventListener("click", () => applyEditorDraftToForm(contentState, document.getElementById("ei-source-week")?.value || ""));
  document.getElementById("btn-gen-reflection-from-week")?.addEventListener("click", () => applyReflectionDraftToForm(contentState, document.getElementById("dev-source-week")?.value || ""));
  document.getElementById("btn-reset-sermon-archive")?.addEventListener("click", () => { resetSermonArchiveForm(); setSermonArchiveStatus(""); });
  document.getElementById("form-sermon-archive")?.addEventListener("submit", e => handleSermonArchiveSubmit(e, refreshContentData));

  document.getElementById("sa-type-filter")?.addEventListener("change", () => renderSermonArchivesList(contentState));
  document.getElementById("sa-search-query")?.addEventListener("input", () => renderSermonArchivesList(contentState));
  document.getElementById("ss-filter-query")?.addEventListener("input", () => renderSundayServicesList(contentState));
  document.getElementById("btn-reset-sunday-service")?.addEventListener("click", () => { resetSundayServiceForm(); setSundayServiceStatus(""); });
  document.getElementById("form-sunday-service")?.addEventListener("submit", e => handleSundayServiceSubmit(e, refreshContentData));

  document.getElementById("ei-start-date")?.addEventListener("change", e => {
    const labels = computeEditorDateLabels(e.target.value);
    if (labels.date_label && document.getElementById("ei-date-label")) document.getElementById("ei-date-label").value = labels.date_label;
    if (labels.header_date && document.getElementById("ei-header-date")) document.getElementById("ei-header-date").value = labels.header_date;
    if (document.getElementById("ei-raw-text")?.value.trim()) runEditorInsightParse(contentState);
  });

  document.getElementById("btn-parse-editor-insight")?.addEventListener("click", () => {
    const parsed = runEditorInsightParse(contentState);
    if (!parsed) { setEditorStatus("Please paste weekly insight text first.", true); alert("Please paste weekly insight text first."); }
    else setEditorStatus("Preview generated. Click Save to Firestore to persist.");
  });

  document.getElementById("btn-save-editor-insight")?.addEventListener("click", e => saveEditorInsightFromForm(e, contentState, refreshContentData));
  document.getElementById("btn-reset-editor-insight")?.addEventListener("click", () => {
    document.getElementById("ei-edit-id").value = "";
    document.getElementById("ei-raw-text").value = "";
    document.getElementById("ei-parsed-preview")?.classList.add("hidden");
    setEditorStatus("");
    contentState.parsedDraft = null;
  });

  document.getElementById("form-weekly")?.addEventListener("submit", e => handleWeeklySubmit(e, () => refreshContentData({ syncPortal: true })));
  document.getElementById("form-devotion")?.addEventListener("submit", e => handleReflectionSubmit(e, () => refreshContentData({ syncPortal: true })));
  document.getElementById("form-media")?.addEventListener("submit", e => handleMediaSubmit(e, () => refreshContentData({ syncPortal: true })));
  registerContentWindowHandlers();
}

function registerContentWindowHandlers() {
  window.editSundayArchiveItem = id => editSundayArchiveItem(contentState, id);
  window.removeSundayArchiveItem = async id => { await removeSundayArchiveItem(id, () => refreshContentData({ syncPortal: true })); };
  window.editSermonArchiveItem = id => editSermonArchiveItem(contentState, id);
  window.removeSermonArchiveItem = async id => { if (confirm("Delete this sermon archive?")) { await deleteSermonArchive(id); await refreshContentData(); setSermonArchiveStatus("Archive deleted."); } };
  window.editMonthlyThemeItem = key => editMonthlyThemeItem(contentState, key);
  window.removeMonthlyThemeItem = key => removeMonthlyThemeItem(key, () => refreshContentData({ syncPortal: true }));
  window.openNewWeeklyModal = () => openWeeklyModalItem(contentState, null);
  window.openWeeklyModal = serviceDate => openWeeklyModalItem(contentState, serviceDate);
  window.removeWeeklyInsightItem = async serviceDate => { if (confirm(`Delete weekly entry on ${serviceDate}?`)) { await deleteWeeklyInsight(serviceDate); await refreshContentData({ syncPortal: true }); } };
  window.editSundayServiceItem = id => editSundayServiceItem(contentState, id);
  window.removeSundayServiceItem = async id => { if (confirm("Delete this Sunday Service entry from Firestore?")) { await deleteSundayService(id); await refreshContentData(); setSundayServiceStatus("Entry deleted."); } };
  window.editEditorInsightItem = id => editEditorInsightItem(contentState, id);
  window.removeEditorInsightItem = id => removeEditorInsightItem(id, refreshContentData);
  window.removeReflection = async id => { if (confirm("Delete this daily reflection?")) { await deleteContentItem("daily_reflections", id).catch(() => {}); await deleteContentItem("daily_devotions", id).catch(() => {}); await refreshContentData(); } };
  window.removeDevotion = window.removeReflection;
  window.removeMedia = async id => { if (confirm("Delete this media entry?")) { await deleteContentItem("media_galleries", id); await refreshContentData(); } };
}
