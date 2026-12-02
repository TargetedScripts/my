/*
Nama Script: js/portal/portal-subtab-announcements.js
File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-member-events.js, js/portal/portal-helpers.js, js/firebase-config.js
Tujuan Script: Mengelola tampilan, pembuatan, dan penghapusan pengumuman pada sub-tab Announcement Board secara terpisah.
*/

import { db } from "../firebase-config.js";
import { collection, doc, addDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAucklandTodayISO } from "../db-dj-class.js";
import { esc, formatDisplayDate, canManageAnnouncements, fetchAnnouncements } from "./portal-helpers.js";
import { renderAnnouncementBoard } from "./portal-public-ui.js";

export function getOrCreateAnnouncementsPanel(bodyEl) {
  let el = document.getElementById("myportal-subtab-panel-announcements");
  if (!el) {
    el = document.createElement("div");
    el.id = "myportal-subtab-panel-announcements";
    bodyEl.appendChild(el);
  }
  el.className = "space-y-4";
  return el;
}

export function renderAnnouncementsSubtab(el, state) {
  if (!el) return;
  const list = Array.isArray(state?.announcements) ? state.announcements.filter(a => a?.is_active !== false) : [];
  const canPost = canManageAnnouncements(state?.profile);

  const formHtml = canPost ? `
    <form id="form-my-announcement" class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5 text-xs">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input id="my-ann-title" type="text" placeholder="Announcement title" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" required />
        <input id="my-ann-category" type="text" placeholder="Category (e.g. General, Youth)" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" />
      </div>
      <textarea id="my-ann-body" rows="2" placeholder="Write announcement details..." class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" required></textarea>
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <label class="inline-flex items-center gap-1.5 text-slate-700 font-medium"><input id="my-ann-pinned" type="checkbox" class="rounded border-slate-300 text-slate-900" /> Pin announcement</label>
        <button type="submit" class="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">Post Announcement</button>
      </div>
    </form>
  ` : "";

  const itemsHtml = list.length
    ? list.map(a => `
        <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="font-bold text-xs text-slate-900">${a.pinned ? "📌 " : ""}${esc(a.title || "Announcement")}</span>
            <div class="flex items-center gap-2">
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">${esc(a.category || "General")}</span>
              ${canPost && a.id ? `<button type="button" data-delete-my-ann="${esc(a.id)}" class="text-[10px] font-bold text-red-600 hover:underline">Delete</button>` : ""}
            </div>
          </div>
          <p class="text-xs text-slate-700 whitespace-pre-line">${esc(a.body || "")}</p>
          <p class="text-[10px] text-slate-500">${esc(formatDisplayDate(a.announcement_date || ""))}${a.author_name ? ` • ${esc(a.author_name)}` : ""}</p>
        </div>
      `).join("")
    : `<p class="text-xs text-slate-500">No announcements posted yet.</p>`;

  el.innerHTML = `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div>
        <h3 class="font-bold text-sm text-slate-900">Announcement Board</h3>
        <p class="text-[11px] text-slate-500">Latest church notices and updates</p>
      </div>
      ${formHtml}
      <div id="announcement-board-list" class="space-y-2.5">${itemsHtml}</div>
    </div>
  `.trim();
}

export async function handleAnnouncementSubmit(formEl, portalState, onAfterPost) {
  if (!canManageAnnouncements(portalState.profile)) {
    alert("You do not have Announcement Board posting access.");
    return;
  }
  const isSubtabForm = formEl.id === "form-my-announcement";
  const title = document.getElementById(isSubtabForm ? "my-ann-title" : "ann-title")?.value.trim() || "";
  const body = document.getElementById(isSubtabForm ? "my-ann-body" : "ann-body")?.value.trim() || "";
  if (!title || !body) return;
  const btn = formEl.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await addDoc(collection(db, "announcements"), {
      church_id: portalState.churchProfile?.church_id || "ifgf_palmy",
      title,
      category: document.getElementById(isSubtabForm ? "my-ann-category" : "ann-category")?.value.trim() || "General",
      body,
      pinned: Boolean(document.getElementById(isSubtabForm ? "my-ann-pinned" : "ann-pinned")?.checked),
      announcement_date: getAucklandTodayISO(),
      author_name: portalState.profile?.discipleDoc?.full_name || portalState.profile?.displayName || "Admin",
      is_active: true,
      created_at: serverTimestamp()
    });
    formEl.reset();
    portalState.announcements = await fetchAnnouncements();
    renderAnnouncementBoard({ announcements: portalState.announcements });
    if (typeof onAfterPost === "function") onAfterPost();
  } catch (err) {
    console.error("[portal-subtab-announcements] Failed to post announcement:", err);
    alert("Failed to post announcement: " + (err?.message || err));
  } finally {
    if (btn) btn.disabled = false;
  }
}

export async function handleAnnouncementDelete(annId, delBtn, portalState, onAfterDelete) {
  if (!canManageAnnouncements(portalState.profile) || !annId || !confirm("Delete this announcement?")) return;
  if (delBtn) delBtn.disabled = true;
  try {
    await deleteDoc(doc(db, "announcements", annId));
    portalState.announcements = portalState.announcements.filter(a => a.id !== annId);
    renderAnnouncementBoard({ announcements: portalState.announcements });
    if (typeof onAfterDelete === "function") onAfterDelete();
  } catch (err) {
    console.error("[portal-subtab-announcements] Failed to delete announcement:", err);
    if (delBtn) delBtn.disabled = false;
    alert("Failed to delete announcement: " + (err?.message || err));
  }
}
