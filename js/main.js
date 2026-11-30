/*
Nama Script: js/main.js
File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/state/store.js, js/services/auth-service.js, js/services/disciples-service.js, js/services/roster-service.js, js/services/content-service.js, js/ui/auth-panel.js, js/ui/disciples-view.js, js/ui/roster-view.js, js/ui/content-view.js, js/ui/portal-shell.js, dan js/utils/format-utils.js.
Tujuan Script: Menjadi single entry point startup aplikasi dengan urutan Auth -> State -> Fetch Data -> Render UI secara idempoten dan di bawah 200 baris aktif.
*/

import { getFirebaseStatus } from "./config/firebase-config.js";
import { getState, subscribe, updateState } from "./state/store.js";
import { initAuthListener } from "./services/auth-service.js";
import { fetchDisciplesList, resolveDiscipleForCurrentUser, saveDiscipleContactAndInterests } from "./services/disciples-service.js";
import { addUnavailableDate, fetchRosterBundle, removeUnavailableDate } from "./services/roster-service.js";
import { fetchPortalContentBundle } from "./services/content-service.js";
import { renderAuthPanel } from "./ui/auth-panel.js";
import { renderDisciplesView } from "./ui/disciples-view.js";
import { renderRosterView } from "./ui/roster-view.js";
import { renderContentView } from "./ui/content-view.js";
import { bindTabNavigation, renderPlaceholderView, renderStatusBanner, syncNavActiveState } from "./ui/portal-shell.js";
import { getAucklandIsoDate } from "./utils/format-utils.js";

const MODULE_TAG = "[main]";
let bootstrapStarted = false;
let unsubscribeStore = null;
let disciplesCache = { items: [], currentMember: null };
let rosterCache = { assignments: [], unavailability: [], departments: [] };
let contentCache = { announcements: [], churchProfile: [], reflections: [], archives: [] };

async function refreshDataCache(user, profile, fallbackPayload = null) {
  contentCache = await fetchPortalContentBundle();
  if (!user) {
    disciplesCache = { items: [], currentMember: null };
    rosterCache = { assignments: [], unavailability: [], departments: [] };
    return;
  }

  const [listRes, memberRes, rosterRes] = await Promise.all([
    fetchDisciplesList(),
    resolveDiscipleForCurrentUser(),
    fetchRosterBundle()
  ]);

  disciplesCache = {
    items: listRes.ok ? listRes.items : disciplesCache.items,
    currentMember: memberRes.ok && memberRes.record
      ? memberRes.record
      : {
          ...(disciplesCache.currentMember || {}),
          id: user.uid,
          phone: fallbackPayload?.phone ?? profile?.phone ?? "",
          interests: fallbackPayload?.interests ?? profile?.interests ?? ""
        }
  };

  if (rosterRes.ok) {
    rosterCache = {
      assignments: rosterRes.assignments || [],
      unavailability: rosterRes.unavailability || [],
      departments: rosterRes.departments || []
    };
  }
}

// Tahap 3 (Fetch Data): Memuat konten publik dan data internal setelah Auth siap untuk menghormati aturan Firestore.
async function fetchInitialData(user, profile) {
  updateState({ data: { ready: false, error: null } });
  try {
    await refreshDataCache(user, profile);
    const syncIsoDate = getAucklandIsoDate();
    updateState({
      data: {
        ready: true,
        lastSyncedAt: syncIsoDate ? `${syncIsoDate}T00:00:00.000Z` : new Date().toISOString(),
        error: null
      }
    });
    return { ok: true };
  } catch (error) {
    console.error(`${MODULE_TAG} Failed during initial data fetch:`, error);
    updateState({ data: { ready: false, error: error.message || "Failed to load initial data." } });
    return { ok: false, error };
  }
}

async function handleSaveContactAndInterests(docId, payload) {
  const saveResult = await saveDiscipleContactAndInterests(docId, payload);
  if (!saveResult.ok) return saveResult;
  const currentState = getState();
  await refreshDataCache(currentState.auth?.user, currentState.auth?.profile, payload);
  renderAppShell(getState());
  return { ok: true, error: null };
}

async function handleAddUnavailable(isoDate, reason) {
  const res = await addUnavailableDate(isoDate, reason);
  if (!res.ok) return res;
  const currentState = getState();
  await refreshDataCache(currentState.auth?.user, currentState.auth?.profile);
  renderAppShell(getState());
  return { ok: true, error: null };
}

async function handleRemoveUnavailable(docId) {
  const res = await removeUnavailableDate(docId);
  if (!res.ok) return res;
  const currentState = getState();
  await refreshDataCache(currentState.auth?.user, currentState.auth?.profile);
  renderAppShell(getState());
  return { ok: true, error: null };
}

// Tahap 4 (Render UI): Menyinkronkan banner, navigasi, panel auth, dan tab aktif tanpa kueri DB langsung.
function renderAppShell(stateSnapshot) {
  renderStatusBanner(stateSnapshot);
  syncNavActiveState(stateSnapshot?.ui?.activeTab || "overview");
  renderAuthPanel(stateSnapshot);

  const activeTab = stateSnapshot?.ui?.activeTab || "overview";
  if (activeTab === "disciples") {
    renderDisciplesView(stateSnapshot, disciplesCache, { onSaveContactAndInterests: handleSaveContactAndInterests });
    return;
  }
  if (activeTab === "roster") {
    renderRosterView(stateSnapshot, { ...rosterCache, currentMember: disciplesCache.currentMember }, {
      onAddUnavailable: handleAddUnavailable,
      onRemoveUnavailable: handleRemoveUnavailable,
      onSaveContactAndInterests: handleSaveContactAndInterests
    });
    return;
  }
  if (activeTab === "overview" || activeTab === "content") {
    renderContentView(stateSnapshot, contentCache, activeTab);
    return;
  }
  renderPlaceholderView(stateSnapshot);
}

// Tahap 1 & 2 (Auth -> State): Menginisialisasi listener autentikasi dan state sekali secara idempoten.
export function bootstrapApp() {
  if (bootstrapStarted) {
    console.warn(`${MODULE_TAG} bootstrapApp() called more than once; ignoring duplicate run.`);
    return;
  }
  bootstrapStarted = true;

  if (!getFirebaseStatus().ready) {
    console.error(`${MODULE_TAG} Firebase configuration is not ready.`);
  }

  bindTabNavigation();
  updateState({ ui: { loading: true } });

  if (!unsubscribeStore) {
    // Render ulang otomatis saat tab aktif atau status auth/data berubah di store.
    unsubscribeStore = subscribe((nextState) => renderAppShell(nextState));
  }

  initAuthListener(async (user, profile) => {
    updateState({ ui: { loading: true } });
    await fetchInitialData(user, profile);
    updateState({ ui: { loading: false } });
    renderAppShell(getState());
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrapApp, { once: true });
} else {
  bootstrapApp();
}
