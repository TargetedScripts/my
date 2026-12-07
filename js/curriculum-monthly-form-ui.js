/*
Nama Script: js/curriculum-monthly-form-ui.js
File Terkoneksi / Dipakai: js/ui-curriculum.js, js/firebase-config.js
Tujuan Script: Merender dan menangani form data entry Monthly Theme di sub-tab Monthly Themes agar bisa diinput manual.
*/

import { db } from "./firebase-config.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const COL_MONTHLY = "monthly_themes";

export function ensureMonthlyEntryForm(helpers) {
  const listEl = document.getElementById("curr-monthly-list");
  if (!listEl || document.getElementById("curr-monthly-form-card")) return;

  // Sisipkan form tepat di atas daftar Monthly Themes List agar langsung terlihat saat buka sub-tab
  const card = document.createElement("div");
  card.id = "curr-monthly-form-card";
  card.className = "bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 mb-4 text-xs";
  card.innerHTML = `
    <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
      <h4 id="curr-form-title" class="font-bold text-sm text-slate-900">Monthly Theme Entry</h4>
      <div class="flex items-center gap-3">
        <span id="curr-status" class="text-[11px] font-semibold text-emerald-700"></span>
        <button type="button" id="curr-reset-btn" class="text-[11px] font-semibold text-slate-600 hover:underline">Clear Form</button>
      </div>
    </div>
    <form id="form-curr-monthly" class="space-y-2.5">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label class="font-semibold text-slate-600">Month Key (YYYY-MM)</label>
          <input type="text" id="curr-month-key" required placeholder="2027-01" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Month Name</label>
          <input type="text" id="curr-month-name" required placeholder="January" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Phase</label>
          <input type="text" id="curr-phase" placeholder="2027 • EXODUS" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="font-semibold text-slate-600">Title</label>
          <input type="text" id="curr-title" required placeholder="Begin to See" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Subtitle</label>
          <input type="text" id="curr-subtitle" placeholder="Exodus • Align in Purpose" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="font-semibold text-slate-600">Passages</label>
          <input type="text" id="curr-passages" placeholder="Exodus 1-2" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Scripture</label>
          <input type="text" id="curr-scripture" placeholder="Mat 6:22" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div>
        <label class="font-semibold text-slate-600">Synopsis</label>
        <textarea id="curr-synopsis" rows="3" placeholder="Monthly theme synopsis..." class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white"></textarea>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label class="font-semibold text-slate-600">Main Topic</label>
          <input type="text" id="curr-topic" placeholder="Vision" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Keywords</label>
          <input type="text" id="curr-keyword" placeholder="Vision, Purpose" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
        <div>
          <label class="font-semibold text-slate-600">Notable Events (Optional)</label>
          <input type="text" id="curr-events" placeholder="Optional" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" />
        </div>
      </div>
      <div>
        <label class="font-semibold text-slate-600">Preacher Guide (Optional)</label>
        <textarea id="curr-preacher-guide" rows="2" placeholder="Optional preaching notes..." class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white"></textarea>
      </div>
      <div class="flex justify-end">
        <button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-xs">
          Save Monthly Theme
        </button>
      </div>
    </form>
  `;

  listEl.parentElement?.insertBefore(card, listEl);
  bindMonthlyFormEvents(helpers);
}

function bindMonthlyFormEvents(helpers) {
  const { setText, setVal, setStatus } = helpers;
  const form = document.getElementById("form-curr-monthly");
  if (!form || form.dataset.bound) return;
  form.dataset.bound = "true";

  const resetForm = () => {
    setText("curr-form-title", "Monthly Theme Entry");
    [
      "curr-month-key", "curr-month-name", "curr-phase", "curr-title", "curr-subtitle",
      "curr-passages", "curr-scripture", "curr-synopsis", "curr-topic", "curr-keyword",
      "curr-events", "curr-preacher-guide"
    ].forEach(id => setVal(id, ""));
  };

  document.getElementById("curr-reset-btn")?.addEventListener("click", () => {
    resetForm();
    setStatus("curr-status", "");
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const monthKey = document.getElementById("curr-month-key")?.value.trim() || "";
    if (!monthKey) return;
    const is2027 = monthKey.startsWith("2027-");

    try {
      setStatus("curr-status", "Saving...");
      await setDoc(doc(db, COL_MONTHLY, monthKey), {
        month_key: monthKey,
        month_name: document.getElementById("curr-month-name")?.value.trim() || "",
        phase: document.getElementById("curr-phase")?.value.trim() || (is2027 ? "2027 • EXODUS" : "2026 • GENESIS"),
        annual_theme: is2027 ? "Align in Purpose" : "Align in Promise",
        book: is2027 ? "Exodus" : "Genesis",
        title: document.getElementById("curr-title")?.value.trim() || "",
        subtitle: document.getElementById("curr-subtitle")?.value.trim() || "",
        passages: document.getElementById("curr-passages")?.value.trim() || "",
        scripture: document.getElementById("curr-scripture")?.value.trim() || "",
        synopsis: document.getElementById("curr-synopsis")?.value.trim() || "",
        topic: document.getElementById("curr-topic")?.value.trim() || "",
        keyword: document.getElementById("curr-keyword")?.value.trim() || "",
        notable_events: document.getElementById("curr-events")?.value.trim() || "",
        preacher_guide: document.getElementById("curr-preacher-guide")?.value.trim() || "",
        status: "Published",
        updated_at: serverTimestamp()
      }, { merge: true });

      resetForm();
      if (typeof helpers.onSaved === "function") await helpers.onSaved();
      setStatus("curr-status", `Saved ${monthKey}`);
    } catch (err) {
      console.error("[curriculum-monthly-form-ui] Failed to save monthly theme:", err);
      setStatus("curr-status", err?.message || "Save failed", true);
    }
  });
}
