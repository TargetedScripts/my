/**
 * Nama Script: js/ui/portal-admin-subtabs.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui/portal-member-view.js dan js/ui-portal.js; memakai ../utils/format-helpers.js dan ../db-dj-class.js
 * Tujuan Script: Merender subtab Church Info & Announcements serta mengeksekusi aksi Add/Edit/Delete khusus pengguna berhak dengan format dd/mm/yyyy.
 */

import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";
import { getAucklandTodayISO } from "../db-dj-class.js";

function removeDuplicateSingleProfileBar(container, activeSubtabBarId) {
  const roots = [container?.parentElement, container?.parentElement?.parentElement, document.getElementById("panel-myportal")].filter(Boolean);
  roots.forEach(root => {
    root.querySelectorAll("div, section, nav").forEach(box => {
      if (box.id === activeSubtabBarId || box.contains(document.getElementById(activeSubtabBarId))) return;
      const buttons = Array.from(box.querySelectorAll("button, a"));
      const controls = box.querySelectorAll("button, a, input, select, textarea");
      if (buttons.length === 1 && controls.length === 1) {
        const txt = String(buttons[0].textContent || "").trim().toLowerCase().replace(/\s+/g, " ");
        if (txt === "my profile & duties") {
          box.remove();
        }
      }
    });
  });
}

function buildAnnouncementsHtml(announcements, editingAnn) {
  const edit = editingAnn || {};
  const todayISO = getAucklandTodayISO();
  const listHtml = (announcements || []).length
    ? announcements.map(a => `
        <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              ${a.pinned ? `<span class="px-2 py-0.5 bg-amber-400 text-slate-950 font-extrabold rounded text-[10px]">PINNED</span>` : ""}
              <span class="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-[10px] text-slate-700">${escapeHtml(a.category || "General")}</span>
              <span class="font-mono text-[11px] text-slate-500">${escapeHtml(formatDateAuckland(a.announcement_date || a.created_at_iso, "-"))}</span>
            </div>
            <h4 class="font-bold text-sm text-slate-900">${escapeHtml(a.title || "")}</h4>
            <p class="text-slate-700 whitespace-pre-line">${escapeHtml(a.body || "")}</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-edit-ann="${escapeHtml(a.id)}" class="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-semibold rounded-lg">Edit</button>
            <button type="button" data-del-ann="${escapeHtml(a.id)}" class="px-3 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-semibold rounded-lg">Delete</button>
          </div>
        </div>
      `).join("")
    : `<p class="text-xs text-slate-500">No announcements in Firestore yet.</p>`;

  return `
    <div class="space-y-1">
      <h3 class="font-bold text-sm text-slate-900">Announcement Board Manager</h3>
      <p class="text-xs text-slate-500">Add, edit, or delete announcements shown on the Church Portal.</p>
    </div>
    <form id="form-my-announcement" data-ann-id="${escapeHtml(edit.id || "")}" class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
      <div class="sm:col-span-2"><label class="font-semibold text-slate-700">Title *</label><input type="text" id="my-ann-title" value="${escapeHtml(edit.title || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Category</label><input type="text" id="my-ann-category" value="${escapeHtml(edit.category || "General")}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Date</label><input type="date" id="my-ann-date" value="${escapeHtml((edit.announcement_date || todayISO).slice(0, 10))}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white mt-1" /></div>
      <div class="flex items-end pb-2"><label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer"><input type="checkbox" id="my-ann-pinned" ${edit.pinned ? "checked" : ""} class="rounded border-slate-300" /><span>Pin announcement</span></label></div>
      <div class="sm:col-span-3"><label class="font-semibold text-slate-700">Message Body *</label><textarea id="my-ann-body" rows="3" required class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white mt-1">${escapeHtml(edit.body || "")}</textarea></div>
      <div class="sm:col-span-3 flex flex-wrap items-center gap-2">
        <button type="submit" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl">${edit.id ? "Update Announcement" : "Add Announcement"}</button>
        ${edit.id ? `<button type="button" id="btn-cancel-edit-ann" class="px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold rounded-xl">Cancel Edit</button>` : ""}
        <span id="my-ann-status" class="text-xs text-slate-600"></span>
      </div>
    </form>
    <div class="space-y-2.5">${listHtml}</div>
  `;
}

function buildChurchInfoHtml(cp) {
  return `
    <div class="space-y-1">
      <h3 class="font-bold text-sm text-slate-900">Church Info Settings</h3>
      <p class="text-xs text-slate-500">Update church details shown on the Church Portal header and schedule.</p>
    </div>
    <form id="form-my-church-info" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div><label class="font-semibold text-slate-700">Church Name</label><input type="text" id="my-cp-name" value="${escapeHtml(cp.name || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Service Day</label><input type="text" id="my-cp-day" value="${escapeHtml(cp.service_day || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Service Time</label><input type="text" id="my-cp-time" value="${escapeHtml(cp.service_time || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Website URL</label><input type="url" id="my-cp-website" value="${escapeHtml(cp.website_url || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div class="sm:col-span-2"><label class="font-semibold text-slate-700">Address</label><input type="text" id="my-cp-address" value="${escapeHtml(cp.address || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div class="sm:col-span-2 flex items-center gap-3 pt-1">
        <button type="submit" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl">Save Church Info</button>
        <span id="my-cp-status" class="text-xs text-slate-500"></span>
      </div>
    </form>
  `;
}

