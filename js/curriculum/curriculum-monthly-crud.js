/*
Nama Script: js/curriculum/curriculum-monthly-crud.js
File Terkoneksi / Dipakai: ../firebase-config.js, ./curriculum-data.js, ../portal/portal-my-curriculum-themes.js
Tujuan Script: Menangani pengecekan hak akses edit, pengisian/reset form, serta operasi simpan dan hapus Monthly Theme di Firestore.
*/

import { db } from "../firebase-config.js";
import { doc, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { COLLECTION_MONTHLY } from "./curriculum-data.js";

const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v ?? ""; };

export function canEditMonthlyThemes(profile = null) {
  if (!profile) return false;
  const level = String(profile.accessLevel || "").toLowerCase();
  const sysRole = String(profile.system_role || profile.discipleDoc?.system_role || profile.role || "").toLowerCase();
  if (level === "super_admin" || level === "coordinator" || sysRole === "super_admin" || sysRole === "coordinator" || profile.isAdmin === true) {
    return true;
  }
  const interests = profile.discipleDoc?.ministry_interests;
  if (!Array.isArray(interests)) return false;
  return interests.some(item => {
    const s = String(item || "").trim().toLowerCase();
    return s === "curriculum manager" || s === "monthly themes editor" || s.includes("curriculum");
  });
}

export function setMonthlyStatus(msg, isError = false) {
  const el = document.getElementById("curr-monthly-status");
  if (!el) return;
  el.textContent = msg || "";
  el.className = isError ? "text-xs font-bold text-red-600" : "text-xs font-semibold text-emerald-700";
}

export function resetMonthlyThemeForm(state) {
  if (state) state.editingMonthKey = null;
  setText("curr-monthly-form-title", "➕ Add / Edit Monthly Theme");
  setVal("curr-monthly-editing-badge", "");
  [
    "curr-m-key", "curr-m-name", "curr-m-phase", "curr-m-title",
    "curr-m-subtitle", "curr-m-passages", "curr-m-scripture",
    "curr-m-synopsis", "curr-m-guideline", "curr-m-topic",
    "curr-m-keyword", "curr-m-events"
  ].forEach(id => setVal(id, ""));
}

export function populateMonthlyThemeForm(state, item = {}) {
  const key = String(item.month_key || item.id || "").trim();
  if (state) state.editingMonthKey = key;
  setText("curr-monthly-form-title", `✏️ Edit Monthly Theme (${key || "New"})`);
  setText("curr-monthly-editing-badge", key ? `Editing ${key}` : "");
  setVal("curr-m-key", key);
  setVal("curr-m-name", item.month_name || "");
  setVal("curr-m-phase", item.phase || "");
  setVal("curr-m-title", item.title || "");
  setVal("curr-m-subtitle", item.subtitle || "");
  setVal("curr-m-passages", item.passages || "");
  setVal("curr-m-scripture", item.scripture || "");
  setVal("curr-m-synopsis", item.synopsis || "");
  setVal("curr-m-guideline", item.preacher_guideline || "");
  setVal("curr-m-topic", item.topic || "");
  setVal("curr-m-keyword", item.keyword || "");
  setVal("curr-m-events", item.events || "");
}

export function readMonthlyThemeForm() {
  const month_key = String(document.getElementById("curr-m-key")?.value || "").trim();
  return {
    month_key,
    month_name: String(document.getElementById("curr-m-name")?.value || "").trim(),
    phase: String(document.getElementById("curr-m-phase")?.value || "").trim(),
    title: String(document.getElementById("curr-m-title")?.value || "").trim(),
    subtitle: String(document.getElementById("curr-m-subtitle")?.value || "").trim(),
    passages: String(document.getElementById("curr-m-passages")?.value || "").trim(),
    scripture: String(document.getElementById("curr-m-scripture")?.value || "").trim(),
    synopsis: String(document.getElementById("curr-m-synopsis")?.value || "").trim(),
    preacher_guideline: String(document.getElementById("curr-m-guideline")?.value || "").trim(),
    topic: String(document.getElementById("curr-m-topic")?.value || "").trim(),
    keyword: String(document.getElementById("curr-m-keyword")?.value || "").trim(),
    events: String(document.getElementById("curr-m-events")?.value || "").trim()
  };
}

export async function saveMonthlyThemeDoc(payload) {
  if (!payload?.month_key) throw new Error("Month Key (YYYY-MM) is required.");
  if (!payload?.title) throw new Error("Monthly Theme Title is required.");
  await setDoc(
    doc(db, COLLECTION_MONTHLY, payload.month_key),
    { ...payload, updated_at: serverTimestamp() },
    { merge: true }
  );
}

export async function deleteMonthlyThemeDoc(monthKey) {
  if (!monthKey) throw new Error("Missing Month Key.");
  await deleteDoc(doc(db, COLLECTION_MONTHLY, monthKey));
}
