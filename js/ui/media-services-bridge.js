/**
 * Nama Script: js/ui/media-services-bridge.js
 * File Terkoneksi / Dipakai: js/main.js, js/service-archives-tab.js
 * Tujuan Script: Menghubungkan sub-tab Media & Services di My Portal ke initMediaServicesTab dan refreshServiceArchives.
 */

import { initMediaServicesTab, refreshServiceArchives } from "../service-archives-tab.js";

let isMediaServicesBridgeBound = false;

function syncMediaServicesTab() {
  initMediaServicesTab();
  refreshServiceArchives();
}

export function bindMediaServicesTabBridge() {
  if (isMediaServicesBridgeBound) return;
  isMediaServicesBridgeBound = true;

  document.getElementById("panel-myportal")?.addEventListener("click", (e) => {
    const subBtn = e.target.closest("[data-myportal-subtab='media-services']");
    if (subBtn) syncMediaServicesTab();
  });

  document.getElementById("panel-myportal")?.addEventListener("change", (e) => {
    const sel = e.target.closest("select");
    if (sel && sel.value === "media-services") syncMediaServicesTab();
  });
}