export function renderAdminSubtabs({ selfBody, churchProfile, announcements = [], editingAnnouncement = null, canManage = false, activeSubtab = "profile" }) {
  if (!selfBody || !selfBody.parentNode) return;
  const host = selfBody.parentNode;

  let bar = document.getElementById("my-portal-subtabs-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "my-portal-subtabs-bar";
    bar.className = "flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm mb-4";
    host.insertBefore(bar, selfBody);
  }
  removeDuplicateSingleProfileBar(bar, bar.id);

  let churchPanel = document.getElementById("my-subpanel-church-info");
  if (!churchPanel) {
    churchPanel = document.createElement("div");
    churchPanel.id = "my-subpanel-church-info";
    churchPanel.className = "hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4";
    host.insertBefore(churchPanel, selfBody.nextSibling);
  }

  let annPanel = document.getElementById("my-subpanel-announcements");
  if (!annPanel) {
    annPanel = document.createElement("div");
    annPanel.id = "my-subpanel-announcements";
    annPanel.className = "hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4";
    host.insertBefore(annPanel, churchPanel.nextSibling);
  }

  if (!canManage) {
    bar.classList.add("hidden");
    bar.innerHTML = "";
    churchPanel.classList.add("hidden");
    churchPanel.innerHTML = "";
    annPanel.classList.add("hidden");
    annPanel.innerHTML = "";
    selfBody.classList.remove("hidden");
    return;
  }

  bar.classList.remove("hidden");
  const showChurch = activeSubtab === "church-info";
  const showAnn = activeSubtab === "announcements";
  const showProfile = !showChurch && !showAnn;
  const cls = (active) => active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200";

  bar.innerHTML = `
    <button type="button" data-my-subtab="profile" class="px-3.5 py-2 rounded-lg text-xs font-bold transition ${cls(showProfile)}">My Profile &amp; Duties</button>
    <button type="button" data-my-subtab="church-info" class="px-3.5 py-2 rounded-lg text-xs font-bold transition ${cls(showChurch)}">Church Info</button>
    <button type="button" data-my-subtab="announcements" class="px-3.5 py-2 rounded-lg text-xs font-bold transition ${cls(showAnn)}">Announcements</button>
  `;

  selfBody.classList.toggle("hidden", !showProfile);
  churchPanel.classList.toggle("hidden", !showChurch);
  annPanel.classList.toggle("hidden", !showAnn);
  churchPanel.innerHTML = buildChurchInfoHtml(churchProfile || {});
  annPanel.innerHTML = buildAnnouncementsHtml(announcements, editingAnnouncement);
}

export function bindAdminSubtabEvents(hostEl, handlers = {}) {
  if (!hostEl || hostEl.dataset.adminSubtabBound === "1") return;
  hostEl.dataset.adminSubtabBound = "1";

  hostEl.addEventListener("click", async (e) => {
    const tabBtn = e.target.closest("button[data-my-subtab]");
    if (tabBtn && typeof handlers.onSelectSubtab === "function") {
      handlers.onSelectSubtab(tabBtn.dataset.mySubtab);
      return;
    }
    if (e.target.closest("#btn-cancel-edit-ann") && typeof handlers.onEditAnnouncement === "function") {
      handlers.onEditAnnouncement(null);
      return;
    }
    const editBtn = e.target.closest("button[data-edit-ann]");
    if (editBtn && typeof handlers.onEditAnnouncement === "function") {
      handlers.onEditAnnouncement(editBtn.dataset.editAnn);
      return;
    }
    const delBtn = e.target.closest("button[data-del-ann]");
    if (delBtn && typeof handlers.onDeleteAnnouncement === "function") {
      await handlers.onDeleteAnnouncement(delBtn.dataset.delAnn);
    }
  });

  hostEl.addEventListener("submit", async (e) => {
    if (e.target.id === "form-my-church-info" && typeof handlers.onSaveChurchInfo === "function") {
      e.preventDefault();
      await handlers.onSaveChurchInfo({
        name: document.getElementById("my-cp-name")?.value.trim() || "",
        service_day: document.getElementById("my-cp-day")?.value.trim() || "",
        service_time: document.getElementById("my-cp-time")?.value.trim() || "",
        address: document.getElementById("my-cp-address")?.value.trim() || "",
        website_url: document.getElementById("my-cp-website")?.value.trim() || ""
      });
    } else if (e.target.id === "form-my-announcement" && typeof handlers.onSaveAnnouncement === "function") {
      e.preventDefault();
      await handlers.onSaveAnnouncement(e.target.dataset.annId || "", {
        title: document.getElementById("my-ann-title")?.value.trim() || "",
        category: document.getElementById("my-ann-category")?.value.trim() || "General",
        announcement_date: document.getElementById("my-ann-date")?.value || "",
        pinned: Boolean(document.getElementById("my-ann-pinned")?.checked),
        body: document.getElementById("my-ann-body")?.value.trim() || ""
      });
    }
  });
}
