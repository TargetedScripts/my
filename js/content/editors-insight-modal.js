/**
 * Nama Script: js/content/editors-insight-modal.js
 * File Terkoneksi / Dipakai: ./editors-insight-tab.js, ../firebase-config.js
 * Tujuan Script: Popup modal window untuk Add New Entry dan Edit data The Editor's Insight (editors_insights) (< 200 baris aktif).
 */

import { db } from "../firebase-config.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

function setField(id, val = "") {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function getField(id) {
  return String(document.getElementById(id)?.value || "").trim();
}

export function ensureEditorsInsightModal() {
  if (document.getElementById("ei-modal-backdrop")) return;
  const host = document.getElementById("modals-mount") || document.body;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div id="ei-modal-backdrop" class="hidden fixed inset-0 bg-slate-900/70 flex items-center justify-center p-3 sm:p-6 z-50 overflow-y-auto">
      <div class="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-3 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <h3 id="ei-modal-title" class="font-bold text-sm sm:text-base text-slate-900">✏️ Add / Edit Editor's Insight</h3>
          <button type="button" id="ei-modal-close" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">✕ Close</button>
        </div>

        <form id="ei-modal-form" class="space-y-3">
          <input type="hidden" id="ei-doc-id" value="" />
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div><label class="font-semibold text-slate-700">Start Date *</label><input type="date" id="ei-start-date" required class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
            <div><label class="font-semibold text-slate-700">Edition No</label><input type="text" id="ei-edition-no" placeholder="NO.II.48" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-semibold" /></div>
            <div><label class="font-semibold text-slate-700">Date Label</label><input type="text" id="ei-date-label" placeholder="14 - 20 Dec 2026" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
            <div><label class="font-semibold text-slate-700">Header Date</label><input type="text" id="ei-header-date" placeholder="14 Dec 2026" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label class="font-semibold text-slate-700">Title *</label><input type="text" id="ei-title" required class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-semibold" /></div>
            <div><label class="font-semibold text-slate-700">Scripture</label><input type="text" id="ei-scripture" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>
          </div>

          <div><label class="font-semibold text-slate-700">Sticky Hook</label><input type="text" id="ei-sticky-hook" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1" /></div>

          <div>
            <label class="font-semibold text-slate-700">Paragraphs (pisahkan tiap paragraf dengan baris kosong)</label>
            <textarea id="ei-paragraphs" rows="7" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-mono text-xs leading-relaxed"></textarea>
          </div>

          <div>
            <label class="font-semibold text-slate-700">Takeaways (1 baris = 1 poin, format: Judul | Deskripsi)</label>
            <textarea id="ei-takeaways" rows="4" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 font-mono text-xs leading-relaxed"></textarea>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <span id="ei-modal-status" class="text-xs font-semibold text-emerald-700"></span>
            <div class="flex items-center gap-2">
              <button type="button" id="ei-modal-cancel" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg">Cancel</button>
              <button type="submit" id="ei-save-btn" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Editor's Insight</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `;
  while (wrap.firstElementChild) host.appendChild(wrap.firstElementChild);
}

export function openEditorsInsightModal(item = null, onSaved = null) {
  ensureEditorsInsightModal();
  const backdrop = document.getElementById("ei-modal-backdrop");
  const titleEl = document.getElementById("ei-modal-title");
  const statusEl = document.getElementById("ei-modal-status");
  const formEl = document.getElementById("ei-modal-form");

  setField("ei-doc-id", item?.docId || item?.id || "");
  setField("ei-start-date", item?.startDate || "");
  setField("ei-edition-no", item?.editionNo || "");
  setField("ei-date-label", item?.dateLabel || "");
  setField("ei-header-date", item?.headerDate || "");
  setField("ei-title", item?.title || "");
  setField("ei-scripture", item?.scripture || "");
  setField("ei-sticky-hook", item?.stickyHook || "");
  setField("ei-paragraphs", Array.isArray(item?.paragraphs) ? item.paragraphs.join("\n\n") : "");
  setField("ei-takeaways", Array.isArray(item?.takeaways) ? item.takeaways.map(t => `${t.title} | ${t.description}`).join("\n") : "");
  if (statusEl) statusEl.textContent = "";
  if (titleEl) titleEl.textContent = item ? `✏️ Edit Editor's Insight (${item.editionNo || item.id})` : "➕ New Editor's Insight Entry";

  const closeModal = () => backdrop?.classList.add("hidden");
  document.getElementById("ei-modal-close")?.addEventListener("click", closeModal, { once: true });
  document.getElementById("ei-modal-cancel")?.addEventListener("click", closeModal, { once: true });

  if (formEl) {
    formEl.onsubmit = async e => {
      e.preventDefault();
      const startDate = getField("ei-start-date");
      const editionNo = getField("ei-edition-no");
      const dateLabel = getField("ei-date-label");
      const headerDate = getField("ei-header-date");
      const title = getField("ei-title");
      const scripture = getField("ei-scripture");
      const stickyHook = getField("ei-sticky-hook");
      const paragraphs = getField("ei-paragraphs").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
      const takeaways = getField("ei-takeaways").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
        const [t, ...rest] = line.split("|");
        return { title: (t || "").trim(), description: rest.join("|").trim() };
      });
      const existingId = getField("ei-doc-id");
      const docId = existingId || (editionNo ? editionNo.replace(/[^a-zA-Z0-9._-]/g, "_") : "") || startDate || `ei-${Date.now()}`;
      const payload = { docId, startDate, editionNo, dateLabel, headerDate, title, scripture, stickyHook, paragraphs, takeaways, updatedAt: serverTimestamp() };

      try {
        await setDoc(doc(db, "editors_insights", docId), payload, { merge: true });
        setField("ei-doc-id", docId);
        if (statusEl) statusEl.textContent = `Tersimpan ke editors_insights/${docId}.`;
        if (typeof onSaved === "function") await onSaved();
        window.setTimeout(closeModal, 350);
      } catch (err) {
        if (statusEl) statusEl.textContent = `Gagal menyimpan: ${err.message}`;
      }
    };
  }

  backdrop?.classList.remove("hidden");
}
