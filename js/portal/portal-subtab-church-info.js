/*
Nama Script: js/portal/portal-subtab-church-info.js
File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-member-events.js, js/portal/portal-helpers.js, js/firebase-config.js
Tujuan Script: Mengelola tampilan, form edit, dan penyimpanan data sub-tab Church Info di My Portal secara terpisah.
*/

import { db } from "../firebase-config.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { esc, canManageChurchPortal } from "./portal-helpers.js";
import { renderPublicFeed } from "./portal-public-ui.js";

function formatServiceSchedule(day, time, timezone) {
  const cleanDay = String(day || "Sunday").trim();
  const cleanTime = String(time || "4:30 PM").trim();
  const cleanTz = String(timezone || "Pacific/Auckland").trim();
  // Cegah pengulangan kata "service" bila nilai hari sudah mengandung "service".
  const dayLabel = /\bservice\b/i.test(cleanDay) ? cleanDay : `${cleanDay} Service`;
  return `${dayLabel} • ${cleanTime} (${cleanTz})`;
}

export function getOrCreateChurchInfoPanel(bodyEl) {
  let el = document.getElementById("myportal-subtab-panel-church-info");
  if (!el) {
    el = document.createElement("div");
    el.id = "myportal-subtab-panel-church-info";
    bodyEl.appendChild(el);
  }
  el.className = "space-y-4";
  return el;
}

export function renderChurchInfoSubtab(el, state) {
  if (!el) return;
  const cp = state?.churchProfile || {};
  const canEdit = canManageChurchPortal(state?.profile);
  const name = esc(cp.name || "IFGF Palmerston North");
  const serviceDay = esc(cp.service_day || "Sunday");
  const serviceTime = esc(cp.service_time || "4:30 PM");
  const address = esc(cp.address || "Palmerston North, New Zealand");
  const websiteUrl = String(cp.website_url || "https://ifgfpalmy.org").trim();
  const scheduleDisplay = esc(formatServiceSchedule(cp.service_day, cp.service_time, cp.timezone));
  // Batasi skema URL ke http/https agar tautan situs aman.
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

export async function handleChurchInfoSubmit(formEl, portalState, onAfterSave) {
  if (!canManageChurchPortal(portalState.profile)) {
    alert("You do not have Church Info edit access.");
    return;
  }
  const payload = {
    church_id: portalState.churchProfile?.church_id || "ifgf_palmy",
    name: document.getElementById("my-cp-name")?.value.trim() || "IFGF Palmerston North",
    service_day: document.getElementById("my-cp-day")?.value.trim() || "Sunday",
    service_time: document.getElementById("my-cp-time")?.value.trim() || "4:30 PM",
    address: document.getElementById("my-cp-address")?.value.trim() || "Palmerston North, New Zealand",
    website_url: document.getElementById("my-cp-website")?.value.trim() || "https://ifgfpalmy.org",
    timezone: portalState.churchProfile?.timezone || "Pacific/Auckland",
    updated_at: serverTimestamp()
  };
  const btn = formEl.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await setDoc(doc(db, "church_profile", payload.church_id), payload, { merge: true });
    portalState.churchProfile = { ...portalState.churchProfile, ...payload };
    renderPublicFeed(portalState);
    if (typeof onAfterSave === "function") onAfterSave();
    document.getElementById("form-my-church-info")?.classList.add("hidden");
    alert("Church Info saved.");
  } catch (err) {
    console.error("[portal-subtab-church-info] Failed to update church info:", err);
    alert("Failed to update church info: " + (err?.message || err));
  } finally {
    if (btn) btn.disabled = false;
  }
}
