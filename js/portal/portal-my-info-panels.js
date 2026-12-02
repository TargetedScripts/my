/*
Nama Script: js/portal/portal-my-info-panels.js
File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js
Tujuan Script: Merender panel Church Info dan Announcement Board di My Portal dengan daftar pengumuman aktif dan kontrol kelola sesuai peran.
*/

import { esc, formatDisplayDate, canManageChurchPortal, canManageAnnouncements } from "./portal-helpers.js";

export function getOrCreateInfoPanel(bodyEl, id) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    bodyEl.appendChild(el);
  }
  el.className = "space-y-4";
  return el;
}

function formatServiceSchedule(day, time, timezone) {
  const cleanDay = String(day || "Sunday").trim();
  const cleanTime = String(time || "4:30 PM").trim();
  const cleanTz = String(timezone || "Pacific/Auckland").trim();
  // Hindari penulisan "Service Service" jika pengguna sudah menulis "Sunday Service".
  const dayLabel = /\bservice\b/i.test(cleanDay) ? cleanDay : `${cleanDay} Service`;
  return `${dayLabel} • ${cleanTime} (${cleanTz})`;
}

export function renderChurchInfoPanel(el, state) {
  const cp = state?.churchProfile || {};
  const canEdit = canManageChurchPortal(state?.profile);
  const name = esc(cp.name || "IFGF Palmerston North");
  const serviceDay = esc(cp.service_day || "Sunday");
  const serviceTime = esc(cp.service_time || "4:30 PM");
  const address = esc(cp.address || "Palmerston North, New Zealand");
  const websiteUrl = String(cp.website_url || "https://ifgfpalmy.org").trim();
  const scheduleDisplay = esc(formatServiceSchedule(cp.service_day, cp.service_time, cp.timezone));
  // Batasi tautan situs hanya ke skema http/https agar aman dari skema URL berbahaya.
  const safeHref = /^https?:\/\//i.test(websiteUrl) ? esc(websiteUrl) : "https://ifgfpalmy.org";

  const editorHtml = canEdit ? `
    <form id="form-my-church-info" class="hidden pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-600 mb-1">Church Name</label>
        <input id="my-cp-name" type="text" value="${name}" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" required />
      </div>
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-600 mb-1">Service Day</label>
        <input id="my-cp-day" type="text" value="${serviceDay}" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" required />
      </div>
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-600 mb-1">Service Time</label>
        <input id="my-cp-time" type="text" value="${serviceTime}" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" required />
      </div>
      <div>
        <label class="block text-[10px] font-bold uppercase text-slate-600 mb-1">Location</label>
        <input id="my-cp-address" type="text" value="${address}" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" required />
      </div>
      <div class="sm:col-span-2">
        <label class="block text-[10px] font-bold uppercase text-slate-600 mb-1">Website URL</label>
        <input id="my-cp-website" type="url" value="${esc(websiteUrl)}" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900" />
      </div>
      <div class="sm:col-span-2 flex justify-end gap-2">
        <button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">Save Church Info</button>
      </div>
    </form>
  ` : "";

  el.innerHTML = `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 class="font-bold text-sm text-slate-900">Church Info</h3>
          <p class="text-[11px] text-slate-500">Service schedule, location, and contact details</p>
        </div>
        ${canEdit ? `<button type="button" id="btn-toggle-my-church-editor" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs">Edit Info</button>` : ""}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><p class="text-[10px] font-bold uppercase text-slate-500">Church Name</p><p class="font-bold text-slate-900 mt-0.5">${name}</p></div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><p class="text-[10px] font-bold uppercase text-slate-500">Weekly Service</p><p class="font-bold text-slate-900 mt-0.5">${scheduleDisplay}</p></div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><p class="text-[10px] font-bold uppercase text-slate-500">Location</p><p class="font-semibold text-slate-800 mt-0.5">${address}</p></div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><p class="text-[10px] font-bold uppercase text-slate-500">Website</p><a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-700 hover:underline mt-0.5 inline-block break-all">${esc(websiteUrl)}</a></div>
      </div>
      ${editorHtml}
    </div>
  `.trim();
}

export function renderAnnouncementsPanel(el, state) {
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
