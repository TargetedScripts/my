/**
 * Nama Script: js/portal/portal-profile-layout.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-helpers.js, js/db-dj-class.js
 * Tujuan Script: Mengatur tata letak akordion ringkas sub-tab Profile, visibilitas tugas hari Minggu dan unavailable dates bagi anggota pelayanan, serta status kelulusan kelas DJ.
 */

import { esc, formatDisplayDate } from "./portal-helpers.js";
import { DJ_LEVEL_ORDER, isDjLevelCompleted, getHighestCompletedDjLevel } from "../db-dj-class.js";

const NZ_TZ = "Pacific/Auckland";

export function isSundayIsoNZ(isoDate = "") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || "").trim());
  if (!m) return false;
  const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00+12:00`);
  if (Number.isNaN(dt.getTime())) return false;
  const wd = new Intl.DateTimeFormat("en-NZ", { timeZone: NZ_TZ, weekday: "short" }).format(dt);
  return wd === "Sun";
}

export function userServesInMinistry(state = {}, discipleDoc = {}) {
  if (Array.isArray(state?.myDuties) && state.myDuties.length > 0) return true;
  if (Array.isArray(state?.managedDepartments) && state.managedDepartments.length > 0) return true;
  const interests = discipleDoc?.ministry_interests;
  if (Array.isArray(interests) && interests.some((x) => String(x || "").trim().length > 0)) return true;
  const depts = discipleDoc?.departments || discipleDoc?.ministries;
  return Array.isArray(depts) && depts.length > 0;
}

function ensureAccordionCard(cardEl, { id, title, badgeText, defaultOpen = false }) {
  if (!cardEl) return;
  cardEl.classList.add("bg-white", "p-4", "sm:p-5", "rounded-2xl", "border", "border-slate-200", "shadow-sm");
  let headerBtn = cardEl.querySelector(`[data-accordion-toggle="${id}"]`);
  let bodyWrap = cardEl.querySelector(`[data-accordion-body="${id}"]`);

  if (!headerBtn || !bodyWrap) {
    bodyWrap = document.createElement("div");
    bodyWrap.setAttribute("data-accordion-body", id);
    bodyWrap.className = "mt-3 pt-3 border-t border-slate-100 space-y-3";
    while (cardEl.firstChild) bodyWrap.appendChild(cardEl.firstChild);

    headerBtn = document.createElement("button");
    headerBtn.type = "button";
    headerBtn.setAttribute("data-accordion-toggle", id);
    headerBtn.className = "w-full flex items-center justify-between gap-2 text-left";
    cardEl.appendChild(headerBtn);
    cardEl.appendChild(bodyWrap);
  }

  const isOpen = cardEl.dataset.open === "true" || (cardEl.dataset.open === undefined && defaultOpen);
  cardEl.dataset.open = isOpen ? "true" : "false";
  bodyWrap.classList.toggle("hidden", !isOpen);
  headerBtn.setAttribute("aria-expanded", String(isOpen));
  headerBtn.innerHTML = `<span class="font-bold text-sm text-slate-900">${esc(title)}</span>
    <span class="inline-flex items-center gap-2 text-xs text-slate-600">
      <span class="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[11px]">${esc(badgeText)}</span>
      <span class="font-mono text-slate-500">${isOpen ? "−" : "+"}</span>
    </span>`;
}

export function bindProfileAccordionEvents(container) {
  if (!container || container.dataset.accordionBound === "true") return;
  container.dataset.accordionBound = "true";
  container.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-accordion-toggle]");
    if (!btn) return;
    const card = btn.closest("[data-open]");
    if (!card) return;
    const nextOpen = card.dataset.open !== "true";
    card.dataset.open = String(nextOpen);
    const body = card.querySelector("[data-accordion-body]");
    body?.classList.toggle("hidden", !nextOpen);
    btn.setAttribute("aria-expanded", String(nextOpen));
    const signEl = btn.querySelector("span.font-mono");
    if (signEl) signEl.textContent = nextOpen ? "−" : "+";
  });
}

export function applyProfileCompactLayout(state, { dutiesCard, blockoutCard, profileFormCard, myDjCard }) {
  const dDoc = state?.profile?.discipleDoc || {};
  const serves = userServesInMinistry(state, dDoc);
  const sundayDuties = serves ? (state?.myDuties || []).filter((d) => isSundayIsoNZ(d?.service_date)) : [];

  if (dutiesCard) {
    dutiesCard.classList.toggle("hidden", sundayDuties.length === 0);
  }

  if (blockoutCard) {
    blockoutCard.classList.toggle("hidden", !serves);
    if (serves) {
      const count = Array.isArray(state?.myBlockouts) ? state.myBlockouts.length : 0;
      ensureAccordionCard(blockoutCard, {
        id: "blockouts",
        title: "📅 My Unavailable Dates",
        badgeText: `${count} date${count === 1 ? "" : "s"}`,
        defaultOpen: false
      });
    }
  }

  if (profileFormCard) {
    const phone = String(dDoc.phone || "").trim();
    const summary = phone ? phone : "Update details";
    ensureAccordionCard(profileFormCard, {
      id: "personal-profile",
      title: "👤 Personal Profile & Contact Details",
      badgeText: summary,
      defaultOpen: false
    });
  }

  if (myDjCard && dDoc && !dDoc._isAdminFallback) {
    const highestDone = getHighestCompletedDjLevel(dDoc, state?.allDjEnrollments || []);
    const highestIdx = highestDone ? DJ_LEVEL_ORDER.indexOf(highestDone) : -1;
    myDjCard.querySelectorAll("button[onclick*='enrollDjFromMyPortal']").forEach((btn) => {
      const match = /enrollDjFromMyPortal\('([^']+)'\)/.exec(btn.getAttribute("onclick") || "");
      const offering = (state?.djOfferings || []).find((o) => o.id === match?.[1]);
      const lvl = String(offering?.class_key || offering?.class_name || "").toLowerCase();
      const idx = DJ_LEVEL_ORDER.indexOf(lvl);
      const completed = idx >= 0 && (isDjLevelCompleted(dDoc, lvl, state?.allDjEnrollments || []) || highestIdx >= idx);
      if (completed) {
        const badge = document.createElement("span");
        badge.className = "px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800";
        badge.textContent = `Completed (${formatDisplayDate(offering?.registration_close_date || "") === "-" ? "DJ" : lvl.toUpperCase()})`;
        btn.replaceWith(badge);
      }
    });
  }
}
