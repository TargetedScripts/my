/*
Nama Script: js/ui-portal.js
File Terkoneksi / Dipakai: js/db-content.js, js/db-master.js, js/portal/portal-helpers.js
Tujuan Script: Mengisi dan menyinkronkan tampilan Church Portal serta My Portal pada elemen ID yang tersedia di DOM.
*/

import { getMonthlyThemes, getDailyReflections, getSundayServices, getMediaGalleries } from "./db-content.js";
import { getDepartments, getDisciples, saveDisciple } from "./db-master.js";
import { escPortal, formatPortalDate, getDjStatusClass, getDeptTitle } from "./portal/portal-helpers.js";

const portalState = {
  currentUser: null, profile: null, months: [], reflections: [],
  sundayServices: [], media: [], departments: [], disciples: [], bound: false
};

async function loadList(fn) {
  try {
    const res = await fn();
    return Array.isArray(res) ? res : [];
  } catch (err) {
    console.warn("[ui-portal] Fetch fallback:", err);
    return [];
  }
}

export async function initPublicPortal(userProfile = null) {
  if (userProfile) portalState.currentUser = userProfile;
  const [months, reflections, sundayServices, media, departments, disciples] = await Promise.all([
    loadList(getMonthlyThemes), loadList(getDailyReflections), loadList(getSundayServices),
    loadList(getMediaGalleries), loadList(getDepartments), loadList(getDisciples)
  ]);

  const email = String(portalState.currentUser?.email || "").trim().toLowerCase();
  const profile = disciples.find(d => String(d.email || "").trim().toLowerCase() === email) || userProfile || null;
  Object.assign(portalState, { months, reflections, sundayServices, media, departments, disciples, profile });

  renderPublicSections();
  renderMyPortalSections();
  bindPortalEvents();
}

function renderPublicSections() {
  const m = portalState.months[0] || null;
  const banner = document.getElementById("public-monthly-banner");
  if (banner) {
    banner.innerHTML = m
      ? `<div class="p-4 rounded-xl bg-slate-900 text-white space-y-1"><p class="text-[11px] uppercase tracking-wider text-amber-400 font-bold">${escPortal(m.month_key || "")} • ${escPortal(m.phase || "")}</p><h3 class="font-bold text-base">${escPortal(m.title || "Monthly Theme")}</h3><p class="text-xs text-slate-300">${escPortal(m.scripture || "")}</p></div>`
      : `<p class="text-xs text-slate-500">Monthly theme will appear here.</p>`;
  }

  const compass = document.getElementById("public-compass-detail");
  if (compass) {
    compass.innerHTML = m?.narrative
      ? `<p class="text-xs text-slate-700 whitespace-pre-line">${escPortal(m.narrative)}</p>`
      : `<p class="text-xs text-slate-500">No monthly compass narrative yet.</p>`;
  }

  const djBox = document.getElementById("public-dj-classes-section");
  if (djBox) {
    const prog = portalState.profile?.dj_progress || {};
    const stages = [["come", "DJ 1: Come"], ["grow", "DJ 2: Grow"], ["serve", "DJ 3: Serve"], ["lead", "DJ 4: Lead"]];
    djBox.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">${stages.map(([k, lbl]) => `<div class="p-2.5 rounded-lg border border-slate-200 bg-white text-xs flex items-center justify-between"><span class="font-semibold">${lbl}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${getDjStatusClass(prog[k])}">${escPortal(prog[k] || "Open")}</span></div>`).join("")}</div>`;
  }

  const svcBox = document.getElementById("public-upcoming-services");
  if (svcBox) {
    svcBox.innerHTML = portalState.sundayServices.length
      ? portalState.sundayServices.slice(0, 4).map(s => `<div class="p-3 rounded-xl border border-slate-200 bg-white text-xs space-y-1"><span class="font-mono font-bold text-amber-700">${escPortal(formatPortalDate(s.service_date || s.id))}</span><h4 class="font-bold text-slate-900">${escPortal(s.title || "Sunday Service")}</h4>${s.speaker ? `<p class="text-slate-600">${escPortal(s.speaker)}</p>` : ""}</div>`).join("")
      : `<p class="text-xs text-slate-500">No upcoming Sunday services listed.</p>`;
  }

  const devBox = document.getElementById("public-devotions-list");
  if (devBox) {
    devBox.innerHTML = portalState.reflections.length
      ? portalState.reflections.slice(0, 5).map(r => `<div class="p-3 rounded-xl border border-slate-200 bg-white text-xs space-y-1"><span class="font-mono text-slate-500">${escPortal(formatPortalDate(r.reflection_date || r.devotion_date || r.id))} • ${escPortal(r.scripture || "")}</span><h4 class="font-bold text-slate-900">${escPortal(r.title || "")}</h4><p class="text-slate-700 whitespace-pre-line">${escPortal(r.reflection || "")}</p></div>`).join("")
      : `<p class="text-xs text-slate-500">No reflections published yet.</p>`;
  }

  const medBox = document.getElementById("public-media-list");
  if (medBox) {
    medBox.innerHTML = portalState.media.length
      ? portalState.media.slice(0, 6).map(item => `<div class="p-3 rounded-xl border border-slate-200 bg-white text-xs space-y-1"><span class="font-mono text-slate-500">${escPortal(formatPortalDate(item.event_date))} • ${escPortal(item.category || "")}</span><h4 class="font-bold text-slate-900">${escPortal(item.title || "")}</h4></div>`).join("")
      : `<p class="text-xs text-slate-500">No media galleries published yet.</p>`;
  }
}

