/*
 * Nama Script: portal-subtab-profile-events.js
 * File Terkoneksi / Dipakai: js/portal/portal-subtab-profile.js, js/portal/portal-my-subtabs.js, js/db-portal.js, js/db-dj-class.js
 * Tujuan Script: Menangani seluruh event interaksi pengguna pada sub-tab Profile di My Portal (update profil pribadi, enroll kelas DJ, kelola tanggal unavailable, dan submit/kelola prayer request).
 */

const NZ_TZ = 'Pacific/Auckland';

function getTodayIsoNZ() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: NZ_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function setStatusMessage(el, text, isError = false) {
  if (!el) return;
  el.textContent = text;
  el.className = isError
    ? 'text-xs text-rose-600 font-medium'
    : 'text-xs text-emerald-600 font-medium';
}

export function bindProfileSubtabEvents(container, handlers = {}) {
  if (!container || container.dataset.profileEventsBound === '1') return;
  container.dataset.profileEventsBound = '1';

  container.addEventListener('submit', async (event) => {
    const form = event.target;
    if (!form) return;

    if (form.id === 'portal-profile-form') {
      event.preventDefault();
      const statusEl = container.querySelector('#profile-save-status');
      const phone = (form.querySelector('#prof-phone')?.value || '').trim();
      const address = (form.querySelector('#prof-address')?.value || '').trim();
      setStatusMessage(statusEl, 'Saving...');
      try {
        if (typeof handlers.onSaveProfile === 'function') {
          await handlers.onSaveProfile({ phone, telephone: phone, address });
        }
        setStatusMessage(statusEl, 'Profile updated.');
      } catch (err) {
        console.error('[ProfileSubtab] Save profile failed:', err);
        setStatusMessage(statusEl, 'Failed to save profile.', true);
      }
      return;
    }

    if (form.id === 'portal-unavailable-form') {
      event.preventDefault();
      const dateInput = form.querySelector('#unavail-date');
      const reasonInput = form.querySelector('#unavail-reason');
      const date = (dateInput?.value || '').trim();
      const reason = (reasonInput?.value || '').trim();
      if (!date || date < getTodayIsoNZ()) return;

      try {
        if (typeof handlers.onAddUnavailable === 'function') {
          await handlers.onAddUnavailable({ date, reason });
        }
        if (dateInput) dateInput.value = '';
        if (reasonInput) reasonInput.value = '';
      } catch (err) {
        console.error('[ProfileSubtab] Add unavailable date failed:', err);
      }
      return;
    }

    if (form.id === 'portal-prayer-form') {
      event.preventDefault();
      const inputEl = form.querySelector('#prayer-points-input');
      const statusEl = container.querySelector('#prayer-submit-status');
      const points = (inputEl?.value || '').trim();
      if (!points) return;

      setStatusMessage(statusEl, 'Submitting...');
      try {
        if (typeof handlers.onSubmitPrayer === 'function') {
          await handlers.onSubmitPrayer({
            burden: points,
            points,
            date: getTodayIsoNZ(),
          });
        }
        if (inputEl) inputEl.value = '';
        setStatusMessage(statusEl, 'Prayer request sent to prayer team.');
      } catch (err) {
        console.error('[ProfileSubtab] Submit prayer request failed:', err);
        setStatusMessage(statusEl, 'Failed to send prayer request.', true);
      }
    }
  });

  container.addEventListener('click', async (event) => {
    const enrollBtn = event.target.closest('[data-dj-enroll]');
    if (enrollBtn) {
      const level = enrollBtn.getAttribute('data-dj-enroll');
      if (!level) return;
      enrollBtn.disabled = true;
      const originalText = enrollBtn.textContent;
      enrollBtn.textContent = 'Enrolling...';
      try {
        if (typeof handlers.onEnrollDjClass === 'function') {
          await handlers.onEnrollDjClass(level);
        }
        enrollBtn.textContent = 'Enrolled';
      } catch (err) {
        console.error('[ProfileSubtab] DJ enroll failed:', err);
        enrollBtn.disabled = false;
        enrollBtn.textContent = originalText;
      }
      return;
    }

    const removeBtn = event.target.closest('[data-remove-unavailable]');
    if (removeBtn) {
      const index = Number(removeBtn.getAttribute('data-remove-unavailable'));
      if (Number.isNaN(index)) return;
      try {
        if (typeof handlers.onRemoveUnavailable === 'function') {
          await handlers.onRemoveUnavailable(index);
        }
      } catch (err) {
        console.error('[ProfileSubtab] Remove unavailable failed:', err);
      }
      return;
    }

    const prayedBtn = event.target.closest('[data-mark-prayed]');
    if (prayedBtn) {
      const requestId = prayedBtn.getAttribute('data-mark-prayed');
      if (!requestId) return;
      try {
        if (typeof handlers.onMarkPrayed === 'function') {
          await handlers.onMarkPrayed(requestId);
        }
      } catch (err) {
        console.error('[ProfileSubtab] Mark prayed failed:', err);
      }
    }
  });
}
