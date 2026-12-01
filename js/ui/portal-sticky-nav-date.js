/*
Nama Script: js/ui/portal-sticky-nav-date.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js (dan/atau modul navigasi portal)
Tujuan Script: Menjadikan bar tab Church Portal & My Portal sticky saat scroll dan menampilkan hari serta tanggal hari ini (format "Wed, 2 Dec 2026", Pacific/Auckland) di paling kanan dengan font lebih besar.
*/

function getAucklandDayAndDateLabel() {
  const parts = new Intl.DateTimeFormat("en-NZ", {
    timeZone: "Pacific/Auckland",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.weekday}, ${map.day} ${map.month} ${map.year}`;
}

function findPortalTabBar() {
  const explicitNav = document.querySelector('[data-portal-sticky-tabs], nav[aria-label="Primary Navigation"]');
  if (explicitNav) return explicitNav;

  const items = Array.from(document.querySelectorAll("button, a"));
  const churchBtn = items.find(el => String(el.textContent || "").includes("Church Portal"));
  const myBtn = items.find(el => String(el.textContent || "").includes("My Portal"));
  if (!churchBtn || !myBtn) return null;

  let node = churchBtn.parentElement;
  while (node && node !== document.body) {
    if (node.contains(myBtn) && node.offsetHeight > 0 && node.offsetHeight < 110) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function getStickyTopPx() {
  const header = document.querySelector("header");
  if (!header || header.offsetHeight <= 0 || header.offsetHeight > 110) return 8;
  const pos = window.getComputedStyle(header).position;
  return (pos === "sticky" || pos === "fixed" ? header.offsetHeight : 0) + 8;
}

export function syncStickyNavWithToday() {
  const tabBar = findPortalTabBar();
  if (!tabBar) return false;

  tabBar.style.position = "sticky";
  tabBar.style.top = `${getStickyTopPx()}px`;
  tabBar.style.zIndex = "30";
  tabBar.classList.add("flex", "flex-wrap", "items-center", "gap-2", "bg-white/95", "backdrop-blur", "shadow-sm");

  const label = getAucklandDayAndDateLabel();
  let dateEl = document.getElementById("nav-today-date");
  if (!dateEl) {
    dateEl = document.createElement("span");
    dateEl.id = "nav-today-date";
    dateEl.className = "ml-auto px-3.5 py-1.5 rounded-xl bg-amber-100 text-amber-950 border border-amber-200 text-sm sm:text-base font-bold tracking-tight shrink-0";
    tabBar.appendChild(dateEl);
  } else if (dateEl.parentElement !== tabBar) {
    tabBar.appendChild(dateEl);
  }
  dateEl.textContent = label;
  return true;
}

function watchTabBarMount() {
  if (syncStickyNavWithToday() || typeof MutationObserver === "undefined") return;
  const observer = new MutationObserver(() => {
    if (syncStickyNavWithToday()) observer.disconnect();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", watchTabBarMount, { once: true });
} else {
  watchTabBarMount();
}
