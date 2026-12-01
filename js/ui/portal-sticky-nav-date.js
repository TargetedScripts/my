/**
 * Nama Script: js/ui/portal-sticky-nav-date.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js; memakai ../utils/format-helpers.js
 * Tujuan Script: Menjadikan bar navigasi utama sticky saat scroll dan menampilkan tanggal sistem TODAY() (dd/mm/yyyy, Pacific/Auckland) di sebelah paling kanan sejajar tab.
 */

import { escapeHtml, formatDateAuckland, toIsoDateAuckland } from "../utils/format-helpers.js";

function findPrimaryNavBar() {
  const explicitNav = document.querySelector('nav[aria-label="Primary Navigation"]');
  if (explicitNav) return explicitNav;

  const allNavs = Array.from(document.querySelectorAll("nav, header + div, div"));
  return allNavs.find(el => {
    const txt = String(el.textContent || "");
    const hasButtons = el.querySelectorAll("button, a").length >= 2;
    return hasButtons && txt.includes("Church Portal") && txt.includes("My Portal") && el.offsetHeight > 0 && el.offsetHeight < 140;
  }) || null;
}

export function syncStickyNavWithToday() {
  const nav = findPrimaryNavBar();
  if (!nav) return;

  nav.classList.add("sticky", "top-0", "z-30", "flex", "items-center", "gap-2");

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
}
