/**
 * Nama Script: js/media-publications-tab.js
 * File Terkoneksi / Dipakai: ./firebase-config.js, ./content/publications-draft-helpers.js, ./content/annual-anchor-monthly-sync.js, ./content/gemini-compass-ai.js, ./content/monthly-compass-ui.js
 * Tujuan Script: Mengelola subtab The Monthly Compass (mulai Jan 2027 dari weekly_guidelines) & The Annual Anchor (< 200 baris aktif).
 */

import { db } from "./firebase-config.js";
import { collection, doc, getDoc, getDocs, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { MONTH_NAMES_ID, esc, setVal, showEl, generateAnnualAnchorDraft, generateMonthlyCompassDraft, fetchRosterSpeakerMap } from "./content/publications-draft-helpers.js";
import { fetchMonthlyThemesMap, mergeMonthsWithCurriculum, syncMonthsToMonthlyThemes } from "./content/annual-anchor-monthly-sync.js";
import { getSavedGeminiApiKey, setSavedGeminiApiKey, generateOpeningDraftWithAI, generateReflectionDraftWithAI } from "./content/gemini-compass-ai.js";
import { buildCompassMonthOptions, ensureCompassActionButtons, ensureGeminiApiKeyTabUI, formatMonthOptionLabel } from "./content/monthly-compass-ui.js";

export function initMediaPublicationsTab() {
  const subtabButtons = document.querySelectorAll(".archive-subtab");
  const subpanels = document.querySelectorAll(".archive-subpanel");
  subtabButtons.forEach(btn => btn.addEventListener("click", e => {
    e.stopImmediatePropagation();
    const target = btn.dataset.archiveSubtab;
    subtabButtons.forEach(b => {
      const active = b.dataset.archiveSubtab === target;
      b.classList.toggle("bg-slate-900", active); b.classList.toggle("text-white", active);
      b.classList.toggle("bg-slate-100", !active); b.classList.toggle("text-slate-700", !active);
    });
    subpanels.forEach(p => showEl(p, p.id === `archive-subpanel-${target}`));
  }, true));

  const mcMonthSelect = document.getElementById("mc-month-select"), mcDbBadge = document.getElementById("mc-db-badge"), mcStatusMsg = document.getElementById("mc-status-msg"), mcEditorContainer = document.getElementById("mc-editor-container"), mcPublishedCheck = document.getElementById("mc-published-check"), mcGreeting = document.getElementById("mc-greeting"), mcThemeRef = document.getElementById("mc-theme-ref"), mcIntro = document.getElementById("mc-intro"), mcWeeksEditor = document.getElementById("mc-weeks-editor"), mcReflection = document.getElementById("mc-reflection"), mcClosing = document.getElementById("mc-closing"), mcSyncRosterBtn = document.getElementById("mc-sync-roster-btn"), mcRegenerateBtn = document.getElementById("mc-regenerate-btn"), mcPublishBtn = document.getElementById("mc-publish-btn");
  const aaYearSelect = document.getElementById("aa-year-select"), aaDbBadge = document.getElementById("aa-db-badge"), aaStatusMsg = document.getElementById("aa-status-msg"), aaEditorContainer = document.getElementById("aa-editor-container"), aaPublishedCheck = document.getElementById("aa-published-check"), aaTitle = document.getElementById("aa-title"), aaSubtitle = document.getElementById("aa-subtitle"), aaPrologue = document.getElementById("aa-prologue"), aaGreeting = document.getElementById("aa-greeting"), aaWelcome = document.getElementById("aa-welcome"), aaMonthsEditor = document.getElementById("aa-months-editor"), aaReflection = document.getElementById("aa-reflection"), aaClosing = document.getElementById("aa-closing"), aaRegenerateBtn = document.getElementById("aa-regenerate-btn"), aaPublishBtn = document.getElementById("aa-publish-btn");

  ensureGeminiApiKeyTabUI();
  ensureCompassActionButtons();

  let monthlyThemesCache = [], weeklyGuidelinesCache = [], rosterMapCache = {}, monthlyMapCache = new Map(), currentMcData = null, currentAaData = null;

  function buildPublicWeeksFromGuideline(monthKey, existingWeeks = [], monthDoc = null) {
    const byDate = new Map((Array.isArray(existingWeeks) ? existingWeeks : []).filter(w => w?.date).map(w => [String(w.date).trim(), w]));
    const docs = weeklyGuidelinesCache.filter(w => {
      const d = String(w.serviceDate || w.service_date || w.date || w.id || "").trim();
      const mk = String(w.monthKey || w.month_key || d.slice(0, 7) || "").trim();
      return mk === monthKey && /^\d{4}-\d{2}-\d{2}$/.test(d);
    }).sort((a, b) => String(a.serviceDate || a.service_date || a.date || a.id || "").localeCompare(String(b.serviceDate || b.service_date || b.date || b.id || "")));
    if (!docs.length) return existingWeeks || [];
    const themeRef = String(monthDoc?.title || monthDoc?.subtitle || monthDoc?.focus || "").trim();
    return docs.map((w, idx) => {
      const dateStr = String(w.serviceDate || w.service_date || w.date || w.id || "").trim();
      const prev = byDate.get(dateStr);
      const title = String(w.title || `Tema Minggu ${idx + 1}`).trim();
      const guideSpeaker = String(w.speakerGuideline || w.speaker || "").trim();
      const rosterSpk = rosterMapCache?.[dateStr] ? String(rosterMapCache[dateStr]).trim() : "";
      const speaker = prev?.speaker && prev.speaker !== "TBA" ? prev.speaker : (rosterSpk || guideSpeaker || "TBA");
      const speakerSource = prev?.speaker && prev.speaker !== "TBA" ? (prev.speakerSource || "manual") : (rosterSpk ? "roster" : (guideSpeaker ? "guideline" : "manual"));
      const publicSummary = String(w.summary || w.description || w.subtitle || w.focus || w.narrative || "").trim() || (themeRef ? `Pesan mingguan "${title}" dalam rangkaian tema "${themeRef}".` : `Pesan mingguan "${title}" bagi jemaat.`);
      const [yr, mm, dd] = dateStr.split("-");
      return { date: dateStr, weekLabel: `Minggu ${idx + 1} (${Number(dd)}/${mm}/${yr})`, title, speaker, speakerSource, narrative: publicSummary };
    });
  }

  function renderMcWeeks(weeks = []) {
    if (!mcWeeksEditor) return;
    mcWeeksEditor.innerHTML = weeks.length ? weeks.map((w, idx) => `<div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5" data-mc-week-idx="${idx}"><div class="flex flex-wrap items-center justify-between gap-2"><span class="font-bold text-slate-900 text-xs">${esc(w.weekLabel || `Minggu ${idx + 1}`)} <span class="text-slate-400 font-mono">(${esc(w.date || "-")})</span></span><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700">Speaker: ${esc(w.speaker || "TBA")} (${esc(w.speakerSource || "manual")})</span></div><div class="grid grid-cols-1 sm:grid-cols-3 gap-2"><div class="sm:col-span-2"><label class="font-semibold text-slate-600">Weekly Theme Title</label><input type="text" data-field="title" value="${esc(w.title || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5 font-semibold" /></div><div><label class="font-semibold text-slate-600">Speaker (Sync / Override)</label><input type="text" data-field="speaker" value="${esc(w.speaker || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div></div><div><label class="font-semibold text-slate-600">Narasi / Ringkasan Mingguan (Publik)</label><textarea data-field="narrative" rows="3" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5 leading-relaxed">${esc(w.narrative || "")}</textarea></div></div>`).join("")
      : `<div class="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-500">Belum ada data mingguan untuk bulan ini di kurikulum.</div>`;
  }

  function collectMcState() {
    const monthKey = mcMonthSelect.value, [yr] = monthKey.split("-");
    const weeks = [...mcWeeksEditor.querySelectorAll("[data-mc-week-idx]")].map((card, idx) => {
      const base = currentMcData?.weeks?.[idx] || {}, spk = card.querySelector('[data-field="speaker"]')?.value.trim() || base.speaker || "";
      return { date: base.date || "", weekLabel: base.weekLabel || `Minggu ${idx + 1}`, title: card.querySelector('[data-field="title"]')?.value.trim() || base.title || "", speaker: spk, speakerSource: spk !== (base.speaker || "") ? "manual" : (base.speakerSource || "manual"), narrative: card.querySelector('[data-field="narrative"]')?.value.trim() || base.narrative || "" };
    });
    return { monthKey, year: yr, monthThemeTitle: (mcThemeRef?.value || "").trim(), greeting: (mcGreeting?.value || "").trim() || "Shalom,", intro: (mcIntro?.value || "").trim(), weeks, reflection: (mcReflection?.value || "").trim(), closing: "Kiranya Tuhan Yesus memberkati.", published: Boolean(mcPublishedCheck?.checked) };
  }

  function populateMc(data) {
    currentMcData = data;
    ensureCompassActionButtons();
    if (mcPublishedCheck) mcPublishedCheck.checked = data.published !== false;
    setVal(mcGreeting, data.greeting || "Shalom,"); setVal(mcThemeRef, data.monthThemeTitle || ""); setVal(mcIntro, data.intro || "");
    renderMcWeeks(data.weeks || []); setVal(mcReflection, data.reflection || ""); setVal(mcClosing, "Kiranya Tuhan Yesus memberkati.");
    showEl(mcEditorContainer, true);
  }

  async function freshMcDraft(monthKey) {
    rosterMapCache = await fetchRosterSpeakerMap();
    const mDoc = monthlyThemesCache.find(m => String(m.monthKey || m.month_key || m.id || "") === monthKey) || null;
    const wDocs = weeklyGuidelinesCache.filter(w => String(w.monthKey || w.month_key || w.serviceDate || w.service_date || w.date || w.id || "").slice(0, 7) === monthKey);
    const base = generateMonthlyCompassDraft(monthKey, mDoc, wDocs, rosterMapCache);
    return { ...base, weeks: buildPublicWeeksFromGuideline(monthKey, base.weeks, mDoc), closing: "Kiranya Tuhan Yesus memberkati." };
  }

  async function selectMcMonth(monthKey, askIfMissing = true) {
    if (!monthKey) return;
    if (mcStatusMsg) mcStatusMsg.textContent = "Memeriksa data di database...";
    try {
      const mDoc = monthlyThemesCache.find(m => String(m.monthKey || m.month_key || m.id || "") === monthKey) || null;
      const snap = await getDoc(doc(db, "monthly_compass", monthKey));
      if (snap.exists()) {
        const rawSaved = snap.data() || {};
        const syncedWeeks = buildPublicWeeksFromGuideline(monthKey, rawSaved.weeks, mDoc);
        const saved = { monthKey, ...rawSaved, monthThemeTitle: mDoc?.title || rawSaved.monthThemeTitle || "", weeks: syncedWeeks, closing: "Kiranya Tuhan Yesus memberkati." };
        populateMc(saved);
        if (mcDbBadge) { mcDbBadge.textContent = saved.published === false ? "Saved (Draft)" : "Published in DB"; mcDbBadge.className = "inline-block px-3 py-2 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800"; }
        if (mcStatusMsg) mcStatusMsg.textContent = `Data ${monthKey} disinkronkan dari Weekly Themes Guideline (klik Save & Publish untuk menyimpan).`;
        return;
      }
      showEl(mcEditorContainer, false);
      if (mcDbBadge) { mcDbBadge.textContent = "Not Yet in DB"; mcDbBadge.className = "inline-block px-3 py-2 rounded-xl text-xs font-bold bg-amber-100 text-amber-900"; }
      if (askIfMissing && !window.confirm(`Data The Monthly Compass untuk bulan ${monthKey} belum ada di database.\n\nKlik OK untuk men-generate draf awal.`)) return;
      populateMc(await freshMcDraft(monthKey));
      if (mcStatusMsg) mcStatusMsg.textContent = `Draf baru ${monthKey} berhasil di-generate ke editor.`;
    } catch (err) { if (mcStatusMsg) mcStatusMsg.textContent = `Gagal memuat ${monthKey}: ${err.message}`; }
  }

  async function handleRegenerateIntro() {
    const mk = mcMonthSelect?.value; if (!mk) return;
    const mDoc = monthlyThemesCache.find(m => String(m.monthKey || m.month_key || m.id || "") === mk) || { title: mcThemeRef?.value || "" };
    const res = await generateOpeningDraftWithAI(mk, mDoc, mcIntro?.value || "");
    setVal(mcIntro, res.text);
    if (mcStatusMsg) mcStatusMsg.textContent = `${mk} Intro: ${res.reason}`;
  }

  async function handleRegenerateReflection() {
    const mk = mcMonthSelect?.value; if (!mk) return;
    const cur = collectMcState();
    const res = await generateReflectionDraftWithAI(mk, cur.monthThemeTitle, cur.weeks, mcReflection?.value || "");
    setVal(mcReflection, res.text);
    setVal(mcClosing, "Kiranya Tuhan Yesus memberkati.");
    if (mcStatusMsg) mcStatusMsg.textContent = `${mk} Reflection: ${res.reason}`;
  }

  function renderAaMonths(months = []) {
    if (!aaMonthsEditor) return;
    aaMonthsEditor.innerHTML = months.map((m, idx) => `<div class="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2" data-aa-month-idx="${idx}"><div class="flex items-center justify-between"><span class="font-bold text-slate-900">${esc(String(m.monthNumber || idx + 1))}. ${esc(m.monthName || "")}</span><span class="text-[10px] font-mono text-slate-500">${esc(m.monthKey || "")}</span></div><div><label class="font-semibold text-slate-600">Theme Title</label><input type="text" data-field="theme" value="${esc(m.theme || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5 font-semibold" /></div><div class="grid grid-cols-1 sm:grid-cols-2 gap-2"><div><label class="font-semibold text-slate-600">Fokus</label><input type="text" data-field="focus" value="${esc(m.focus || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div><div><label class="font-semibold text-slate-600">Bahan Bacaan</label><input type="text" data-field="reading" value="${esc(m.reading || "")}" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5" /></div></div><div><label class="font-semibold text-slate-600">Narasi Bulanan</label><textarea data-field="summary" rows="2" class="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg mt-0.5 leading-relaxed">${esc(m.summary || "")}</textarea></div></div>`).join("");
  }

  function collectAaState() {
    const yearStr = aaYearSelect.value;
    const months = [...aaMonthsEditor.querySelectorAll("[data-aa-month-idx]")].map((card, idx) => {
      const base = currentAaData?.months?.[idx] || {}, mm = String(idx + 1).padStart(2, "0");
      return { monthNumber: base.monthNumber || idx + 1, monthKey: base.monthKey || `${yearStr}-${mm}`, monthName: base.monthName || MONTH_NAMES_ID[mm], theme: card.querySelector('[data-field="theme"]')?.value.trim() || "", focus: card.querySelector('[data-field="focus"]')?.value.trim() || "", reading: card.querySelector('[data-field="reading"]')?.value.trim() || "", summary: card.querySelector('[data-field="summary"]')?.value.trim() || "" };
    });
    return { year: yearStr, annualTitle: (aaTitle?.value || "").trim(), subtitle: (aaSubtitle?.value || "").trim(), prologue: (aaPrologue?.value || "").trim(), greeting: (aaGreeting?.value || "").trim() || "Shalom,", welcome: (aaWelcome?.value || "").trim(), months, annualReflection: (aaReflection?.value || "").trim(), closing: (aaClosing?.value || "").trim() || "Kiranya Tuhan Yesus memberkati.", published: Boolean(aaPublishedCheck?.checked) };
  }

  function populateAa(data) {
    currentAaData = data;
    if (aaPublishedCheck) aaPublishedCheck.checked = data.published !== false;
    setVal(aaTitle, data.annualTitle || ""); setVal(aaSubtitle, data.subtitle || ""); setVal(aaPrologue, data.prologue || "");
    setVal(aaGreeting, data.greeting || "Shalom,"); setVal(aaWelcome, data.welcome || ""); renderAaMonths(data.months || []);
    setVal(aaReflection, data.annualReflection || ""); setVal(aaClosing, data.closing || "Kiranya Tuhan Yesus memberkati.");
    showEl(aaEditorContainer, true);
  }

  async function freshAaDraft(yearStr) {
    monthlyMapCache = await fetchMonthlyThemesMap();
    monthlyThemesCache = Array.from(monthlyMapCache.values());
    const draft = generateAnnualAnchorDraft(yearStr, monthlyThemesCache.filter(m => String(m.month_key || m.id || "").startsWith(`${yearStr}-`)));
    return { ...draft, months: mergeMonthsWithCurriculum(draft.months, yearStr, monthlyMapCache, MONTH_NAMES_ID) };
  }

  async function selectAaYear(yearStr, askIfMissing = true) {
    if (!yearStr) return;
    if (aaStatusMsg) aaStatusMsg.textContent = "Memeriksa data di database...";
    try {
      monthlyMapCache = await fetchMonthlyThemesMap();
      monthlyThemesCache = Array.from(monthlyMapCache.values());
      const snap = await getDoc(doc(db, "annual_anchors", yearStr));
      if (snap.exists()) {
        const saved = { year: yearStr, ...snap.data() };
        populateAa({ ...saved, months: mergeMonthsWithCurriculum(saved.months, yearStr, monthlyMapCache, MONTH_NAMES_ID) });
        if (aaDbBadge) { aaDbBadge.textContent = saved.published === false ? "Saved (Draft)" : "Published in DB"; aaDbBadge.className = "inline-block px-3 py-2 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800"; }
        if (aaStatusMsg) aaStatusMsg.textContent = `Data The Annual Anchor tahun ${yearStr} dimuat & disinkronkan dengan Curriculum Monthly Themes.`;
        return;
      }
      showEl(aaEditorContainer, false);
      if (aaDbBadge) { aaDbBadge.textContent = "Not Yet in DB"; aaDbBadge.className = "inline-block px-3 py-2 rounded-xl text-xs font-bold bg-amber-100 text-amber-900"; }
      if (askIfMissing && !window.confirm(`Data The Annual Anchor untuk tahun ${yearStr} belum ada di database.\n\nKlik OK untuk men-generate draf awal dari kurikulum.`)) return;
      populateAa(await freshAaDraft(yearStr));
      if (aaStatusMsg) aaStatusMsg.textContent = `Draf baru tahun ${yearStr} berhasil di-generate dari kurikulum.`;
    } catch (err) { if (aaStatusMsg) aaStatusMsg.textContent = `Gagal memuat tahun ${yearStr}: ${err.message}`; }
  }

  document.getElementById("mc-toggle-apikey-tab")?.addEventListener("click", () => {
    document.getElementById("mc-apikey-panel")?.classList.toggle("hidden");
  });
  document.getElementById("mc-save-apikey-btn")?.addEventListener("click", () => {
    const val = document.getElementById("mc-gemini-key-input")?.value || "";
    const ok = setSavedGeminiApiKey(val);
    const badge = document.getElementById("mc-apikey-status-badge");
    const fb = document.getElementById("mc-apikey-feedback");
    const cur = getSavedGeminiApiKey();
    if (badge) {
      badge.textContent = cur ? `Key Recorded (...${cur.slice(-4)})` : "No Key Recorded";
      badge.className = `px-2.5 py-1 rounded-full text-[11px] font-bold ${cur ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`;
    }
    if (fb) fb.textContent = ok ? (cur ? "Gemini API key saved to browser storage." : "Gemini API key removed.") : "Unable to save key in browser storage.";
  });
  document.getElementById("mc-clear-apikey-btn")?.addEventListener("click", () => {
    setSavedGeminiApiKey("");
    const inp = document.getElementById("mc-gemini-key-input");
    if (inp) inp.value = "";
    const badge = document.getElementById("mc-apikey-status-badge");
    const fb = document.getElementById("mc-apikey-feedback");
    if (badge) { badge.textContent = "No Key Recorded"; badge.className = "px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900"; }
    if (fb) fb.textContent = "Gemini API key cleared.";
  });

  mcMonthSelect?.addEventListener("change", () => selectMcMonth(mcMonthSelect.value, true));
  mcSyncRosterBtn?.addEventListener("click", async () => {
    const mk = mcMonthSelect.value; if (!mk) return;
    const cur = currentMcData ? collectMcState() : await freshMcDraft(mk);
    rosterMapCache = await fetchRosterSpeakerMap();
    populateMc({ ...cur, weeks: (cur.weeks || []).map(w => w.date && rosterMapCache[w.date] ? { ...w, speaker: rosterMapCache[w.date].trim(), speakerSource: "roster" } : w) });
    if (mcStatusMsg) mcStatusMsg.textContent = "Nama pembicara disinkronkan dari Sunday Roster.";
  });
  mcRegenerateBtn?.addEventListener("click", handleRegenerateIntro);
  document.getElementById("mc-regen-intro-btn")?.addEventListener("click", handleRegenerateIntro);
  document.getElementById("mc-regen-reflection-btn")?.addEventListener("click", handleRegenerateReflection);
  mcPublishBtn?.addEventListener("click", async () => {
    const mk = mcMonthSelect.value; if (!mk) return;
    const payload = collectMcState();
    try {
      await setDoc(doc(db, "monthly_compass", mk), { ...payload, updatedAt: serverTimestamp() }, { merge: true });
      currentMcData = payload;
      if (mcDbBadge) { mcDbBadge.textContent = payload.published ? "Published in DB" : "Saved (Draft)"; mcDbBadge.className = "inline-block px-3 py-2 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800"; }
      if (mcStatusMsg) mcStatusMsg.textContent = `Berhasil disimpan ke database (monthly_compass/${mk}).`;
    } catch (err) { if (mcStatusMsg) mcStatusMsg.textContent = `Gagal menyimpan: ${err.message}`; }
  });

  aaYearSelect?.addEventListener("change", () => selectAaYear(aaYearSelect.value, true));
  aaRegenerateBtn?.addEventListener("click", async () => {
    const yr = aaYearSelect.value; if (!yr || !window.confirm(`Generate ulang draf The Annual Anchor untuk tahun ${yr} dari kurikulum?`)) return;
    populateAa(await freshAaDraft(yr));
    if (aaStatusMsg) aaStatusMsg.textContent = `Draf tahun ${yr} telah di-generate ulang dari kurikulum.`;
  });
  aaPublishBtn?.addEventListener("click", async () => {
    const yr = aaYearSelect.value; if (!yr) return;
    const payload = collectAaState();
    try {
      await setDoc(doc(db, "annual_anchors", yr), { ...payload, updatedAt: serverTimestamp() }, { merge: true });
      await syncMonthsToMonthlyThemes(payload.months, monthlyMapCache);
      monthlyThemesCache = Array.from(monthlyMapCache.values());
      currentAaData = payload;
      if (aaDbBadge) { aaDbBadge.textContent = payload.published ? "Published in DB" : "Saved (Draft)"; aaDbBadge.className = "inline-block px-3 py-2 rounded-xl text-xs font-bold bg-emerald-100 text-emerald-800"; }
      if (aaStatusMsg) aaStatusMsg.textContent = `Berhasil disimpan ke annual_anchors/${yr} & disinkronkan ke monthly_themes.`;
    } catch (err) { if (aaStatusMsg) aaStatusMsg.textContent = `Gagal menyimpan: ${err.message}`; }
  });

  (async () => {
    try {
      const [mSnap, wgSnap, wiSnap] = await Promise.all([getDocs(collection(db, "monthly_themes")), getDocs(collection(db, "weekly_guidelines")).catch(() => ({ docs: [] })), getDocs(collection(db, "weekly_insights")).catch(() => ({ docs: [] }))]);
      monthlyMapCache = new Map();
      mSnap.forEach(d => { const raw = d.data() || {}, k = String(raw.month_key || raw.monthKey || d.id || "").trim(); if (/^\d{4}-\d{2}$/.test(k)) monthlyMapCache.set(k, { id: d.id, month_key: k, ...raw }); });
      monthlyThemesCache = Array.from(monthlyMapCache.values());
      const srcDocs = wgSnap.docs.length > 0 ? wgSnap.docs : wiSnap.docs;
      weeklyGuidelinesCache = srcDocs.map(d => ({ id: d.id, ...d.data() }));
      const rawMonths = [...monthlyThemesCache.map(m => m.month_key), ...weeklyGuidelinesCache.map(w => String(w.monthKey || w.month_key || w.serviceDate || w.service_date || w.date || w.id || "").slice(0, 7).trim())];
      const months = buildCompassMonthOptions(rawMonths);
      if (mcMonthSelect) {
        mcMonthSelect.innerHTML = months.map(k => `<option value="${k}">${formatMonthOptionLabel(k)}</option>`).join("");
        const defM = months.includes("2027-01") ? "2027-01" : (months[0] || "2027-01");
        mcMonthSelect.value = defM;
        await selectMcMonth(defM, false);
      }
      const years = [...new Set([...rawMonths.map(k => k.slice(0, 4)), "2026", "2027"])].filter(y => /^\d{4}$/.test(y)).sort();
      if (aaYearSelect) {
        aaYearSelect.innerHTML = years.map(y => `<option value="${y}">${y}</option>`).join("");
        const defY = years.includes("2026") ? "2026" : years[0];
        aaYearSelect.value = defY;
        await selectAaYear(defY, false);
      }
    } catch (err) {
      if (mcStatusMsg) mcStatusMsg.textContent = `Gagal memuat daftar bulan/tahun: ${err.message}`;
      if (aaStatusMsg) aaStatusMsg.textContent = `Gagal memuat daftar tahun: ${err.message}`;
    }
  })();
}
