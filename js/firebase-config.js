/**
 * Nama Script: js/firebase-config.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/auth.js, js/services/*, dan modul Firestore lainnya
 * Tujuan Script: Satu-satunya titik inisialisasi Firebase App, Auth, dan Firestore untuk project myifgfpalmy (Pacific/Auckland).
 */

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const APP_TIMEZONE = "Pacific/Auckland";
export const APP_CURRENCY = "NZD";

// Ganti nilai placeholder di bawah ini dengan konfigurasi Web App Firebase project "myifgfpalmy"
const FIREBASE_CONFIG = {
  apiKey: "REPLACE_WITH_MYIFGFPALMY_API_KEY",
  authDomain: "myifgfpalmy.firebaseapp.com",
  projectId: "myifgfpalmy",
  storageBucket: "myifgfpalmy.firebasestorage.app",
  messagingSenderId: "REPLACE_WITH_SENDER_ID",
  appId: "REPLACE_WITH_APP_ID"
};

export const isFirebaseConfigured = Boolean(
  FIREBASE_CONFIG.apiKey &&
  !FIREBASE_CONFIG.apiKey.startsWith("REPLACE_WITH_") &&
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

export const firebaseApp = getOrCreateFirebaseApp();
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
