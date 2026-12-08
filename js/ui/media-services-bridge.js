/**
 * Nama Script: js/ui/media-services-bridge.js
 * File Terkoneksi / Dipakai: js/main.js, js/service-archives-tab.js, js/media-publications-tab.js, js/ui/annual-anchor-panel-ui.js
 * Tujuan Script: Menghubungkan sub-tab Media & Services di My Portal ke Sunday Service Archive dan The Annual Anchor (< 200 baris aktif).
 */

import { initMediaServicesTab, refreshServiceArchives } from "../service-archives-tab.js";
import { initMediaPublicationsTab } from "../media-publications-tab.js";
import { ensureAnnualAnchorPanelUI } from "./annual-anchor-panel-ui.js";

let isMediaServicesBridgeBound = false;
let isPublicationsInitialized = false;

function syncMediaServicesTab() {
  ensureAnnualAnchorPanelUI();
  initMediaServicesTab();
  refreshServiceArchives();
  if (!isPublicationsInitialized) {
    isPublicationsInitialized = true;
    initMediaPublicationsTab();
  }
}

export function bindMediaServicesTabBridge() {
  if (isMediaServicesBridgeBound) return;
  isMediaServicesBridgeBound = true;

  document.addEventListener("myportal:subtab-change", (e) => {
    if (e?.detail?.subtab === "media-services") syncMediaServicesTab();
  });

  document.getElementById("panel-myportal")?.addEventListener("click", (e) => {
    const subBtn = e.target.closest("[data-myportal-subtab='media-services']");
    if (subBtn) syncMediaServicesTab();
  });

  document.getElementById("panel-myportal")?.addEventListener("change", (e) => {
    const sel = e.target.closest("select");
    if (sel && sel.value === "media-services") syncMediaServicesTab();
  });
}
