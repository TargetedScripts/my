/*
 * Nama Script: portal-subtab-profile.js
 * File Terkoneksi / Dipakai: js/portal/portal-my-subtabs.js, js/portal/portal-subtab-profile-events.js, js/db-portal.js, js/db-dj-class.js
 * Tujuan Script: Merender tampilan sub-tab Profile di My Portal meliputi detail profil pribadi, kelas DJ yang dibuka, tanggal unavailable, tugas hari Minggu, serta prayer request dan daftar doa untuk role prayer.
 */

const NZ_TZ = 'Pacific/Auckland';

function formatDateNZ(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: NZ_TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.day}/${map.month}/${map.year}`;
}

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

function isSundayNZ(isoDate) {
  const d = new Date(`${isoDate}T12:00:00+12:00`);
  if (Number.isNaN(d.getTime())) return false;
  const weekday = new Intl.DateTimeFormat('en-NZ', {
    timeZone: NZ_TZ,
    weekday: 'short',
  }).format(d);
  return weekday === 'Sun';
}

function hasGraduatedDjLevel(member = {}, levelKey = '') {
  const key = String(levelKey || '').toLowerCase();
  const progress = member.dj_progress || member.djProgress || {};
  const entry = progress[key];
  if (typeof entry === 'string') {
    return ['completed', 'graduated', 'passed', 'done'].includes(entry.toLowerCase());
  }
  return Boolean(entry && (entry.completed || entry.graduated || entry.status === 'completed'));
}

function renderProfileSection(member = {}) {
  const address = member.address || '';
  const phone = member.phone || member.telephone || '';
  const fullName = member.fullName || member.name || 'Member';
  return `
    <section class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h3 class="text-base font-semibold text-slate-800">Personal Profile</h3>
          <p class="text-xs text-slate-500">Update your personal contact details for ${fullName}.</p>
        </div>
        <span id="profile-save-status" class="text-xs text-emerald-600 font-medium"></span>
      </div>
      <form id="portal-profile-form" class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1" for="prof-phone">Telephone</label>
          <input id="prof-phone" name="phone" type="tel" value="${phone}" placeholder="+64 ..."
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800" />
        </div>
        <div>
          <label class="block text-xs font-medium text-slate-700 mb-1" for="prof-address">Address</label>
          <input id="prof-address" name="address" type="text" value="${address}" placeholder="Street, suburb, city"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800" />
        </div>
        <div class="md:col-span-2 flex justify-end">
          <button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800">
            Save Profile
          </button>
        </div>
      </form>
    </section>
  `;
}

function renderOpenDjClassBox(member = {}, openDjClass = null) {
  if (!openDjClass || !openDjClass.level) return '';
  const levelKey = String(openDjClass.level).toLowerCase();
  const graduated = hasGraduatedDjLevel(member, levelKey);
  const title = openDjClass.title || `${levelKey.toUpperCase()} Class`;
  const scheduleInfo = openDjClass.scheduleLabel || openDjClass.startDate || 'Open for enrollment';
  return `
    <section class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span class="inline-block text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-amber-100 text-amber-800">
            Open DJ Class
          </span>
          <h3 class="text-base font-semibold text-slate-800 mt-1">${title}</h3>
          <p class="text-xs text-slate-500">${scheduleInfo}</p>
        </div>
        <div>
          ${
            graduated
              ? '<span class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-100 text-emerald-800">Completed</span>'
              : `<button type="button" data-dj-enroll="${levelKey}"
                  class="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700">
                  Enroll Class
                </button>`
          }
        </div>
      </div>
    </section>
  `;
}

function renderUnavailableDatesBox(member = {}, servesInMinistry = false) {
  if (!servesInMinistry) return '';
  const todayIso = getTodayIsoNZ();
  const list = Array.isArray(member.unavailableDates) ? member.unavailableDates : [];
  const itemsHtml = list.length
    ? list
        .map(
          (item, idx) => `
          <li class="flex items-center justify-between py-1.5 px-3 rounded-lg bg-slate-50 text-xs">
            <span><strong>${formatDateNZ(item.date)}</strong>${item.reason ? ` — ${item.reason}` : ''}</span>
            <button type="button" data-remove-unavailable="${idx}" class="text-rose-600 hover:underline">Remove</button>
          </li>`
        )
        .join('')
    : '<p class="text-xs text-slate-400">No unavailable dates recorded yet.</p>';

  return `
    <section class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <h3 class="text-base font-semibold text-slate-800 mb-3">My Unavailable Dates</h3>
      <form id="portal-unavailable-form" class="flex flex-wrap gap-2 mb-3">
        <input id="unavail-date" type="date" min="${todayIso}" required
          class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800" />
        <input id="unavail-reason" type="text" placeholder="Reason (optional)"
          class="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800" />
        <button type="submit" class="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-sm font-medium">Add</button>
      </form>
      <ul class="space-y-1.5">${itemsHtml}</ul>
    </section>
  `;
}

function renderSundayDutiesBox(servesInMinistry = false, duties = []) {
  const todayIso = getTodayIsoNZ();
  const sundayDuties = servesInMinistry
    ? (duties || []).filter((d) => d && d.date && d.date >= todayIso && isSundayNZ(d.date))
    : [];
  if (!sundayDuties.length) return '';

  return `
    <section class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <h3 class="text-base font-semibold text-slate-800 mb-3">Upcoming Sunday Duties</h3>
      <div class="space-y-2">
        ${sundayDuties
          .map(
            (d) => `
          <div class="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2 text-sm">
            <div>
              <p class="font-medium text-slate-800">${d.role || d.service || 'Ministry Duty'}</p>
              <p class="text-xs text-slate-500">${d.department || ''}</p>
            </div>
            <span class="text-xs font-semibold text-slate-700">${formatDateNZ(d.date)}</span>
          </div>`
          )
          .join('')}
      </div>
    </section>
  `;
}

function renderPrayerBox(member = {}, prayerRequests = []) {
  const roles = Array.isArray(member.roles) ? member.roles.map((r) => String(r).toLowerCase()) : [];
  const isPrayerRole = roles.includes('prayer') || String(member.role || '').toLowerCase() === 'prayer';

  const intercessorHtml = isPrayerRole
    ? `
      <div class="mt-5 pt-4 border-t border-slate-200">
        <h4 class="text-sm font-semibold text-slate-800 mb-2">Prayer Requests to Pray For</h4>
        ${
          prayerRequests.length
            ? `<div class="space-y-2">
                ${prayerRequests
                  .map(
                    (req) => `
                  <div class="rounded-lg bg-amber-50/70 border border-amber-200/70 p-3 text-xs">
                    <div class="flex items-center justify-between font-semibold text-slate-800">
                      <span>${req.requesterName || 'Member'}</span>
                      <span>${formatDateNZ(req.createdAt || req.date || new Date())}</span>
                    </div>
                    <p class="text-slate-700 mt-1">${req.burden || req.points || req.request || ''}</p>
                  </div>`
                  )
                  .join('')}
              </div>`
            : '<p class="text-xs text-slate-400">No active prayer requests right now.</p>'
        }
      </div>`
    : '';

  return `
    <section class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <h3 class="text-base font-semibold text-slate-800 mb-1">Prayer Request</h3>
      <p class="text-xs text-slate-500 mb-3">Share your burden and prayer points with our prayer team.</p>
      <form id="portal-prayer-form" class="space-y-3">
        <textarea id="prayer-points-input" rows="3" required placeholder="Write your burden or prayer points..."
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"></textarea>
        <div class="flex items-center justify-between">
          <span id="prayer-submit-status" class="text-xs text-emerald-600 font-medium"></span>
          <button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800">
            Submit Prayer Request
          </button>
        </div>
      </form>
      ${intercessorHtml}
    </section>
  `;
}

export function renderProfileSubtab(container, state = {}) {
  if (!container) return;
  const member = state.member || {};
  const servesInMinistry = Boolean(
    state.servesInMinistry ??
      (Array.isArray(member.departments) && member.departments.length > 0) ??
      (Array.isArray(member.ministries) && member.ministries.length > 0)
  );

  container.innerHTML = `
    <div id="myportal-profile-view" class="space-y-4">
      ${renderProfileSection(member)}
      ${renderOpenDjClassBox(member, state.openDjClass)}
      ${renderUnavailableDatesBox(member, servesInMinistry)}
      ${renderSundayDutiesBox(servesInMinistry, state.upcomingDuties)}
      ${renderPrayerBox(member, state.prayerRequests)}
    </div>
  `;
}
