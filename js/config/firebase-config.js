// Nama Script: Konfigurasi Inti Firebase & Konstanta Regional MyIFGFPalmy
// File Terkoneksi / Dipakai: Dipakai oleh modul layanan Firebase (js/services/*) dan entry point aplikasi (js/main.js).
// Tujuan Script: Menginisialisasi Firebase App, Auth, dan Firestore untuk project myifgfpalmy serta mengunci zona waktu Pacific/Auckland, format tanggal dd/mm/yyyy (en-NZ), dan mata uang NZD.

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const MODULE_TAG = "[firebase-config]";

export const FIREBASE_CONFIG = Object.freeze({
  apiKey: "AIzaSyDw5SzfnC2aE7e3cvFjbPT4OtxE_-Pw_Fs",
  authDomain: "myifgfpalmy.firebaseapp.com",
  projectId: "myifgfpalmy",
  storageBucket: "myifgfpalmy.firebasestorage.app",
  messagingSenderId: "848090209235",
  appId: "1:848090209235:web:9fd2266a9f08a9e13d6d26",
  measurementId: "G-JK9DNP3KXD"
});

export const CHURCH_TIMEZONE = "Pacific/Auckland";
export const APP_LOCALE = "en-NZ";
export const APP_CURRENCY = "NZD";

let firebaseAppInstance = null;
let authInstance = null;
let dbInstance = null;

try {
  // Pastikan inisialisasi Firebase bersifat idempoten agar tidak terjadi duplikasi app instance
  firebaseAppInstance = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
  authInstance = getAuth(firebaseAppInstance);
  dbInstance = getFirestore(firebaseAppInstance);

  // Gunakan local persistence agar sesi login bertahan stabil lintas reload dan tab
  setPersistence(authInstance, browserLocalPersistence).catch((persistError) => {
    console.warn(`${MODULE_TAG} Unable to set local auth persistence:`, persistError);
  });
} catch (error) {
  console.error(`${MODULE_TAG} Failed to initialize Firebase for project "${FIREBASE_CONFIG.projectId}":`, error);
}

export const firebaseApp = firebaseAppInstance;
export const auth = authInstance;
export const db = dbInstance;
export const isFirebaseConfigured = Boolean(firebaseApp && auth && db);

export function getFirebaseStatus() {
  const ready = isFirebaseConfigured;
  if (!ready) {
    console.warn(`${MODULE_TAG} Firebase services are not fully initialized.`);
  }
  return {
    ready,
    projectId: FIREBASE_CONFIG.projectId,
    storageBucket: FIREBASE_CONFIG.storageBucket,
    timezone: CHURCH_TIMEZONE,
    locale: APP_LOCALE,
    currency: APP_CURRENCY
  };
}
