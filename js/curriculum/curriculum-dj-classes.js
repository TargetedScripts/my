/*
Nama Script: js/curriculum/curriculum-dj-classes.js
File Terkoneksi / Dipakai: ./curriculum-data.js, ../firebase-config.js, ../portal/portal-my-curriculum.js
Tujuan Script: Merender dan mengelola kelas serta bab Discipleship Journey (Come, Grow, Serve, Lead) di Firestore.
*/

import { db } from "../firebase-config.js";
import { doc, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { COLLECTION_DJ_CLASSES, DJ_CLASSES_DEFAULT, seedDefaultDJClasses } from "./curriculum-data.js";

export { seedDefaultDJClasses };

const esc = (s = "") => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };

export function setDjClassStatus(msg, isError = false) {
  const el = document.getElementById("curr-dj-status");
  if (!el) return;
  el.textContent = msg;
  el.className = isError ? "text-[11px] font-semibold text-red-600" : "text-[11px] font-semibold text-emerald-700";
}

export function getCombinedDJClassesPool(currState) {
  const map = new Map();
  DJ_CLASSES_DEFAULT.forEach(cls => map.set(cls.class_key, {
    ...cls,
    chapters: cls.chapters.map((ch, idx) => ({ ...ch, chapter_no: ch.chapter_no || idx + 1, page: ch.page || "" }))
  }));
  (currState.djClasses || []).forEach(cls => {
    const key = String(cls.class_key || cls.id || "").toLowerCase();
    if (!key) return;
    const base = map.get(key) || { class_key: key, class_name: cls.class_name || key.toUpperCase(), order: cls.order || 99, tagline: "", description: "", chapters: [] };
    const merged = Array.isArray(cls.chapters) ? cls.chapters : base.chapters;
    map.set(key, {
      ...base, ...cls, class_key: key,
      chapters: merged.map((ch, idx) => ({
        chapter_no: Number(ch.chapter_no) || idx + 1,
        title: String(ch.title || "").trim(),
        page: String(ch.page || "").trim(),
        summary: String(ch.summary || "").trim(),
        notes: String(ch.notes || "").trim()
      })).filter(ch => ch.title).sort((a, b) => a.chapter_no - b.chapter_no)
    });
  });
  return Array.from(map.values()).sort((a, b) => (a.order || 99) - (b.order || 99));
}

export function resetDjChapterForm(currState) {
  currState.editingChapterIdx = null;
  setText("curr-dj-form-title", "➕ Add / Edit Chapter");
  const activeCls = getCombinedDJClassesPool(currState).find(c => c.class_key === currState.activeDjClass);
  setVal("curr-dj-chap-no", String((activeCls?.chapters?.length || 0) + 1));
  ["curr-dj-chap-page", "curr-dj-chap-title", "curr-dj-chap-summary", "curr-dj-chap-notes"].forEach(id => setVal(id, ""));
}

export function renderDJClasses(currState) {
  const tabsEl = document.getElementById("curr-dj-class-tabs");
  const listEl = document.getElementById("curr-dj-chapters-list");
  if (!tabsEl || !listEl) return;
  const classes = getCombinedDJClassesPool(currState);
  if (!classes.some(c => c.class_key === currState.activeDjClass)) currState.activeDjClass = classes[0]?.class_key || "come";

  tabsEl.innerHTML = classes.map(cls => {
    const sel = cls.class_key === currState.activeDjClass;
    return `<button type="button" data-dj-select="${esc(cls.class_key)}" class="text-left p-3 rounded-xl border transition ${sel ? "bg-slate-900 text-white border-slate-900 shadow-sm" : "bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200"}"><div class="flex items-center justify-between gap-1"><span class="font-bold text-sm">${esc(cls.class_name)}</span><span class="font-mono text-[10px] px-1.5 py-0.5 rounded ${sel ? "bg-amber-400 text-slate-950 font-bold" : "bg-white text-slate-700 border border-slate-200"}">${(cls.chapters || []).length} Ch</span></div><p class="text-[11px] mt-1 line-clamp-2 ${sel ? "text-slate-300" : "text-slate-500"}">${esc(cls.tagline || "")}</p></button>`;
  }).join("");

  const activeCls = classes.find(c => c.class_key === currState.activeDjClass) || classes[0];
  if (!activeCls) return;
  setText("curr-dj-active-badge", `CLASS • ${String(activeCls.class_name || "").toUpperCase()}`);
  setText("curr-dj-chapter-count", `${(activeCls.chapters || []).length} Chapters`);
  setText("curr-dj-active-title", activeCls.class_name);
  setText("curr-dj-active-tagline", activeCls.tagline || "");
  setText("curr-dj-active-desc", activeCls.description || "");

  const noEl = document.getElementById("curr-dj-chap-no");
  if (currState.editingChapterIdx === null && noEl && !noEl.dataset.userEdited) noEl.value = String((activeCls.chapters || []).length + 1);

  const chapters = activeCls.chapters || [];
  listEl.innerHTML = chapters.length
    ? chapters.map((ch, idx) => `<div class="p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 flex items-start justify-between gap-3 text-xs"><div class="space-y-0.5"><div class="flex items-center gap-2 flex-wrap"><span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">CH ${esc(ch.chapter_no || idx + 1)}</span><h5 class="font-bold text-sm text-slate-900">${esc(ch.title)}</h5>${ch.page ? `<span class="px-1.5 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded text-[10px] font-semibold">Page ${esc(ch.page)}</span>` : ""}</div>${ch.summary ? `<p class="text-slate-600 leading-relaxed pt-0.5">${esc(ch.summary)}</p>` : ""}${ch.notes ? `<p class="text-[11px] text-amber-800 font-medium">📌 ${esc(ch.notes)}</p>` : ""}</div><div class="flex items-center gap-2 shrink-0"><button type="button" data-dj-chap-action="edit" data-chap-idx="${idx}" class="text-blue-600 hover:underline font-semibold">Edit</button><button type="button" data-dj-chap-action="delete" data-chap-idx="${idx}" class="text-red-600 hover:underline font-semibold">Delete</button></div></div>`).join("")
    : `<div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">No chapters in <strong>${esc(activeCls.class_name)}</strong> yet.</div>`;
}

