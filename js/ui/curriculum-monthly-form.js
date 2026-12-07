/*
Nama Script: js/ui/curriculum-monthly-form.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-tab.js; memakai ../services/curriculum-service.js
Tujuan Script: Menyediakan form data entry manual Monthly Theme di subtab Monthly Themes pada repository my.ifgfpalmy.org.
*/

import { saveMonthlyThemeDoc } from "../services/curriculum-service.js";

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val ?? "";
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function getFormMountPoint() {
  // Mount form directly above #curr-monthly-list when present, otherwise inside #panel-curriculum.
  const listEl = document.getElementById("curr-monthly-list");
  if (listEl && listEl.parentElement) {
    return { parent: listEl.parentElement, beforeEl: listEl };
  }
  const panel = document.getElementById("panel-curriculum");
  return panel ? { parent: panel, beforeEl: null } : null;
}

function extractParentheticalScripture(topicInput) {
  const raw = String(topicInput || "").trim();
  const match = raw.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (!match) return { topicOnly: raw, extractedScripture: "" };
  return {
    topicOnly: match[1].trim(),
    extractedScripture: match[2].trim()
  };
}

export function ensureMonthlyFormUI() {
  if (document.getElementById("form-curr-monthly")) return;
  const mount = getFormMountPoint();
  if (!mount?.parent) return;

  const hasExternalStatus = Boolean(document.getElementById("curr-status"));
  const statusHtml = hasExternalStatus
    ? `<span id="curr-form-status" class="text-[11px] font-semibold text-emerald-700"></span>`
    : `<span id="curr-status" class="text-[11px] font-semibold text-emerald-700"></span>`;

  const wrapper = document.createElement("div");
  wrapper.id = "curr-monthly-form-card";
  wrapper.className = "bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 mb-4 text-xs";
  wrapper.innerHTML = `
    <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
      <h4 id="curr-form-title" class="font-bold text-sm text-slate-900">Monthly Theme Data Entry</h4>
      <button type="button" id="curr-reset-btn" class="text-[11px] font-semibold text-slate-600 hover:underline">Clear Form</button>
    </div>
    <form id="form-curr-monthly" class="space-y-2.5">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Month Key (YYYY-MM)</label>
          <input type="text" id="curr-month-key" required placeholder="2027-01" pattern="\\d{4}-\\d{2}" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white font-mono" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Month</label>
          <input type="text" id="curr-month-name" placeholder="January 2027" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Year Theme / Phase</label>
          <input type="text" id="curr-phase" placeholder="2027 - Align in Purpose" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Title</label>
          <input type="text" id="curr-title" required placeholder="Begin to See" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Subtitle</label>
          <input type="text" id="curr-subtitle" placeholder="Optional subtitle" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Passage</label>
          <input type="text" id="curr-passages" placeholder="Exodus 1-2" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Main Topic & Scripture</label>
          <input type="text" id="curr-topic" placeholder="Vision (Mat 6:22)" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div>
        <label class="font-semibold text-slate-600">Synopsis</label>
        <textarea id="curr-synopsis" rows="3" placeholder="Synopsis..." class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white"></textarea>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Preacher Guide (Optional)</label>
          <input type="text" id="curr-preacher-guide" placeholder="Optional" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Notable Events (Optional)</label>
          <input type="text" id="curr-events" placeholder="Optional" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <input type="hidden" id="curr-scripture" />
      <input type="hidden" id="curr-keyword" />
      <div class="flex items-center gap-3">
        <button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">
          Save Monthly Theme
        </button>
        ${statusHtml}
      </div>
    </form>
  `;

  mount.parent.insertBefore(wrapper, mount.beforeEl || null);
}

export function resetMonthlyThemeForm() {
  setText("curr-form-title", "Monthly Theme Data Entry");
  [
    "curr-month-key", "curr-month-name", "curr-phase", "curr-title", "curr-subtitle",
    "curr-passages", "curr-topic", "curr-synopsis", "curr-preacher-guide",
    "curr-events", "curr-scripture", "curr-keyword"
  ].forEach((id) => setVal(id, ""));
}

export function fillMonthlyThemeForm(item, key) {
  ensureMonthlyFormUI();
  setText("curr-form-title", `Edit Monthly Theme (${key})`);
  setVal("curr-month-key", item.month_key || key);
  setVal("curr-month-name", item.month_name || "");
  setVal("curr-phase", item.phase || "");
  setVal("curr-title", item.title || "");
  setVal("curr-subtitle", item.subtitle || "");
  setVal("curr-passages", item.passages || "");
  const topicText = item.main_topic || item.topic || "";
  const combined = item.scripture && !topicText.includes(item.scripture)
    ? `${topicText} (${item.scripture})`.trim()
    : topicText;
  setVal("curr-topic", combined);
  setVal("curr-scripture", item.scripture || "");
  setVal("curr-synopsis", item.synopsis || "");
  setVal("curr-preacher-guide", item.preacher_guide || "");
  setVal("curr-events", item.notable_events || "");
  setVal("curr-keyword", item.keyword || "");
  document.getElementById("form-curr-monthly")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

export function bindMonthlyThemeForm(onSaved, onStatus) {
  ensureMonthlyFormUI();
  const form = document.getElementById("form-curr-monthly");
  if (!form || form.dataset.bound === "1") return;
  form.dataset.bound = "1";

  const topicEl = document.getElementById("curr-topic");
  const scriptureEl = document.getElementById("curr-scripture");

  // Sync parenthetical verse into hidden scripture field so service layer receives it cleanly.
  topicEl?.addEventListener("blur", () => {
    const { extractedScripture } = extractParentheticalScripture(topicEl.value);
    if (extractedScripture && scriptureEl && !scriptureEl.value.trim()) {
      scriptureEl.value = extractedScripture;
    }
  });

  document.getElementById("curr-reset-btn")?.addEventListener("click", () => {
    resetMonthlyThemeForm();
    onStatus?.("");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const monthKey = document.getElementById("curr-month-key")?.value.trim() || "";
    if (!/^\d{4}-\d{2}$/.test(monthKey)) {
      onStatus?.("Use YYYY-MM format (e.g., 2027-01).", true);
      return;
    }

    const rawTopic = topicEl?.value.trim() || "";
    const { extractedScripture } = extractParentheticalScripture(rawTopic);
    const resolvedScripture = (scriptureEl?.value.trim() || extractedScripture || "");

    const payload = {
      month_key: monthKey,
      month_name: document.getElementById("curr-month-name")?.value.trim() || "",
      phase: document.getElementById("curr-phase")?.value.trim() || "",
      title: document.getElementById("curr-title")?.value.trim() || "",
      subtitle: document.getElementById("curr-subtitle")?.value.trim() || "",
      passages: document.getElementById("curr-passages")?.value.trim() || "",
      main_topic: rawTopic,
      scripture: resolvedScripture,
      synopsis: document.getElementById("curr-synopsis")?.value.trim() || "",
      preacher_guide: document.getElementById("curr-preacher-guide")?.value.trim() || "",
      notable_events: document.getElementById("curr-events")?.value.trim() || "",
      keyword: document.getElementById("curr-keyword")?.value.trim() || ""
    };

    try {
      onStatus?.(`Saving ${monthKey}...`);
      await saveMonthlyThemeDoc(monthKey, payload);
      resetMonthlyThemeForm();
      await onSaved?.();
      onStatus?.(`Saved ${monthKey}.`);
    } catch (err) {
      console.error("[curriculum-monthly-form] Failed to save monthly theme:", err);
      onStatus?.(`Save failed: ${err?.message || err}`, true);
    }
  });
}
