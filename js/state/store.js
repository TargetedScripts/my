// Nama Script: Store State Terpusat MyIFGFPalmy
// File Terkoneksi / Dipakai: Dipakai oleh entry point (js/main.js), layanan data (js/services/*), dan modul UI (js/ui/*).
// Tujuan Script: Menyimpan dan mengelola state aplikasi secara terpusat (<120 baris aktif) dengan pola subscribe dan update yang idempoten tanpa mengekspos state ke window.

const MODULE_TAG = "[store]";

const INITIAL_STATE = Object.freeze({
  auth: Object.freeze({
    initialized: false,
    user: null,
    profile: null,
    role: "guest",
    error: null
  }),
  ui: Object.freeze({
    activeTab: "overview",
    loading: false,
    toast: null
  }),
  data: Object.freeze({
    ready: false,
    lastSyncedAt: null,
    error: null
  })
});

let currentState = cloneState(INITIAL_STATE);
const listeners = new Set();

function cloneState(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function mergeSection(baseObj, patchObj) {
  if (!patchObj || typeof patchObj !== "object") return { ...baseObj };
  return { ...baseObj, ...patchObj };
}

export function getState() {
  return cloneState(currentState);
}

export function subscribe(listener) {
  if (typeof listener !== "function") {
    console.warn(`${MODULE_TAG} Ignoring non-function subscriber.`);
    return () => {};
  }
  listeners.add(listener);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    listeners.delete(listener);
  };
}

export function updateState(patch = {}) {
  if (!patch || typeof patch !== "object") {
    console.warn(`${MODULE_TAG} Invalid patch passed to updateState.`);
    return getState();
  }

  currentState = {
    auth: mergeSection(currentState.auth, patch.auth),
    ui: mergeSection(currentState.ui, patch.ui),
    data: mergeSection(currentState.data, patch.data)
  };

  const snapshot = getState();
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch (error) {
      console.error(`${MODULE_TAG} Subscriber callback failed:`, error);
    }
  }
  return snapshot;
}

export function resetState() {
  currentState = cloneState(INITIAL_STATE);
  const snapshot = getState();
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch (error) {
      console.error(`${MODULE_TAG} Subscriber callback failed during reset:`, error);
    }
  }
  return snapshot;
}
