/**
 * Nama Script: js/ui/family-relations-events.js
 * File Terkoneksi / Dipakai: js/db-families.js, js/ui/family-relations-modal.js, js/portal/portal-member-ui.js
 * Tujuan Script: Mengelola state lokal, pembukaan/penutupan modal keluarga, penyimpanan relasi keluarga,
 *                serta penambahan status referensi baru secara idempoten.
 */

import {
  getFamilyStatuses,
  saveFamilyStatus,
  saveFamilyGroup,
  deactivateFamilyGroup
} from "../db-families.js";
import {
  ensureFamilyModalContainer,
  buildFamilyModalHtml,
  renderFamilyMemberRow
} from "./family-relations-modal.js";

const familyUiState = {
  bound: false,
  isSaving: false,
  disciples: [],
  statuses: [],
  families: [],
  isAdmin: false,
  onSavedCallback: null
};

/**
 * Mengatur pesan status pada modal keluarga.
 * @param {string} msg
 * @param {boolean} isError
 */
function setModalStatus(msg, isError = false) {
  const el = document.getElementById("family-modal-status");
  if (!el) return;
  el.textContent = msg;
  el.className = `text-xs min-h-[1rem] ${isError ? "text-rose-600 font-medium" : "text-emerald-700"}`;
}

/**
 * Menutup modal relasi keluarga.
 */
export function closeFamilyRelationsModal() {
  const modalEl = ensureFamilyModalContainer();
  modalEl.classList.add("hidden");
  modalEl.classList.remove("flex");
}

/**
 * Membuka modal relasi keluarga untuk buat baru atau edit keluarga tertentu.
 * @param {{ familyId?: string, disciples?: Array<Object>, families?: Array<Object>, isAdmin?: boolean, onSaved?: Function }} options
 */
export async function openFamilyRelationsModal(options = {}) {
  if (Array.isArray(options.disciples)) familyUiState.disciples = options.disciples;
  if (Array.isArray(options.families)) familyUiState.families = options.families;
  if (typeof options.isAdmin === "boolean") familyUiState.isAdmin = options.isAdmin;
  if (typeof options.onSaved === "function") familyUiState.onSavedCallback = options.onSaved;

  familyUiState.statuses = await getFamilyStatuses();
  const targetFamily = options.familyId
    ? familyUiState.families.find((f) => f.id === options.familyId) || null
    : null;

  const modalEl = ensureFamilyModalContainer();
  modalEl.innerHTML = buildFamilyModalHtml({
    family: targetFamily,
    disciples: familyUiState.disciples,
    statuses: familyUiState.statuses,
    isAdmin: familyUiState.isAdmin
  });
  modalEl.classList.remove("hidden");
  modalEl.classList.add("flex");
}

/**
 * Mengumpulkan pasangan disciple_id dan status_id dari baris form modal.
 * @param {HTMLFormElement} form
 * @returns {Array<{ disciple_id: string, status_id: string }>}
 */
function collectMemberRows(form) {
  const rows = form.querySelectorAll(".family-member-row");
  const members = [];
  rows.forEach((row) => {
    const discipleId = row.querySelector('select[name="disciple_id"]')?.value || "";
    const statusId = row.querySelector('select[name="status_id"]')?.value || "";
    if (discipleId && statusId) {
      members.push({ disciple_id: discipleId, status_id: statusId });
    }
  });
  return members;
}

/**
 * Memasang event listener global satu kali (idempoten) untuk interaksi modal keluarga.
 * @param {{ disciples?: Array<Object>, families?: Array<Object>, isAdmin?: boolean, onSaved?: Function }} context
 */
export function bindFamilyRelationsEvents(context = {}) {
  if (Array.isArray(context.disciples)) familyUiState.disciples = context.disciples;
  if (Array.isArray(context.families)) familyUiState.families = context.families;
  if (typeof context.isAdmin === "boolean") familyUiState.isAdmin = context.isAdmin;
  if (typeof context.onSaved === "function") familyUiState.onSavedCallback = context.onSaved;

  if (familyUiState.bound) return;
  familyUiState.bound = true;

  document.addEventListener("click", async (event) => {
    const actionBtn = event.target.closest("[data-action]");
    if (!actionBtn) return;

    const action = actionBtn.dataset.action;
    if (action === "open-family-modal") {
      await openFamilyRelationsModal({ familyId: actionBtn.dataset.familyId || "" });
    } else if (action === "close-family-modal") {
      closeFamilyRelationsModal();
    } else if (action === "add-family-row") {
      const container = document.getElementById("family-member-rows");
      if (!container) return;
      container.insertAdjacentHTML(
        "beforeend",
        renderFamilyMemberRow({ disciples: familyUiState.disciples, statuses: familyUiState.statuses })
      );
    } else if (action === "remove-family-row") {
      const row = actionBtn.closest(".family-member-row");
      const container = document.getElementById("family-member-rows");
      if (row && container && container.children.length > 1) row.remove();
    } else if (action === "create-family-status") {
      const input = document.getElementById("new-family-status-label");
      const label = input?.value?.trim() || "";
      if (!label) return setModalStatus("Please enter a status label first.", true);
      try {
        await saveFamilyStatus({ label });
        familyUiState.statuses = await getFamilyStatuses();
        const form = document.getElementById("form-family-relations");
        const familyId = form?.querySelector('input[name="family_id"]')?.value || "";
        await openFamilyRelationsModal({ familyId });
        setModalStatus(`Status "${label}" added.`);
      } catch (err) {
        setModalStatus(err.message || "Failed to add status.", true);
      }
    } else if (action === "deactivate-family") {
      const form = document.getElementById("form-family-relations");
      const familyId = form?.querySelector('input[name="family_id"]')?.value || "";
      if (!familyId || familyUiState.isSaving) return;
      familyUiState.isSaving = true;
      try {
        await deactivateFamilyGroup(familyId);
        closeFamilyRelationsModal();
        if (typeof familyUiState.onSavedCallback === "function") await familyUiState.onSavedCallback();
      } catch (err) {
        setModalStatus(err.message || "Failed to archive family.", true);
      } finally {
        familyUiState.isSaving = false;
      }
    }
  });

  document.addEventListener("submit", async (event) => {
    if (event.target?.id !== "form-family-relations") return;
    event.preventDefault();
    if (familyUiState.isSaving) return;

    const form = event.target;
    const familyId = form.querySelector('input[name="family_id"]')?.value || "";
    const familyName = form.querySelector('input[name="family_name"]')?.value || "";
    const members = collectMemberRows(form);

    if (!members.length) {
      return setModalStatus("Please select at least one member and relation status.", true);
    }

    familyUiState.isSaving = true;
    const saveBtn = document.getElementById("btn-save-family");
    if (saveBtn) saveBtn.disabled = true;

    try {
      await saveFamilyGroup({ id: familyId || undefined, family_name: familyName, members });
      closeFamilyRelationsModal();
      if (typeof familyUiState.onSavedCallback === "function") await familyUiState.onSavedCallback();
    } catch (err) {
      setModalStatus(err.message || "Unable to save family group.", true);
    } finally {
      familyUiState.isSaving = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  });
}
