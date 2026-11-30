/**
 * Nama Script: js/auth.js
 * File Terkoneksi / Dipakai: Diimpor secara dinamis oleh js/main.js; memakai js/firebase-config.js
 * Tujuan Script: Menangani login Google, Magic Sign-In Link, logout, dan pemantauan status login anggota MyIFGFPalmy.
 */

import { auth, isFirebaseConfigured } from "./firebase-config.js";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const googleProvider = new GoogleAuthProvider();

function showAuthFeedback(message, isError = true) {
  const statusEl = document.getElementById("magic-status");
  if (!statusEl) return;
  statusEl.classList.remove("hidden", "text-emerald-700", "text-red-600");
  statusEl.classList.add(isError ? "text-red-600" : "text-emerald-700");
  statusEl.textContent = message;
}

function buildUserProfile(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || user.email || "Member",
    role: "member",
    accessLevel: "member"
  };
}

export async function loginWithGoogle() {
  if (!isFirebaseConfigured || !auth) {
    showAuthFeedback("Firebase API key belum terpasang dengan benar di js/firebase-config.js.", true);
    return;
  }

  try {
    // Gunakan popup terlebih dahulu, dan fallback ke redirect bila popup diblokir browser
    await signInWithPopup(auth, googleProvider);
    showAuthFeedback("", false);
    document.getElementById("magic-status")?.classList.add("hidden");
  } catch (err) {
    if (err?.code === "auth/popup-blocked" || err?.code === "auth/cancelled-popup-request") {
      try {
        await signInWithRedirect(auth, googleProvider);
        return;
      } catch (redirectErr) {
        console.error("[auth] Redirect sign-in error:", redirectErr);
      }
    }
    console.error("[auth] Google sign-in error:", err);
    showAuthFeedback(err?.message || "Gagal login dengan Google.", true);
  }
}

export async function sendMagicLink(email) {
  const cleanEmail = String(email || "").trim();
  if (!cleanEmail) {
    return { success: false, message: "Masukkan alamat email terlebih dahulu." };
  }
  if (!isFirebaseConfigured || !auth) {
    return { success: false, message: "Firebase API key belum terpasang dengan benar." };
  }

  const actionCodeSettings = {
    url: window.location.href,
    handleCodeInApp: true
  };

  try {
    window.localStorage.setItem("myifgf_magic_email", cleanEmail);
    await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
    return { success: true, message: "Link login sudah dikirim ke email Anda." };
  } catch (err) {
    console.error("[auth] Magic link error:", err);
    return { success: false, message: err?.message || "Gagal mengirim magic link." };
  }
}

export async function logoutUser() {
  if (!auth) return;
  try {
    await signOut(auth);
  } catch (err) {
    console.error("[auth] Logout error:", err);
  }
}

export function observeAuthState(onSignedIn, onSignedOut) {
  if (!auth) {
    onSignedOut?.();
    return () => {};
  }

  // Selesaikan proses login bila halaman dibuka kembali dari Magic Sign-In Link
  if (isSignInWithEmailLink(auth, window.location.href)) {
    const savedEmail = window.localStorage.getItem("myifgf_magic_email") || "";
    if (savedEmail) {
      signInWithEmailLink(auth, savedEmail, window.location.href)
        .then(() => {
          window.localStorage.removeItem("myifgf_magic_email");
        })
        .catch((err) => {
          console.error("[auth] Email link sign-in failed:", err);
        });
    }
  }

  return onAuthStateChanged(auth, (user) => {
    if (user) {
      onSignedIn?.(buildUserProfile(user));
    } else {
      onSignedOut?.();
    }
  });
}
