/*
Nama Script: js/portal/portal-reflection-modal.js
File Terkoneksi / Dipakai: ./portal-my-curriculum.js, ../curriculum/curriculum-reflections.js
Tujuan Script: Menampilkan popup window edit harian saat tombol Edit diklik, mengisi Reflection Title secara otomatis bila tersedia atau default tanggal, dan menyinkronkan penyimpanan ke form utama.
*/

let modalState = { bound: false, onSaved: null };

function getOrCreateReflectionModal() {
  let modal = document.getElementById("curr-ref-edit-modal");
  if (modal) return modal;

  modal = document.createElement("div");
  modal.id = "curr-ref-edit-modal";
  modal.className = "fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/60 p-4";
  modal.innerHTML = `
    <div id="curr-ref-modal-card" class="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 sm:p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div>
          <h5 id="curr-ref-modal-header" class="font-bold text-sm text-slate-900">Single Entry / Edit Reflection</h5>
          <p id="curr-ref-modal-date-label" class="text-[11px] font-semibold text-slate-500"></p>
        </div>
        <button type="button" id="curr-ref-modal-close-btn" aria-label="Close modal" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs">Close</button>
      </div>
      <form id="form-curr-ref-modal" class="space-y-2.5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="font-semibold text-slate-700">Date (dd/mm/yyyy) *</label>
            <input type="date" id="curr-ref-modal-date" required class="w-full px-2.5 py-1.5 border rounded-lg bg-white mt-0.5" />
          </div>
          <div>
            <label class="font-semibold text-slate-700">Scripture / Verse</label>
            <input type="text" id="curr-ref-modal-verse" placeholder="Scripture / Verse" class="w-full px-2.5 py-1.5 border rounded-lg bg-white mt-0.5" />
          </div>
        </div>
        <div>
          <label class="font-semibold text-slate-700">Reflection Title *</label>
          <input type="text" id="curr-ref-modal-title" required placeholder="Reflection Title" class="w-full px-2.5 py-1.5 border rounded-lg bg-white mt-0.5" />
        </div>
        <div>
          <label class="font-semibold text-slate-700">Reflection Text *</label>
          <textarea id="curr-ref-modal-body" rows="5" required placeholder="Reflection text..." class="w-full px-2.5 py-1.5 border rounded-lg bg-white mt-0.5"></textarea>
        </div>
        <div>
          <label class="font-semibold text-slate-700">Prayer (Optional)</label>
          <input type="text" id="curr-ref-modal-prayer" placeholder="Prayer (Optional)" class="w-full px-2.5 py-1.5 border rounded-lg bg-white mt-0.5" />
        </div>
        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button type="button" id="curr-ref-modal-cancel-btn" class="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs">Cancel</button>
          <button type="submit" id="curr-ref-modal-save-btn" class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs">Save Daily Reflection</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

function formatIsoToDisplayDate(isoDate = "") {
  const m = String(isoDate).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(isoDate || "");
}

function resolveReflectionTitle(item = {}, isoDate = "") {
  const direct = String(
    item.title ||
      item.englishTitle ||
      item.reflectionTitle ||
      item.judulRefleksi ||
      item.judul ||
      item.temaMingguan ||
      item.temaBulanan ||
      ""
  ).trim();
  if (direct) return direct;
  const disp = isoDate ? formatIsoToDisplayDate(isoDate) : "";
  return disp ? `Daily Reflection (${disp})` : "";
}

function syncReflectionSourceForm(payload) {
  const dateEl = document.getElementById("curr-ref-date");
  const verseEl = document.getElementById("curr-ref-verse");
  const titleEl = document.getElementById("curr-ref-title");
  const bodyEl = document.getElementById("curr-ref-body");
  const prayerEl = document.getElementById("curr-ref-prayer");
  if (dateEl) dateEl.value = payload.date || "";
  if (verseEl) verseEl.value = payload.scripture || "";
  if (titleEl) titleEl.value = payload.title || "";
  if (bodyEl) bodyEl.value = payload.reflection || "";
  if (prayerEl) prayerEl.value = payload.prayer || "";
}

export function closeReflectionEditModal() {
  const modal = document.getElementById("curr-ref-edit-modal");
  if (!modal) return;
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  document.body.classList.remove("overflow-hidden");
}

function bindModalEventsOnce(modal) {
  if (modalState.bound) return;
  modalState.bound = true;

  document.getElementById("curr-ref-modal-close-btn")?.addEventListener("click", closeReflectionEditModal);
  document.getElementById("curr-ref-modal-cancel-btn")?.addEventListener("click", closeReflectionEditModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeReflectionEditModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.classList.contains("hidden")) {
      closeReflectionEditModal();
    }
  });

  document.getElementById("form-curr-ref-modal")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const dateVal = String(document.getElementById("curr-ref-modal-date")?.value || "").trim();
    const rawTitle = String(document.getElementById("curr-ref-modal-title")?.value || "").trim();
    const finalTitle = rawTitle || resolveReflectionTitle({}, dateVal) || "Daily Reflection";
    const payload = {
      date: dateVal,
      scripture: document.getElementById("curr-ref-modal-verse")?.value || "",
      title: finalTitle,
      reflection: document.getElementById("curr-ref-modal-body")?.value || "",
      prayer: document.getElementById("curr-ref-modal-prayer")?.value || ""
    };
    syncReflectionSourceForm(payload);
    const sourceForm = document.getElementById("form-curr-reflection");
    if (sourceForm) {
      sourceForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    }
    closeReflectionEditModal();
    if (typeof modalState.onSaved === "function") {
      await modalState.onSaved(payload);
    }
  });
}

export function openReflectionEditModal(item = {}, onSaved = null) {
  const modal = getOrCreateReflectionModal();
  modalState.onSaved = onSaved;
  bindModalEventsOnce(modal);

  const isoDate = String(
    item.dateKey || item.reflection_date || item.devotion_date || item.tanggal || item.date || ""
  ).trim();
  const verse = item.scripture || item.verse || [item.ayat1Ref, item.ayat2Ref].filter(Boolean).join(" • ") || "";
  const title = resolveReflectionTitle(item, isoDate);
  const body = item.reflection || item.body || item.coreMessage || item.formattedText || "";
  const prayer = item.prayer || item.doa || "";

  document.getElementById("curr-ref-modal-date-label").textContent = isoDate
    ? `Date: ${formatIsoToDisplayDate(isoDate)} (${isoDate})`
    : "New Entry";
  document.getElementById("curr-ref-modal-date").value = isoDate;
  document.getElementById("curr-ref-modal-verse").value = verse;
  document.getElementById("curr-ref-modal-title").value = title;
  document.getElementById("curr-ref-modal-body").value = body;
  document.getElementById("curr-ref-modal-prayer").value = prayer;

  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.classList.add("overflow-hidden");
  document.getElementById("curr-ref-modal-title")?.focus();
}
