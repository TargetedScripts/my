/*
Nama Script: js/curriculum/curriculum-monthly-crud.js
File Terkoneksi / Dipakai: ../firebase-config.js, ./curriculum-data.js, ../portal/portal-my-curriculum-themes.js
Tujuan Script: Mengelola hak akses baca/edit, baca/isi form, dan simpan/hapus Monthly Theme di Firestore.
*/

import { db } from "../firebase-config.js";
import { doc, setDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { COLLECTION_MONTHLY } from "./curriculum-data.js";

const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v ?? ""; };

function collectRoleTokens(profile = null) {
  if (!profile) return [];
  const raw = [
    profile.accessLevel,
    profile.role,
    profile.system_role,
    profile.discipleDoc?.role,
    profile.discipleDoc?.system_role,
    ...(Array.isArray(profile.roles) ? profile.roles : []),
    ...(Array.isArray(profile.discipleDoc?.roles) ? profile.discipleDoc.roles : []),
    ...(Array.isArray(profile.permissions) ? profile.permissions : []),
    ...(Array.isArray(profile.discipleDoc?.permissions) ? profile.discipleDoc.permissions : [])
  ];
  return raw.map(v => String(v || "").trim().toLowerCase()).filter(Boolean);
}

// Hak Add/Edit otomatis memberi hak baca; read-only hanya memberi hak lihat.
export function getMonthlyThemeAccess(profile = null) {
  if (!profile) return { canView: false, canEdit: false };
  const tokens = collectRoleTokens(profile);
  const hasAdminFlag = profile.isAdmin === true || tokens.some(t => t === "super_admin" || t === "coordinator" || t === "admin");
  const canEdit = hasAdminFlag || tokens.some(t =>
    t.includes("curriculum/monthlythemes") && (t.includes("add") || t.includes("edit") || t.includes("write"))
  );
  const canView = canEdit || tokens.some(t =>
    t.includes("curriculum/monthlythemes") && (t.includes("read") || t.includes("view"))
  );
  return { canView, canEdit };
}

export function canEditMonthlyThemes(profile = null) {
  return getMonthlyThemeAccess(profile).canEdit;
}

export function setMonthlyStatus(msg, isError = false) {
  const el = document.getElementById("curr-monthly-status") || document.getElementById("curr-m-status");
  if (!el) return;
  el.textContent = msg || "";
  el.className = isError ? "text-xs font-bold text-red-600" : "text-xs font-semibold text-emerald-700";
}

export function resetMonthlyThemeForm(state) {
  if (state) state.editingMonthKey = null;
  setText("curr-monthly-form-title", "➕ Add / Edit Monthly Theme");
  setText("curr-monthly-editing-badge", "");
  [
    "curr-m-key", "curr-m-name", "curr-m-phase", "curr-m-title",
    "curr-m-subtitle", "curr-m-passages", "curr-m-scripture",
    "curr-m-synopsis", "curr-m-guideline", "curr-m-topic",
    "curr-m-keyword", "curr-m-events"
  ].forEach(id => setVal(id, ""));
}

export function populateMonthlyThemeForm(state, item = {}) {
  const key = String(item.month_key || item.id || "").trim();
  const guideline = item.preacher_guideline || item.winning_point || item.guideline || "";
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
  setVal("curr-m-guideline", guideline);
  setVal("curr-m-topic", item.topic || item.pillar || "");
  setVal("curr-m-keyword", item.keyword || item.keywords || "");
  setVal("curr-m-events", item.events || item.notable_events || "");
}

export function readMonthlyThemeForm() {
  const month_key = String(document.getElementById("curr-m-key")?.value || "").trim();
  const preacher_guideline = String(document.getElementById("curr-m-guideline")?.value || "").trim();
  const rawTopic = String(document.getElementById("curr-m-topic")?.value || "").trim();
  const rawScripture = String(document.getElementById("curr-m-scripture")?.value || "").trim();
  const match = rawTopic.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const topic = match ? match[1].trim() : rawTopic;
  const scripture = rawScripture || (match ? match[2].trim() : "");

  return {
    month_key,
    month_name: String(document.getElementById("curr-m-name")?.value || "").trim(),
    phase: String(document.getElementById("curr-m-phase")?.value || "").trim(),
    title: String(document.getElementById("curr-m-title")?.value || "").trim(),
    subtitle: String(document.getElementById("curr-m-subtitle")?.value || "").trim(),
    passages: String(document.getElementById("curr-m-passages")?.value || "").trim(),
    scripture,
    synopsis: String(document.getElementById("curr-m-synopsis")?.value || "").trim(),
    preacher_guideline,
    winning_point: preacher_guideline,
    topic,
    keyword: String(document.getElementById("curr-m-keyword")?.value || "").trim(),
    events: String(document.getElementById("curr-m-events")?.value || "").trim()
  };
}

export async function saveMonthlyThemeDoc(payload) {
  if (!payload?.month_key) throw new Error("Month Key (YYYY-MM) is required.");
  if (!payload?.title) throw new Error("Monthly Theme Title is required.");
  await setDoc(doc(db, COLLECTION_MONTHLY, payload.month_key), { ...payload, updated_at: serverTimestamp() }, { merge: true });
}

export async function deleteMonthlyThemeDoc(monthKey) {
  if (!monthKey) throw new Error("Missing Month Key.");
  await deleteDoc(doc(db, COLLECTION_MONTHLY, monthKey));
}
