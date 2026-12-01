/*
Nama Script: js/portal/portal-my-subtabs.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-member-events.js, js/portal/portal-helpers.js, js/portal/portal-public-ui.js, js/portal/portal-my-curriculum.js, js/db-dj-class.js
Tujuan Script: Merender subtab Church Info, Announcement Board, dan Curriculum di dalam My Portal beserta panel kontrolnya.
*/

import { getAucklandTodayISO } from "../db-dj-class.js";
import { canManageChurchPortal, canManageAnnouncements } from "./portal-helpers.js";
import { renderAnnouncementBoard } from "./portal-public-ui.js";
import { renderCurriculumSubtabPanel } from "./portal-my-curriculum.js";

function escText(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDayTime(cp) {
  const day = String(cp?.service_day || "").trim();
  const time = String(cp?.service_time || "").trim();
  if (day && time) return `${day}, ${time}`;
  return day || time || "-";
}

function ensureSubtabHost() {
  const selfBody = document.getElementById("member-selfservice-body");
  if (!selfBody) return null;
  let host = document.getElementById("myportal-subtabs-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "myportal-subtabs-host";
    host.className = "space-y-3 mb-4";
    selfBody.prepend(host);
  }
  return host;
}

function renderChurchInfoPanel(portalState) {
  const cp = portalState.churchProfile || {};
  const canEdit = canManageChurchPortal(portalState.profile);
  const combinedSchedule = formatDayTime(cp);
  const editorHtml = canEdit ? `
    <form id="form-church-profile" class="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div><label class="block font-semibold text-slate-700 mb-1">Church Name</label><input id="cp-name" type="text" value="${escText(cp.name || "")}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
      <div><label class="block font-semibold text-slate-700 mb-1">Service Day</label><input id="cp-day" type="text" value="${escText(cp.service_day || "")}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
      <div><label class="block font-semibold text-slate-700 mb-1">Service Time</label><input id="cp-time" type="text" value="${escText(cp.service_time || "")}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
      <div><label class="block font-semibold text-slate-700 mb-1">Website URL</label><input id="cp-website" type="text" value="${escText(cp.website_url || "https://ifgfpalmy.org")}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
      <div class="sm:col-span-2"><label class="block font-semibold text-slate-700 mb-1">Address</label><input id="cp-address" type="text" value="${escText(cp.address || "")}" class="w-full px-3 py-2 rounded-xl border border-slate-300" /></div>
      <div class="sm:col-span-2 flex justify-end"><button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl">Save Church Info</button></div>
    </form>
  ` : "";

  return `
    <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-sm text-slate-900">Church Info</h3>
        <span class="text-[11px] font-mono text-slate-500">${escText(cp.timezone || "Pacific/Auckland")}</span>
      </div>
      <p class="text-slate-800 font-semibold">${escText(cp.name || "IFGF Palmerston North")}</p>
      <p class="text-slate-600">${escText(cp.address || "Palmerston North, New Zealand")}</p>
      <p class="text-slate-600">Schedule: <strong>${escText(combinedSchedule)}</strong></p>
      <p class="text-slate-600">Website: <strong>${escText(cp.website_url || "https://ifgfpalmy.org")}</strong></p>
      ${editorHtml}
    </div>
  `;
}

function renderAnnouncementBoardPanel(portalState) {
  const canPost = canManageAnnouncements(portalState.profile);
  const todayISO = getAucklandTodayISO();
  const formHtml = canPost ? `
    <form id="form-announcement" class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs mb-3">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div class="sm:col-span-2"><label class="block font-semibold text-slate-700 mb-1">Title</label><input id="ann-title" type="text" required placeholder="Announcement title" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white" /></div>
        <div><label class="block font-semibold text-slate-700 mb-1">Category</label><select id="ann-category" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"><option value="General">General</option><option value="Roster">Roster</option><option value="Service">Service</option><option value="Urgent">Urgent</option></select></div>
      </div>
      <div><label class="block font-semibold text-slate-700 mb-1">Message</label><textarea id="ann-body" rows="3" required placeholder="Write announcement details..." class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"></textarea></div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="inline-flex items-center gap-2 font-semibold text-slate-700"><input id="ann-pinned" type="checkbox" class="rounded border-slate-300" /> Pin to top</label>
        <div class="flex items-center gap-2"><span class="text-[11px] font-mono text-slate-500">${escText(todayISO)}</span><button type="submit" class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl">Post Announcement</button></div>
      </div>
    </form>
  ` : "";

  const manageListHtml = canPost && Array.isArray(portalState.announcements) && portalState.announcements.length ? `
    <div class="mb-3 space-y-1.5 text-xs">
      <p class="font-semibold text-slate-600">Manage Active Announcements</p>
      ${portalState.announcements.map(a => `
        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50">
          <span class="truncate font-medium text-slate-800">${escText(a.title || "Untitled")}</span>
          <button type="button" data-delete-ann="${escText(a.id || "")}" class="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold text-[11px] shrink-0">Delete</button>
        </div>
      `).join("")}
    </div>
  ` : "";

  return `
    <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div><h3 class="font-bold text-sm text-slate-900">Announcement Board</h3><p class="text-[11px] text-slate-500">Internal updates, roster reminders &amp; church notices</p></div>
        <span class="text-[11px] font-semibold text-slate-500">${(portalState.announcements || []).length} active</span>
      </div>
      ${formHtml}
      ${manageListHtml}
      <div id="church-announcements-list" class="space-y-2.5"></div>
    </div>
  `;
}

function toggleMemberSectionsForSubtab(activeSubtab) {
  const selfBody = document.getElementById("member-selfservice-body");
  if (!selfBody) return;
  Array.from(selfBody.children).forEach(child => {
    if (child.id === "myportal-subtabs-host") return;
    child.classList.toggle("hidden", activeSubtab !== "profile");
  });
}

function renderSubtabContent(portalState, active) {
  if (active === "church-info") return renderChurchInfoPanel(portalState);
  if (active === "announcements") return renderAnnouncementBoardPanel(portalState);
  if (active === "curriculum") return renderCurriculumSubtabPanel(portalState);
  return "";
}

export function renderMyPortalSubtabs(portalState) {
  const host = ensureSubtabHost();
  if (!host) return;
  const active = portalState.activeMySubtab || "profile";
  const tabBtnCls = key => active === key
    ? "px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm"
    : "px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold";

  host.innerHTML = `
    <div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-2">
      <button type="button" data-my-subtab="profile" class="${tabBtnCls("profile")}">My Profile &amp; Duties</button>
      <button type="button" data-my-subtab="church-info" class="${tabBtnCls("church-info")}">Church Info</button>
      <button type="button" data-my-subtab="announcements" class="${tabBtnCls("announcements")}">Announcement Board</button>
      <button type="button" data-my-subtab="curriculum" class="${tabBtnCls("curriculum")}">Curriculum</button>
    </div>
    <div id="myportal-subtab-content">${renderSubtabContent(portalState, active)}</div>
  `;

  toggleMemberSectionsForSubtab(active);
  if (active === "announcements") {
    renderAnnouncementBoard({ announcements: portalState.announcements || [] });
  }
}

export function bindMyPortalSubtabEvents(portalState) {
  const selfBody = document.getElementById("member-selfservice-body");
  if (!selfBody || selfBody.dataset.mySubtabBound) return;
  selfBody.dataset.mySubtabBound = "true";

  selfBody.addEventListener("click", e => {
    const btn = e.target.closest("button[data-my-subtab]");
    if (!btn) return;
    portalState.activeMySubtab = btn.dataset.mySubtab || "profile";
    renderMyPortalSubtabs(portalState);
  });
}
