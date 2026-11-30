/**
 * Nama Script: js/ui/curriculum-dj-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui/curriculum-tab.js; memakai ../data/curriculum-defaults.js, ../services/curriculum-service.js, dan ../utils/format-helpers.js
 * Tujuan Script: Merender dan mengelola bab/chapter kelas Discipleship Journey (Come, Grow, Serve, Lead).
 */

import { DJ_CLASSES_DEFAULT } from "../data/curriculum-defaults.js";
import { saveDjClassChapters } from "../services/curriculum-service.js";
import { escapeHtml } from "../utils/format-helpers.js";

function setDjStatus(msg, isError = false) {
  const el = document.getElementById("curr-dj-status");
  if (!el) return;
  el.textContent = msg;
  el.className = isError
    ? "text-[11px] font-semibold text-red-600"
    : "text-[11px] font-semibold text-emerald-700";
}

function setElText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function setElValue(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val ?? "";
}

export function getCombinedDJClassesPool(storedClasses = []) {
  const map = new Map();
  DJ_CLASSES_DEFAULT.forEach((cls) => {
    map.set(cls.class_key, {
      ...cls,
      chapters: cls.chapters.map((ch, idx) => ({
        ...ch,
        chapter_no: ch.chapter_no || idx + 1,
        page: ch.page || ""
      }))
    });
  });

  (Array.isArray(storedClasses) ? storedClasses : []).forEach((cls) => {
    const key = String(cls.class_key || cls.id || "").toLowerCase();
    if (!key) return;
    const base = map.get(key) || {
      class_key: key,
      class_name: cls.class_name || key.toUpperCase(),
      order: cls.order || 99,
      tagline: "",
      description: "",
      chapters: []
    };
    const merged = Array.isArray(cls.chapters) ? cls.chapters : base.chapters;
    map.set(key, {
      ...base,
      ...cls,
      class_key: key,
      chapters: merged
        .map((ch, idx) => ({
          chapter_no: Number(ch.chapter_no) || idx + 1,
          title: String(ch.title || "").trim(),
          page: String(ch.page || "").trim(),
          summary: String(ch.summary || "").trim(),
          notes: String(ch.notes || "").trim()
        }))
        .filter((ch) => ch.title)
        .sort((a, b) => a.chapter_no - b.chapter_no)
    });
  });

  return Array.from(map.values()).sort((a, b) => (a.order || 99) - (b.order || 99));
}

export function resetDjChapterForm(state) {
  state.editingChapterIdx = null;
  setElText("curr-dj-form-title", "Add / Edit Chapter");
  const activeCls = getCombinedDJClassesPool(state.djClasses).find((c) => c.class_key === state.activeDjClass);
  const nextNo = (activeCls?.chapters?.length || 0) + 1;
  setElValue("curr-dj-chap-no", String(nextNo));
  ["curr-dj-chap-page", "curr-dj-chap-title", "curr-dj-chap-summary", "curr-dj-chap-notes"].forEach((id) => {
    setElValue(id, "");
  });
}

export function renderDJClasses(state) {
  const tabsEl = document.getElementById("curr-dj-class-tabs");
  const listEl = document.getElementById("curr-dj-chapters-list");
  if (!tabsEl || !listEl) return;

  try {
    const classes = getCombinedDJClassesPool(state.djClasses);
    if (!classes.some((c) => c.class_key === state.activeDjClass)) {
      state.activeDjClass = classes[0]?.class_key || "come";
    }

    tabsEl.innerHTML = classes.map((cls) => {
      const isSelected = cls.class_key === state.activeDjClass;
      const chapCount = (cls.chapters || []).length;
      return `
        <button type="button" data-dj-select="${escapeHtml(cls.class_key)}" class="text-left p-3 rounded-xl border transition ${
          isSelected
            ? "bg-slate-900 text-white border-slate-900 shadow-sm"
            : "bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200"
        }">
          <div class="flex items-center justify-between gap-1">
            <span class="font-bold text-sm">${escapeHtml(cls.class_name)}</span>
            <span class="font-mono text-[10px] px-1.5 py-0.5 rounded ${
              isSelected ? "bg-amber-400 text-slate-950 font-bold" : "bg-white text-slate-700 border border-slate-200"
            }">${chapCount} Chapters</span>
          </div>
          <p class="text-[11px] mt-1 line-clamp-2 ${isSelected ? "text-slate-300" : "text-slate-500"}">${escapeHtml(cls.tagline || "")}</p>
        </button>
      `;
    }).join("");

    const activeCls = classes.find((c) => c.class_key === state.activeDjClass) || classes[0];
    if (!activeCls) return;

    setElText("curr-dj-active-badge", `CLASS • ${String(activeCls.class_name || "").toUpperCase()}`);
    setElText("curr-dj-chapter-count", `${(activeCls.chapters || []).length} Chapters`);
    setElText("curr-dj-active-title", activeCls.class_name);
    setElText("curr-dj-active-tagline", activeCls.tagline || "");
    setElText("curr-dj-active-desc", activeCls.description || "");

    const chapters = activeCls.chapters || [];
    if (chapters.length === 0) {
      listEl.innerHTML = `
        <div class="p-5 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
          No chapters in <strong>${escapeHtml(activeCls.class_name)}</strong> yet. Add one using the form.
        </div>
      `;
      return;
    }

    listEl.innerHTML = chapters.map((ch, idx) => `
      <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 flex items-start justify-between gap-3 text-xs">
        <div class="space-y-0.5">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">CHAPTER ${escapeHtml(ch.chapter_no || idx + 1)}</span>
            <h5 class="font-bold text-sm text-slate-900">${escapeHtml(ch.title)}</h5>
            ${ch.page ? `<span class="px-1.5 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded text-[10px] font-semibold">Page ${escapeHtml(ch.page)}</span>` : ""}
          </div>
          ${ch.summary ? `<p class="text-slate-600 leading-relaxed pt-0.5">${escapeHtml(ch.summary)}</p>` : ""}
          ${ch.notes ? `<p class="text-[11px] text-amber-800 font-medium">${escapeHtml(ch.notes)}</p>` : ""}
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" data-dj-chap-action="edit" data-chap-idx="${idx}" class="text-blue-600 hover:underline font-semibold">Edit</button>
          <button type="button" data-dj-chap-action="delete" data-chap-idx="${idx}" class="text-red-600 hover:underline font-semibold">Delete</button>
        </div>
      </div>
    `).join("");
  } catch (err) {
    console.error("[curriculum-dj-view] Failed to render DJ classes:", err);
  }
}

