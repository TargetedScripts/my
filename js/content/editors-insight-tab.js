/**
 * Nama Script: js/content/editors-insight-tab.js
 * File Terkoneksi / Dipakai: ../firebase-config.js, ../media-publications-tab.js
 * Tujuan Script: Menampilkan, mengedit, menghapus, dan menyimpan entri The Editor's Insight (editors_insights) secara terstruktur (< 200 baris aktif).
 */

import { db } from "../firebase-config.js";
import { collection, doc, getDocs, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

function esc(v = "") {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function normalizeDoc(id, raw = {}) {
  const paragraphs = Array.isArray(raw.paragraphs)
    ? raw.paragraphs.map(p => String(p || "").trim()).filter(Boolean)
    : String(raw.paragraphs || raw.content || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

  const rawTakeaways = Array.isArray(raw.takeaways) ? raw.takeaways : [];
  const takeaways = rawTakeaways.map(t => {
    if (typeof t === "string") {
      const [title, ...rest] = t.split("|");
      return { title: (title || "").trim(), description: rest.join("|").trim() };
    }
    return { title: String(t?.title || t?.heading || "").trim(), description: String(t?.description || t?.text || t?.body || "").trim() };
  }).filter(t => t.title || t.description);

  return {
    id,
    docId: String(raw.docId || id || "").trim(),
    startDate: String(raw.startDate || raw.start_date || raw.date || "").trim(),
    editionNo: String(raw.editionNo || raw.edition_no || id || "").trim(),
    dateLabel: String(raw.dateLabel || raw.date_label || "").trim(),
    headerDate: String(raw.headerDate || raw.header_date || "").trim(),
    title: String(raw.title || "").trim(),
    scripture: String(raw.scripture || raw.verse || "").trim(),
    stickyHook: String(raw.stickyHook || raw.sticky_hook || raw.hook || "").trim(),
    paragraphs,
    takeaways
  };
}

function buildPanelHtml() {
  return `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-bold text-sm text-slate-900">📋 The Editor's Insight (<span class="font-mono">editors_insights</span>)</h3>
          <p class="text-[11px] text-slate-500">Materi Editor's Insight di Firebase yang digunakan oleh website.</p>
        </div>
        <div class="flex items-center gap-2">
          <span id="ei-count-badge" class="text-xs font-semibold text-slate-500">0 edition(s)</span>
          <button type="button" id="ei-reload-btn" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg text-xs">↻ Reload</button>
        </div>
      </div>
      <input type="search" id="ei-search-input" placeholder="Search edition no, title, scripture, date, hook, content..." class="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white" />
      <div id="ei-list-container" class="space-y-3"></div>
    </div>

    <form id="ei-entry-form" class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 text-xs">
      <div class="flex items-center justify-between gap-2">
        <h3 id="ei-form-title" class="font-bold text-sm text-slate-900">✏️ Add / Edit Editor's Insight</h3>
        <button type="button" id="ei-new-btn" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs">New Entry</button>
      </div>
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

      <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span id="ei-status-msg" class="text-xs font-semibold text-emerald-700"></span>
        <button type="submit" id="ei-save-btn" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg">💾 Save Editor's Insight</button>
      </div>
    </form>
  `;
}

export function initEditorsInsightTab(mount) {
  if (!mount || document.getElementById("archive-subpanel-editors-insight")) return;

  const panel = document.createElement("div");
  panel.id = "archive-subpanel-editors-insight";
  panel.className = "archive-subpanel hidden space-y-4";
  panel.innerHTML = buildPanelHtml();
  mount.appendChild(panel);

  let items = [];
  const listEl = document.getElementById("ei-list-container");
  const countEl = document.getElementById("ei-count-badge");
  const searchEl = document.getElementById("ei-search-input");
  const statusEl = document.getElementById("ei-status-msg");
  const formTitleEl = document.getElementById("ei-form-title");
  const formEl = document.getElementById("ei-entry-form");

  function setField(id, val = "") {
    const el = document.getElementById(id);
    if (el) el.value = val;
  }

  function resetForm() {
    setField("ei-doc-id", "");
    setField("ei-start-date", "");
    setField("ei-edition-no", "");
    setField("ei-date-label", "");
    setField("ei-header-date", "");
    setField("ei-title", "");
    setField("ei-scripture", "");
    setField("ei-sticky-hook", "");
    setField("ei-paragraphs", "");
    setField("ei-takeaways", "");
    if (formTitleEl) formTitleEl.textContent = "✏️ Add / Edit Editor's Insight";
  }

  function fillForm(item) {
    setField("ei-doc-id", item.docId || item.id || "");
    setField("ei-start-date", item.startDate || "");
    setField("ei-edition-no", item.editionNo || "");
    setField("ei-date-label", item.dateLabel || "");
    setField("ei-header-date", item.headerDate || "");
    setField("ei-title", item.title || "");
    setField("ei-scripture", item.scripture || "");
    setField("ei-sticky-hook", item.stickyHook || "");
    setField("ei-paragraphs", (item.paragraphs || []).join("\n\n"));
    setField("ei-takeaways", (item.takeaways || []).map(t => `${t.title} | ${t.description}`).join("\n"));
    if (formTitleEl) formTitleEl.textContent = `✏️ Edit Editor's Insight (${item.editionNo || item.id})`;
    formEl?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderList() {
    const q = String(searchEl?.value || "").trim().toLowerCase();
    const filtered = q
      ? items.filter(it => [it.editionNo, it.title, it.scripture, it.startDate, it.dateLabel, it.headerDate, it.stickyHook, ...(it.paragraphs || []), ...(it.takeaways || []).map(t => `${t.title} ${t.description}`)].join(" ").toLowerCase().includes(q))
      : items;
    if (countEl) countEl.textContent = `${filtered.length} of ${items.length} edition(s)`;
    if (!listEl) return;
    if (!filtered.length) {
      listEl.innerHTML = `<div class="p-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-500">Belum ada data Editor's Insight di database.</div>`;
      return;
    }
    listEl.innerHTML = filtered.map(it => {
      const pPreview = (it.paragraphs || []).slice(0, 2).map(p => `<p class="text-slate-700 leading-relaxed">${esc(p)}</p>`).join("");
      const extraCount = Math.max(0, (it.paragraphs || []).length - 2);
      const tHtml = (it.takeaways || []).map((t, i) => `<div class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px]"><span class="font-bold text-slate-900">${i + 1}. ${esc(t.title)}:</span> <span class="text-slate-700">${esc(t.description)}</span></div>`).join("");
      return `
        <div class="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5" data-ei-id="${esc(it.id)}">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              ${it.editionNo ? `<span class="px-2 py-0.5 rounded bg-slate-900 text-amber-300 font-mono text-[10px] font-bold">${esc(it.editionNo)}</span>` : ""}
              ${it.startDate ? `<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">${esc(it.startDate)}</span>` : ""}
              ${it.dateLabel ? `<span class="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-semibold">${esc(it.dateLabel)}</span>` : ""}
              ${it.headerDate ? `<span class="px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-semibold">${esc(it.headerDate)}</span>` : ""}
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" data-ei-edit="${esc(it.id)}" class="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs">Edit</button>
              <button type="button" data-ei-del="${esc(it.id)}" class="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs">Delete</button>
            </div>
          </div>
          <div class="font-bold text-sm text-slate-900">${esc(it.title)}</div>
          ${it.scripture ? `<div class="text-xs text-slate-600">📖 ${esc(it.scripture)}</div>` : ""}
          ${it.stickyHook ? `<div class="px-3 py-2 rounded-lg bg-amber-50 border-l-4 border-amber-400 italic text-slate-800">"${esc(it.stickyHook)}"</div>` : ""}
          <div class="space-y-2">${pPreview}</div>
          ${extraCount ? `<div class="text-[11px] text-slate-500">+ ${extraCount} more paragraph(s)</div>` : ""}
          ${tHtml ? `<div class="space-y-1.5 pt-1">${tHtml}</div>` : ""}
        </div>
      `;
    }).join("");
  }

  async function loadItems() {
    if (statusEl) statusEl.textContent = "Memuat data editors_insights...";
    try {
      const snap = await getDocs(collection(db, "editors_insights"));
      items = snap.docs.map(d => normalizeDoc(d.id, d.data())).sort((a, b) => String(b.startDate || b.id).localeCompare(String(a.startDate || a.id)));
      renderList();
      if (statusEl) statusEl.textContent = "";
    } catch (err) {
      if (statusEl) statusEl.textContent = `Gagal memuat editors_insights: ${err.message}`;
    }
  }

  document.getElementById("ei-reload-btn")?.addEventListener("click", loadItems);
  document.getElementById("ei-new-btn")?.addEventListener("click", resetForm);
  searchEl?.addEventListener("input", renderList);

  listEl?.addEventListener("click", async e => {
    const editId = e.target.closest("[data-ei-edit]")?.dataset.eiEdit;
    if (editId) {
      const found = items.find(x => x.id === editId);
      if (found) fillForm(found);
      return;
    }
    const delId = e.target.closest("[data-ei-del]")?.dataset.eiDel;
    if (delId) {
      if (!window.confirm(`Hapus entri Editor's Insight "${delId}" dari Firestore?`)) return;
      try {
        await deleteDoc(doc(db, "editors_insights", delId));
        if (statusEl) statusEl.textContent = `Entri ${delId} dihapus.`;
        await loadItems();
      } catch (err) {
        if (statusEl) statusEl.textContent = `Gagal menghapus: ${err.message}`;
      }
    }
  });

  formEl?.addEventListener("submit", async e => {
    e.preventDefault();
    const startDate = String(document.getElementById("ei-start-date")?.value || "").trim();
    const editionNo = String(document.getElementById("ei-edition-no")?.value || "").trim();
    const dateLabel = String(document.getElementById("ei-date-label")?.value || "").trim();
    const headerDate = String(document.getElementById("ei-header-date")?.value || "").trim();
    const title = String(document.getElementById("ei-title")?.value || "").trim();
    const scripture = String(document.getElementById("ei-scripture")?.value || "").trim();
    const stickyHook = String(document.getElementById("ei-sticky-hook")?.value || "").trim();
    const paragraphs = String(document.getElementById("ei-paragraphs")?.value || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    const takeaways = String(document.getElementById("ei-takeaways")?.value || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
      const [t, ...rest] = line.split("|");
      return { title: (t || "").trim(), description: rest.join("|").trim() };
    });

    const existingId = String(document.getElementById("ei-doc-id")?.value || "").trim();
    const docId = existingId || (editionNo ? editionNo.replace(/[^a-zA-Z0-9._-]/g, "_") : "") || startDate || `ei-${Date.now()}`;
    const payload = { docId, startDate, editionNo, dateLabel, headerDate, title, scripture, stickyHook, paragraphs, takeaways, updatedAt: serverTimestamp() };

    try {
      await setDoc(doc(db, "editors_insights", docId), payload, { merge: true });
      setField("ei-doc-id", docId);
      if (statusEl) statusEl.textContent = `Tersimpan ke editors_insights/${docId}.`;
      await loadItems();
    } catch (err) {
      if (statusEl) statusEl.textContent = `Gagal menyimpan: ${err.message}`;
    }
  });

  loadItems();
}
