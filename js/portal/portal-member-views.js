/*
Nama Script: js/portal/portal-member-views.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-helpers.js
Tujuan Script: Merender tampilan Announcement Board, Next Sunday Service, Today's Reflection, My Duties, My Blockouts, dan My Profile pada portal anggota.
*/

import { escPortal, formatPortalDate, getPortalDeptName } from "./portal-helpers.js";

export function renderPortalAnnouncements(announcements = []) {
  const container = document.getElementById("portal-announcements-list");
  if (!container) return;
  if (!announcements.length) {
    container.innerHTML = `<div class="p-4 bg-white rounded-xl border text-xs text-slate-500">No announcements posted yet.</div>`;
    return;
  }
  container.innerHTML = announcements.map(a => `
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800">${escPortal(a.category || "General")}</span>
        <span class="text-[11px] font-mono text-slate-500">${escPortal(formatPortalDate(a.event_date || a.created_at || ""))}</span>
      </div>
      <h4 class="font-bold text-sm text-slate-900">${escPortal(a.title || "Announcement")}</h4>
      <p class="text-xs text-slate-600 whitespace-pre-line">${escPortal(a.body || a.message || "")}</p>
    </div>
  `).join("");
}

export function renderNextSundayAndReflection(state) {
  const serviceBox = document.getElementById("portal-next-service");
  if (serviceBox) {
    const nextSvc = state.sundayServices[0] || state.weeks[0] || null;
    if (!nextSvc) {
      serviceBox.innerHTML = `<p class="text-xs text-slate-500">Upcoming Sunday service details will appear here.</p>`;
    } else {
      const dateRaw = nextSvc.service_date || nextSvc.date || "";
      serviceBox.innerHTML = `
        <div class="space-y-1 text-xs">
          <span class="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 text-amber-400">${escPortal(formatPortalDate(dateRaw))}</span>
          <h4 class="font-bold text-sm text-slate-900 pt-1">${escPortal(nextSvc.title || "Sunday Service")}</h4>
          ${nextSvc.speaker ? `<p class="text-slate-600">Preacher: <strong>${escPortal(nextSvc.speaker)}</strong></p>` : ""}
          ${nextSvc.key_verse ? `<p class="italic text-slate-600">${escPortal(nextSvc.key_verse)}</p>` : ""}
        </div>
      `;
    }
  }

  const refBox = document.getElementById("portal-today-reflection");
  if (refBox) {
    const todayRef = state.reflections[0] || null;
    if (!todayRef) {
      refBox.innerHTML = `<p class="text-xs text-slate-500">No daily reflection published yet.</p>`;
    } else {
      refBox.innerHTML = `
        <div class="space-y-1 text-xs">
          <span class="font-mono text-[11px] text-slate-500">${escPortal(formatPortalDate(todayRef.reflection_date || todayRef.devotion_date || todayRef.id))} • ${escPortal(todayRef.scripture || "")}</span>
          <h4 class="font-bold text-sm text-slate-900">${escPortal(todayRef.title || "Daily Reflection")}</h4>
          <p class="text-slate-700 whitespace-pre-line">${escPortal(todayRef.reflection || "")}</p>
        </div>
      `;
    }
  }
}

export function renderMemberDutiesAndBlockouts(state) {
  const dutiesEl = document.getElementById("portal-my-duties");
  const email = String(state.currentUser?.email || "").trim().toLowerCase();
  const fullName = String(state.profile?.full_name || "").trim().toLowerCase();

  if (dutiesEl) {
    const myDuties = state.rosters.filter(r => {
      const rEmail = String(r.member_email || r.email || "").trim().toLowerCase();
      const rName = String(r.member_name || r.full_name || "").trim().toLowerCase();
      return (email && rEmail === email) || (fullName && rName === fullName);
    });
    dutiesEl.innerHTML = myDuties.length
      ? myDuties.map(d => `<div class="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"><div><span class="font-mono font-bold text-slate-900">${escPortal(formatPortalDate(d.service_date || d.date))}</span> • <span class="font-semibold">${escPortal(d.role_name || d.role || "Duty")}</span></div><span class="text-[11px] text-slate-500">${escPortal(getPortalDeptName(state.departments, d.department_id))}</span></div>`).join("")
      : `<p class="text-xs text-slate-500">No upcoming duties assigned yet.</p>`;
  }

  const blockoutsEl = document.getElementById("portal-my-blockouts");
  if (blockoutsEl) {
    const mine = state.blockouts.filter(b => String(b.user_email || b.email || "").trim().toLowerCase() === email);
    blockoutsEl.innerHTML = mine.length
      ? mine.map(b => `<div class="p-2 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"><span class="font-mono">${escPortal(formatPortalDate(b.block_date || b.date))}</span><span class="text-slate-600">${escPortal(b.reason || "Unavailable")}</span></div>`).join("")
      : `<p class="text-xs text-slate-500">No unavailable dates recorded.</p>`;
  }
}

export function renderMemberProfileForm(state) {
  const p = state.profile || {};
  const map = {
    "portal-prof-name": p.full_name || "",
    "portal-prof-phone": p.phone || "",
    "portal-prof-address": p.address || "",
    "portal-prof-icare": p.in_icare || ""
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
}
