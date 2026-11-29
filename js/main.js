// Nama Script: js/main.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js, js/state/store.js, js/services/auth-service.js, js/services/disciples-service.js, js/ui/auth-panel.js, js/ui/disciples-view.js, js/ui/portal-shell.js, dan js/utils/format-utils.js.
// Tujuan Script: Menjadi single entry point startup aplikasi dengan urutan Auth -> State -> Fetch Data -> Render UI secara idempoten dengan jumlah baris ringkas.

import { getFirebaseStatus } from "./config/firebase-config.js";
import { getState, subscribe, updateState } from "./state/store.js";
import { initAuthListener } from "./services/auth-service.js";
import {
  fetchDisciplesList,
  resolveDiscipleForCurrentUser,
  saveDiscipleContactAndInterests
} from "./services/disciples-service.js";
import { renderAuthPanel } from "./ui/auth-panel.js";
import { renderDisciplesView } from "./ui/disciples-view.js";
import {
  bindTabNavigation,
  renderPlaceholderView,
  renderStatusBanner,
  syncNavActiveState
} from "./ui/portal-shell.js";
import { getAucklandIsoDate } from "./utils/format-utils.js";

const MODULE_TAG = "[main]";
let bootstrapStarted = false;
let unsubscribeStore = null;
let disciplesCache = { items: [], currentMember: null };

async function syncDisciplesCache(user, profile, fallbackPayload = null) {
  if (!user) {
    disciplesCache = { items: [], currentMember: null };
    return;
  }
  const [listRes, memberRes] = await Promise.all([
    fetchDisciplesList(),
    resolveDiscipleForCurrentUser()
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
}

// Tahap 3 (Fetch Data): Menjalankan kueri internal hanya setelah Auth siap untuk menghormati aturan Firestore.
async function fetchInitialData(user, profile) {
  updateState({ data: { ready: false, error: null } });
  try {
    await syncDisciplesCache(user, profile);
    updateState({
      data: { ready: true, lastSyncedAt: `${getAucklandIsoDate()}T00:00:00+13:00`, error: null }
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
  await syncDisciplesCache(currentState.auth?.user, currentState.auth?.profile, payload);
  return { ok: true, error: null };
}

// Tahap 4 (Render UI): Menyinkronkan banner, navigasi, panel auth, dan tab aktif tanpa kueri DB langsung.
function renderAppShell(stateSnapshot) {
  renderStatusBanner(stateSnapshot);
  syncNavActiveState(stateSnapshot?.ui?.activeTab || "overview");
  renderAuthPanel(stateSnapshot);

  if ((stateSnapshot?.ui?.activeTab || "overview") === "disciples") {
    renderDisciplesView(stateSnapshot, disciplesCache, {
      onSaveContactAndInterests: handleSaveContactAndInterests
    });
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