function renderMyPortalSections() {
  const p = portalState.profile;
  const notice = document.getElementById("member-unregistered-notice");
  const body = document.getElementById("member-selfservice-body");
  if (notice && body) {
    notice.classList.toggle("hidden", Boolean(p));
    body.classList.toggle("hidden", !p);
  }
  if (!p) return;

  const nameEl = document.getElementById("my-profile-name");
  const metaEl = document.getElementById("my-profile-meta");
  if (nameEl) nameEl.textContent = p.full_name || portalState.currentUser?.email || "Member";
  if (metaEl) metaEl.textContent = `${p.email || ""} • ${p.status || "Active"}`;

  const phoneEl = document.getElementById("my-phone-input");
  const addrEl = document.getElementById("my-address-input");
  if (phoneEl) phoneEl.value = p.phone || "";
  if (addrEl) addrEl.value = p.address || "";

  const dutiesEl = document.getElementById("my-duties-list");
  if (dutiesEl) {
    const interests = Array.isArray(p.ministry_interests) ? p.ministry_interests : [];
    dutiesEl.innerHTML = interests.length
      ? interests.map(role => `<span class="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium">${escPortal(role)}</span>`).join(" ")
      : `<p class="text-xs text-slate-500">No ministry roles assigned yet.</p>`;
  }

  const deptMount = document.getElementById("dept-roles-mount");
  if (deptMount && !deptMount.innerHTML.trim() && portalState.departments.length) {
    deptMount.innerHTML = portalState.departments.map(d => `<div class="p-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold">${escPortal(getDeptTitle(portalState.departments, d.id))}</div>`).join("");
  }
}

function bindPortalEvents() {
  if (portalState.bound) return;
  portalState.bound = true;

  document.getElementById("form-my-profile")?.addEventListener("submit", async e => {
    e.preventDefault();
    if (!portalState.profile?.id) return;
    await saveDisciple(portalState.profile.id, {
      phone: (document.getElementById("my-phone-input")?.value || "").trim(),
      address: (document.getElementById("my-address-input")?.value || "").trim()
    });
    await initPublicPortal(portalState.currentUser);
    alert("Profile updated.");
  });
}
