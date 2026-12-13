/**
 * Nama Script: js/portal/portal-personal-profile-box.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js, js/db-portal.js
 * Tujuan Script: Merender dan mengelola accordion Personal Profile & Contact Details di sub-tab Profile tanpa menggeser urutan DOM saat diklik.
 */

import { esc } from "./portal-helpers.js";
import { updateMyContactProfile } from "../db-portal.js";

const BOX_ID = "myportal-personal-profile-box";

function getOrCreateSingleBox() {
  const existing = Array.from(document.querySelectorAll(`#${BOX_ID}`));
  const primary = existing[0] || document.createElement("div");
  primary.id = BOX_ID;
  existing.slice(1).forEach((dup) => dup.remove());
  return primary;
}

function buildInterestsHtml(state = {}, savedInterests = []) {
  const roles = Array.isArray(state.selectableRoles) ? state.selectableRoles : [];
  if (!roles.length) {
    return `<p class="text-[11px] text-slate-500">No ministry roles available yet.</p>`;
  }
  const normalizedSaved = (Array.isArray(savedInterests) ? savedInterests : [])
    .map((s) => String(s || "").trim().toLowerCase())
    .filter(Boolean);
  const byDept = new Map();
  roles.forEach((r) => {
    const key = r._deptName || "General Ministry";
    if (!byDept.has(key)) byDept.set(key, []);
    byDept.get(key).push(r);
  });
  return `<div class="space-y-3">${Array.from(byDept.entries())
    .map(
      ([deptName, deptRoles]) => `<div class="space-y-1.5">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${esc(deptName)}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${deptRoles
          .map((r) =>
            r._isUniversal
              ? `<label class="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-100 rounded-lg border border-slate-200 cursor-not-allowed select-none opacity-85"><span class="flex items-center gap-2 min-w-0"><input type="checkbox" name="prof-interest-role" value="${esc(r._label)}" checked disabled class="rounded border-slate-300 text-slate-500" /><span class="text-xs font-medium text-slate-600 truncate">${esc(r._label)}</span></span><span class="text-[9px] font-bold uppercase px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded shrink-0">All</span></label>`
              : `<label class="flex items-center gap-2 px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 hover:border-slate-400 cursor-pointer select-none"><input type="checkbox" name="prof-interest-role" value="${esc(r._label)}" ${normalizedSaved.includes(r._label.toLowerCase()) ? "checked" : ""} class="rounded border-slate-300 text-slate-900" /><span class="text-xs font-medium text-slate-800 truncate">${esc(r._label)}</span></label>`
          )
          .join("")}</div>
      </div>`
    )
    .join("")}</div>`;
}

export function hidePersonalProfileBox() {
  document.querySelectorAll(`#${BOX_ID}`).forEach((el) => el.classList.add("hidden"));
}

export function renderPersonalProfileBox(memberBody, state, onAfterSave) {
  if (!memberBody) return;
  const dDoc = state?.profile?.discipleDoc;
  if (state?.activeMySubtab !== "profile" || !dDoc || dDoc._isAdminFallback) {
    hidePersonalProfileBox();
    return;
  }

  const box = getOrCreateSingleBox();
  const isOpen = box.dataset.open === "true";
  const phoneVal = String(dDoc.phone || "").trim();
  const addressVal = String(dDoc.address || "").trim();
  const badgeLabel = phoneVal || "Update details";

  box.className = "bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm";
  box.classList.remove("hidden");
  box.innerHTML = `
    <button type="button" data-profile-accordion-toggle="true" aria-expanded="${String(isOpen)}" class="w-full flex items-center justify-between gap-2 text-left">
      <span class="font-bold text-sm text-slate-900">👤 Personal Profile & Contact Details</span>
      <span class="inline-flex items-center gap-2 text-xs text-slate-600">
        <span class="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[11px]">${esc(badgeLabel)}</span>
        <span class="font-mono text-slate-500">${isOpen ? "−" : "+"}</span>
      </span>
    </button>
    <div data-profile-accordion-body="true" class="${isOpen ? "" : "hidden "}mt-3 pt-3 border-t border-slate-100 space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div><p class="text-[10px] uppercase font-bold text-slate-400">Full Name</p><p class="font-semibold text-slate-900">${esc(dDoc.full_name || "Member")}</p></div>
        <div><p class="text-[10px] uppercase font-bold text-slate-400">Email</p><p class="font-semibold text-slate-700 truncate">${esc(dDoc.email || state?.profile?.email || "-")}</p></div>
        <div><p class="text-[10px] uppercase font-bold text-slate-400">Member ID</p><p class="font-mono font-semibold text-slate-700">${esc(dDoc.member_id || "-")}</p></div>
      </div>
      <form id="form-profile-contact-details" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="prof-contact-phone" class="block text-[11px] font-bold text-slate-700 mb-1">Phone Number</label>
            <input id="prof-contact-phone" type="tel" value="${esc(phoneVal)}" placeholder="e.g. 021 123 4567" class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
          </div>
          <div>
            <label for="prof-contact-address" class="block text-[11px] font-bold text-slate-700 mb-1">Home Address</label>
            <input id="prof-contact-address" type="text" value="${esc(addressVal)}" placeholder="Street, Suburb, Palmerston North" class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800" />
          </div>
        </div>
        <div class="space-y-1.5">
          <p class="text-[11px] font-bold text-slate-700">Ministry Interests</p>
          ${buildInterestsHtml(state, dDoc.ministry_interests || [])}
        </div>
        <div class="flex items-center justify-between gap-2 pt-1">
          <span id="prof-contact-status" class="text-xs font-medium text-emerald-700"></span>
          <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">Save Profile</button>
        </div>
      </form>
    </div>
  `;

  if (!box.dataset.profileBoxBound) {
    box.dataset.profileBoxBound = "true";
    box.addEventListener("click", (e) => {
      if (!e.target.closest("[data-profile-accordion-toggle]")) return;
      box.dataset.open = box.dataset.open === "true" ? "false" : "true";
      renderPersonalProfileBox(memberBody, state, onAfterSave);
    });

    box.addEventListener("submit", async (e) => {
      if (e.target.id !== "form-profile-contact-details") return;
      e.preventDefault();
      const activeDoc = state?.profile?.discipleDoc;
      if (!activeDoc || activeDoc._isAdminFallback) return;
      const phone = (document.getElementById("prof-contact-phone")?.value || "").trim();
      const address = (document.getElementById("prof-contact-address")?.value || "").trim();
      const interests = Array.from(box.querySelectorAll('input[name="prof-interest-role"]:checked'))
        .map((cb) => cb.value.trim())
        .filter(Boolean);
      const statusEl = document.getElementById("prof-contact-status");
      const btn = e.target.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        await updateMyContactProfile(activeDoc.id, { phone, address, ministry_interests: interests });
        Object.assign(state.profile.discipleDoc, { phone, address, ministry_interests: interests });
        box.dataset.open = "true";
        renderPersonalProfileBox(memberBody, state, onAfterSave);
        const nextStatus = document.getElementById("prof-contact-status");
        if (nextStatus) { nextStatus.className = "text-xs font-medium text-emerald-700"; nextStatus.textContent = "Profile updated."; }
        if (typeof onAfterSave === "function") onAfterSave();
      } catch (err) {
        console.error("[portal-personal-profile-box] Failed to save profile:", err);
        if (statusEl) { statusEl.className = "text-xs font-medium text-rose-600"; statusEl.textContent = "Failed to save profile."; }
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  if (!box.parentElement) memberBody.appendChild(box);
}