export function bindDjClassEvents(currState, refreshFn) {
  document.getElementById("curr-dj-class-tabs")?.addEventListener("click", e => {
    const btn = e.target.closest("button[data-dj-select]");
    if (!btn) return;
    currState.activeDjClass = btn.dataset.djSelect;
    const noEl = document.getElementById("curr-dj-chap-no");
    if (noEl) delete noEl.dataset.userEdited;
    resetDjChapterForm(currState);
    renderDJClasses(currState);
  });

  document.getElementById("curr-dj-seed-btn")?.addEventListener("click", async () => {
    try {
      setDjClassStatus("Seeding 4 DJ Classes...");
      const count = await seedDefaultDJClasses();
      await refreshFn();
      setDjClassStatus(`${count} DJ classes saved!`);
    } catch (err) {
      setDjClassStatus("Failed to seed DJ Class: " + (err?.message || err), true);
    }
  });

  document.getElementById("curr-dj-chap-no")?.addEventListener("input", e => { e.currentTarget.dataset.userEdited = "1"; });
  document.getElementById("curr-dj-chapter-reset-btn")?.addEventListener("click", () => {
    const noEl = document.getElementById("curr-dj-chap-no");
    if (noEl) delete noEl.dataset.userEdited;
    resetDjChapterForm(currState);
    setDjClassStatus("");
  });

  document.getElementById("curr-dj-chapters-list")?.addEventListener("click", async e => {
    const btn = e.target.closest("button[data-dj-chap-action]");
    if (!btn) return;
    const idx = Number(btn.dataset.chapIdx);
    const activeCls = getCombinedDJClassesPool(currState).find(c => c.class_key === currState.activeDjClass);
    const chapters = [...(activeCls?.chapters || [])];
    const targetChap = chapters[idx];
    if (!activeCls || !targetChap) return;

    if (btn.dataset.djChapAction === "edit") {
      currState.editingChapterIdx = idx;
      setText("curr-dj-form-title", `✏️ Edit Chapter (${activeCls.class_name})`);
      setVal("curr-dj-chap-no", String(targetChap.chapter_no || idx + 1));
      setVal("curr-dj-chap-page", targetChap.page || "");
      setVal("curr-dj-chap-title", targetChap.title || "");
      setVal("curr-dj-chap-summary", targetChap.summary || "");
      setVal("curr-dj-chap-notes", targetChap.notes || "");
    } else if (btn.dataset.djChapAction === "delete" && confirm(`Delete chapter "${targetChap.title}"?`)) {
      chapters.splice(idx, 1);
      try {
        await setDoc(doc(db, COLLECTION_DJ_CLASSES, activeCls.class_key), {
          class_key: activeCls.class_key, class_name: activeCls.class_name, order: activeCls.order || 99,
          tagline: activeCls.tagline || "", description: activeCls.description || "", chapters, updated_at: serverTimestamp()
        }, { merge: true });
        resetDjChapterForm(currState);
        await refreshFn();
        setDjClassStatus(`Deleted "${targetChap.title}"`);
      } catch (err) {
        setDjClassStatus("Failed to delete chapter: " + (err?.message || err), true);
      }
    }
  });

  document.getElementById("form-curr-dj-chapter")?.addEventListener("submit", async e => {
    e.preventDefault();
    const activeCls = getCombinedDJClassesPool(currState).find(c => c.class_key === currState.activeDjClass);
    if (!activeCls) return;
    const chapters = [...(activeCls.chapters || [])];
    const chapData = {
      chapter_no: Number(document.getElementById("curr-dj-chap-no").value) || chapters.length + 1,
      page: document.getElementById("curr-dj-chap-page").value.trim(),
      title: document.getElementById("curr-dj-chap-title").value.trim(),
      summary: document.getElementById("curr-dj-chap-summary").value.trim(),
      notes: document.getElementById("curr-dj-chap-notes").value.trim()
    };
    if (!chapData.title) return;
    if (currState.editingChapterIdx !== null && chapters[currState.editingChapterIdx]) chapters[currState.editingChapterIdx] = chapData;
    else chapters.push(chapData);
    chapters.sort((a, b) => a.chapter_no - b.chapter_no);

    try {
      await setDoc(doc(db, COLLECTION_DJ_CLASSES, activeCls.class_key), {
        class_key: activeCls.class_key, class_name: activeCls.class_name, order: activeCls.order || 99,
        tagline: activeCls.tagline || "", description: activeCls.description || "", chapters, updated_at: serverTimestamp()
      }, { merge: true });
      const noEl = document.getElementById("curr-dj-chap-no");
      if (noEl) delete noEl.dataset.userEdited;
      resetDjChapterForm(currState);
      await refreshFn();
      setDjClassStatus(`Saved "${chapData.title}" in ${activeCls.class_name}!`);
    } catch (err) {
      setDjClassStatus("Failed to save chapter: " + (err?.message || err), true);
    }
  });
}
