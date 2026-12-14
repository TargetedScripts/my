/**
 * Nama Script: js/firebase-config.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/auth.js dan layanan Firestore di repositori my
 * Tujuan Script: Menginisialisasi Firebase App, Auth, dan Firestore dengan persistentLocalCache (multi-tab) untuk project myifgfpalmy (Pacific/Auckland, NZD).
 */

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const APP_TIMEZONE = "Pacific/Auckland";
export const APP_CURRENCY = "NZD";

// Konfigurasi Web App resmi untuk project Firebase "myifgfpalmy"
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDw5SzfnC2aE7e3cvFjbPT4OtxE_-Pw_Fs",
  authDomain: "myifgfpalmy.firebaseapp.com",
  projectId: "myifgfpalmy",
  storageBucket: "myifgfpalmy.firebasestorage.app",
  messagingSenderId: "848090209235",
  appId: "1:848090209235:web:9fd2266a9f08a9e13d6d26",
  measurementId: "G-JK9DNP3KXD"
};

export const isFirebaseConfigured = Boolean(
  FIREBASE_CONFIG.apiKey &&
  FIREBASE_CONFIG.apiKey.startsWith("AIza") &&
  FIREBASE_CONFIG.projectId === "myifgfpalmy"
);

function getOrCreateFirebaseApp() {
  try {
    if (getApps().length > 0) {
      return getApp();
    }
    return initializeApp(FIREBASE_CONFIG);
  } catch (err) {
    console.error("[firebase-config] Failed to initialize Firebase app:", err);
    return getApps()[0] || null;
  }
}

function createFirestoreInstance(app) {
  if (!app) return null;
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } catch (err) {
    console.warn("[firebase-config] Persistent cache fallback to default Firestore:", err?.code || err?.message || err);
    return getFirestore(app);
  }
}

export const firebaseApp = getOrCreateFirebaseApp();
export const auth = firebaseApp ? getAuth(firebaseApp) : null;
export const db = createFirestoreInstance(firebaseApp);