export function bindDjClassEvents(state, onRefresh) {
  document.getElementById("curr-dj-class-tabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-dj-select]");
    if (!btn) return;
    state.activeDjClass = btn.dataset.djSelect;
    const noEl = document.getElementById("curr-dj-chap-no");
    if (noEl) delete noEl.dataset.userEdited;
    resetDjChapterForm(state);
    renderDJClasses(state);
  });

  document.getElementById("curr-dj-chap-no")?.addEventListener("input", (e) => {
    e.currentTarget.dataset.userEdited = "1";
  });

  document.getElementById("curr-dj-chapter-reset-btn")?.addEventListener("click", () => {
    const noEl = document.getElementById("curr-dj-chap-no");
    if (noEl) delete noEl.dataset.userEdited;
    resetDjChapterForm(state);
    setDjStatus("");
  });

  document.getElementById("curr-dj-chapters-list")?.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-dj-chap-action]");
    if (!btn) return;
    const idx = Number(btn.dataset.chapIdx);
    const activeCls = getCombinedDJClassesPool(state.djClasses).find((c) => c.class_key === state.activeDjClass);
    if (!activeCls || Number.isNaN(idx)) return;
    const chapters = [...(activeCls.chapters || [])];
    const target = chapters[idx];
    if (!target) return;

    if (btn.dataset.djChapAction === "edit") {
      state.editingChapterIdx = idx;
      setElText("curr-dj-form-title", `Edit Chapter (${activeCls.class_name})`);
      setElValue("curr-dj-chap-no", String(target.chapter_no || idx + 1));
      setElValue("curr-dj-chap-page", target.page || "");
      setElValue("curr-dj-chap-title", target.title || "");
      setElValue("curr-dj-chap-summary", target.summary || "");
      setElValue("curr-dj-chap-notes", target.notes || "");
      setDjStatus(`Editing Chapter ${target.chapter_no || idx + 1}`);
      return;
    }

    if (btn.dataset.djChapAction === "delete") {
      if (!window.confirm(`Delete chapter "${target.title}" from ${activeCls.class_name}?`)) return;
      chapters.splice(idx, 1);
      try {
        setDjStatus("Deleting chapter...");
        await saveDjClassChapters({
          class_key: activeCls.class_key,
          class_name: activeCls.class_name,
          order: activeCls.order || 99,
          tagline: activeCls.tagline || "",
          description: activeCls.description || "",
          chapters
        });
        resetDjChapterForm(state);
        await onRefresh?.();
        setDjStatus(`Deleted "${target.title}".`);
      } catch (err) {
        setDjStatus(`Failed to delete chapter: ${err?.message || err}`, true);
      }
    }
  });

  document.getElementById("form-curr-dj-chapter")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const activeCls = getCombinedDJClassesPool(state.djClasses).find((c) => c.class_key === state.activeDjClass);
    if (!activeCls) return;

    const chapters = [...(activeCls.chapters || [])];
    const chapData = {
      chapter_no: Number(document.getElementById("curr-dj-chap-no")?.value) || chapters.length + 1,
      page: document.getElementById("curr-dj-chap-page")?.value.trim() || "",
      title: document.getElementById("curr-dj-chap-title")?.value.trim() || "",
      summary: document.getElementById("curr-dj-chap-summary")?.value.trim() || "",
      notes: document.getElementById("curr-dj-chap-notes")?.value.trim() || ""
    };
    if (!chapData.title) return;

    if (state.editingChapterIdx !== null && chapters[state.editingChapterIdx]) {
      chapters[state.editingChapterIdx] = chapData;
    } else {
      chapters.push(chapData);
    }
    chapters.sort((a, b) => a.chapter_no - b.chapter_no);

    try {
      setDjStatus(`Saving to ${activeCls.class_name}...`);
      await saveDjClassChapters({
        class_key: activeCls.class_key,
        class_name: activeCls.class_name,
        order: activeCls.order || 99,
        tagline: activeCls.tagline || "",
        description: activeCls.description || "",
        chapters
      });
      const noEl = document.getElementById("curr-dj-chap-no");
      if (noEl) delete noEl.dataset.userEdited;
      resetDjChapterForm(state);
      await onRefresh?.();
      setDjStatus(`Saved "${chapData.title}" in ${activeCls.class_name}.`);
    } catch (err) {
      setDjStatus(`Failed to save chapter: ${err?.message || err}`, true);
    }
  });
}
