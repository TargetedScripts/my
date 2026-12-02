/*
Nama Script: js/portal/portal-my-info-panels.js
File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js
Tujuan Script: Merender panel sub-tab Church Info dan Announcement Board di My Portal secara terpisah agar ukuran file tetap modular di bawah 200 baris aktif.
*/

import { esc, formatDisplayDate } from "./portal-helpers.js";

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

export function renderChurchInfoPanel(el, state) {
  const cp = state?.churchProfile || {};
  const name = esc(cp.name || "IFGF Palmerston North");
  const serviceDay = esc(cp.service_day || "Sunday");
  const serviceTime = esc(cp.service_time || "4:30 PM");
  const address = esc(cp.address || "Palmerston North, New Zealand");
  const websiteUrl = String(cp.website_url || "https://ifgfpalmy.org").trim();
  const timezone = esc(cp.timezone || "Pacific/Auckland");
  // Pastikan tautan hanya memakai protokol http/https agar aman dari skema URL berbahaya.
  const safeHref = /^https?:\/\//i.test(websiteUrl) ? esc(websiteUrl) : "https://ifgfpalmy.org";

  el.innerHTML = `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div>
        <h3 class="font-bold text-sm text-slate-900">Church Info</h3>
        <p class="text-[11px] text-slate-500">Service schedule, location, and contact details</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <p class="text-[10px] font-bold uppercase text-slate-500">Church Name</p>
          <p class="font-bold text-slate-900 mt-0.5">${name}</p>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <p class="text-[10px] font-bold uppercase text-slate-500">Weekly Service</p>
          <p class="font-bold text-slate-900 mt-0.5">${serviceDay} • ${serviceTime} (${timezone})</p>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <p class="text-[10px] font-bold uppercase text-slate-500">Location</p>
          <p class="font-semibold text-slate-800 mt-0.5">${address}</p>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <p class="text-[10px] font-bold uppercase text-slate-500">Website</p>
          <a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="font-semibold text-blue-700 hover:underline mt-0.5 inline-block break-all">${esc(websiteUrl)}</a>
        </div>
      </div>
    </div>
  `.trim();
}

export function renderAnnouncementsPanel(el, state) {
  const list = Array.isArray(state?.announcements) ? state.announcements : [];
  const itemsHtml = list.length
    ? list.map(a => `
        <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="font-bold text-xs text-slate-900">${a.pinned ? "📌 " : ""}${esc(a.title || "Announcement")}</span>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">${esc(a.category || "General")}</span>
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
      <div id="announcement-board-list" class="space-y-2.5">${itemsHtml}</div>
    </div>
  `.trim();
}
