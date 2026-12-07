/*
Nama Script: js/ui/curriculum-monthly-form.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-tab.js; memakai ../services/curriculum-service.js
Tujuan Script: Menyediakan form UI Monthly Themes (termasuk Year/Month picker, Synopsis, dan Preacher Guideline) untuk pembaruan lintas tahun hingga 2050 tanpa edit kode.
*/

import { saveMonthlyThemeDoc } from "../services/curriculum-service.js";

function setFormVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val ?? "";
}

function setFormText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function resolveFormMountTarget() {
  // Prioritize #curr-monthly-list parent, with fallbacks to subpanel/tab container if list is not mounted yet.
  const listEl = document.getElementById("curr-monthly-list");
  if (listEl && listEl.parentElement) {
    return { parent: listEl.parentElement, beforeEl: listEl };
  }
  const subpanel =
    document.getElementById("curr-subpanel-monthly") ||
    document.querySelector('[data-curr-subpanel="monthly"]') ||
    document.getElementById("panel-curriculum");
  return subpanel ? { parent: subpanel, beforeEl: subpanel.firstChild } : null;
}

export function ensureMonthlyFormUI() {
  if (document.getElementById("form-curr-monthly")) return;
  const target = resolveFormMountTarget();
  if (!target?.parent) return;

  const wrapper = document.createElement("div");
  wrapper.id = "curr-monthly-form-wrapper";
  wrapper.className = "bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 mb-4 text-xs";
  wrapper.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <h4 id="curr-form-title" class="font-bold text-sm text-slate-900">Add / Edit Monthly Theme (Any Year up to 2050)</h4>
      <button type="button" id="curr-reset-btn" class="text-[11px] font-semibold text-slate-600 hover:underline">Reset Form</button>
    </div>
    <form id="form-curr-monthly" class="space-y-2.5">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Month Key (YYYY-MM)</label>
          <input type="text" id="curr-month-key" required placeholder="2027-01" pattern="\\d{4}-\\d{2}" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white font-mono" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Month Name</label>
          <input type="text" id="curr-month-name" placeholder="January" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Phase / Series</label>
          <input type="text" id="curr-phase" placeholder="2027 • EXODUS" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Monthly Theme Title</label>
          <input type="text" id="curr-title" required placeholder="Theme title" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Subtitle</label>
          <input type="text" id="curr-subtitle" placeholder="Exodus • Align in Purpose" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Passages</label>
          <input type="text" id="curr-passages" placeholder="e.g., Exodus 1-2" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Key Scripture</label>
          <input type="text" id="curr-scripture" placeholder="e.g., Mat 6:22" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div>
        <label class="font-semibold text-slate-600">Synopsis</label>
        <textarea id="curr-synopsis" rows="3" placeholder="Full monthly theme description..." class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white"></textarea>
      </div>
      <div>
        <label class="font-semibold text-slate-600">Preacher Guideline</label>
        <textarea id="curr-preacher-guide" rows="2" placeholder="Sermon direction and speaker guidance..." class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white"></textarea>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label class="font-semibold text-slate-600">Topic / Pillar</label>
          <input type="text" id="curr-topic" placeholder="Topic or pillar" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Keyword</label>
          <input type="text" id="curr-keyword" placeholder="Keywords" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Notable Events</label>
          <input type="text" id="curr-events" placeholder="Special church/calendar events" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <button type="submit" class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">
        Save Monthly Theme
      </button>
    </form>
  `;
  target.parent.insertBefore(wrapper, target.beforeEl || null);
}

export function populateYearFilterUpTo2050(selectEl, currentValue = "ALL") {
  if (!selectEl) return;
  const years = ["ALL"];
  for (let y = 2026; y <= 2050; y += 1) years.push(String(y));
  selectEl.innerHTML = years
    .map((y) => `<option value="${y}">${y === "ALL" ? "All Years" : y}</option>`)
    .join("");
  selectEl.value = years.includes(String(currentValue)) ? String(currentValue) : "ALL";
}

export function resetMonthlyThemeForm() {
  setFormText("curr-form-title", "Add / Edit Monthly Theme (Any Year up to 2050)");
  [
    "curr-month-key", "curr-month-name", "curr-phase", "curr-title", "curr-subtitle",
    "curr-passages", "curr-scripture", "curr-synopsis", "curr-preacher-guide",
    "curr-topic", "curr-keyword", "curr-events"
  ].forEach((id) => setFormVal(id, ""));
}

export function fillMonthlyThemeForm(item, key) {
  ensureMonthlyFormUI();
  setFormText("curr-form-title", `Edit Monthly Theme (${key})`);
  setFormVal("curr-month-key", item.month_key || key);
  setFormVal("curr-month-name", item.month_name || "");
  setFormVal("curr-phase", item.phase || "");
  setFormVal("curr-title", item.title || "");
  setFormVal("curr-subtitle", item.subtitle || "");
  setFormVal("curr-passages", item.passages || "");
  setFormVal("curr-scripture", item.scripture || "");
  setFormVal("curr-synopsis", item.synopsis || "");
  setFormVal("curr-preacher-guide", item.preacher_guide || item.speaker_guideline || "");
  setFormVal("curr-topic", item.topic || item.pillar || "");
  setFormVal("curr-keyword", item.keyword || "");
  setFormVal("curr-events", item.notable_events || "");
  document.getElementById("form-curr-monthly")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

export function bindMonthlyThemeForm(onSaved, onStatus) {
  ensureMonthlyFormUI();
  const form = document.getElementById("form-curr-monthly");
  if (!form || form.dataset.bound === "1") return;
  form.dataset.bound = "1";

  document.getElementById("curr-reset-btn")?.addEventListener("click", () => {
    resetMonthlyThemeForm();
    onStatus?.("");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const monthKey = document.getElementById("curr-month-key")?.value.trim() || "";
    if (!/^\d{4}-\d{2}$/.test(monthKey)) {
      onStatus?.("Month Key must use YYYY-MM format (e.g., 2027-01).", true);
      return;
    }
    const payload = {
      month_key: monthKey,
      month_name: document.getElementById("curr-month-name")?.value.trim() || "",
      phase: document.getElementById("curr-phase")?.value.trim() || "",
      title: document.getElementById("curr-title")?.value.trim() || "",
      subtitle: document.getElementById("curr-subtitle")?.value.trim() || "",
      passages: document.getElementById("curr-passages")?.value.trim() || "",
      scripture: document.getElementById("curr-scripture")?.value.trim() || "",
      synopsis: document.getElementById("curr-synopsis")?.value.trim() || "",
      preacher_guide: document.getElementById("curr-preacher-guide")?.value.trim() || "",
      topic: document.getElementById("curr-topic")?.value.trim() || "",
      keyword: document.getElementById("curr-keyword")?.value.trim() || "",
      notable_events: document.getElementById("curr-events")?.value.trim() || "",
      status: "Published"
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
