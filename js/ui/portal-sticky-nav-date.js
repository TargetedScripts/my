/**
 * Nama Script: js/ui/portal-sticky-nav-date.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js; memakai ../utils/format-helpers.js
 * Tujuan Script: Menjadikan bar navigasi utama sticky saat scroll dan menampilkan tanggal sistem TODAY() (dd/mm/yyyy, Pacific/Auckland) di sebelah paling kanan sejajar tab.
 */

import { escapeHtml, formatDateAuckland, toIsoDateAuckland } from "../utils/format-helpers.js";

function findPrimaryNavBar() {
  const explicitNav = document.querySelector('nav[aria-label="Primary Navigation"]');
  if (explicitNav) return explicitNav;

  const candidates = Array.from(document.querySelectorAll("nav, header + div, main > div, div"));
  return candidates.find(el => {
    const txt = String(el.textContent || "");
    const btnCount = el.querySelectorAll("button, a").length;
    return btnCount >= 2 && txt.includes("Church Portal") && txt.includes("My Portal") && el.offsetHeight > 0 && el.offsetHeight < 140;
  }) || null;
}

function getTopOffsetPx() {
  const header = document.querySelector("header");
  if (!header || header.offsetHeight <= 0 || header.offsetHeight > 120) return 0;
  const style = window.getComputedStyle(header);
  return style.position === "sticky" || style.position === "fixed" ? header.offsetHeight : 0;
}

export function syncStickyNavWithToday() {
  const nav = findPrimaryNavBar();
  if (!nav) return false;

  const topOffset = getTopOffsetPx();
  nav.style.position = "sticky";
  nav.style.top = `${topOffset}px`;
  nav.style.zIndex = "30";
  nav.classList.add("flex", "items-center", "gap-2");

  const todayISO = toIsoDateAuckland(new Date()) || new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Auckland" });
  const todayLabel = formatDateAuckland(todayISO, todayISO);

  let dateBadge = document.getElementById("nav-today-date");
  if (!dateBadge) {
    dateBadge = document.createElement("span");
    dateBadge.id = "nav-today-date";
    dateBadge.className = "ml-auto px-3 py-1.5 rounded-lg bg-amber-100 text-amber-950 font-mono text-xs font-bold shrink-0";
    nav.appendChild(dateBadge);
  } else if (dateBadge.parentElement !== nav) {
    nav.appendChild(dateBadge);
  }

  dateBadge.textContent = escapeHtml(todayLabel);
  return true;
}

function watchNavMount() {
  if (syncStickyNavWithToday() || typeof MutationObserver === "undefined") return;
  const observer = new MutationObserver(() => {
    if (syncStickyNavWithToday()) observer.disconnect();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", watchNavMount, { once: true });
} else {
  watchNavMount();
}
