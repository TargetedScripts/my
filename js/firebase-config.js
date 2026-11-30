/**
 * Nama Script: js/firebase-config.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/auth.js dan modul layanan Firestore di repositori my
 * Tujuan Script: Menginisialisasi Firebase App, Auth, dan Firestore secara tunggal untuk project myifgfpalmy (Pacific/Auckland).
 */

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const APP_TIMEZONE = "Pacific/Auckland";
export const APP_CURRENCY = "NZD";

// Ganti nilai di bawah ini dengan konfigurasi Web App asli dari Firebase Console project "myifgfpalmy"
const FIREBASE_CONFIG = {
  apiKey: "PASTE_REAL_API_KEY_FROM_FIREBASE_CONSOLE",
  authDomain: "myifgfpalmy.firebaseapp.com",
  projectId: "myifgfpalmy",
  storageBucket: "myifgfpalmy.firebasestorage.app",
  messagingSenderId: "PASTE_REAL_MESSAGING_SENDER_ID",
  appId: "PASTE_REAL_APP_ID"
};

export const isFirebaseConfigured = Boolean(
  FIREBASE_CONFIG.apiKey &&
  !FIREBASE_CONFIG.apiKey.startsWith("PASTE_REAL_") &&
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
