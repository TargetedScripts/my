/**
 * Nama Script: js/ui/portal-sections.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js; menyuplai wadah DOM untuk Church Portal dan My Portal
 * Tujuan Script: Merender kerangka bagian Church Portal dan My Portal (beserta sub-tab Departments & Service Roles, Curriculum, dan Media & Services).
 */

let isPortalSectionsMounted = false;

function buildPublicSectionHtml() {
  return `
    <section id="panel-public" class="tab-panel space-y-5">
      <div class="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-2xl shadow-md grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div class="space-y-2">
          <span class="inline-block text-[10px] uppercase tracking-widest px-2.5 py-1 bg-amber-500 text-slate-950 font-extrabold rounded-full">
            IFGF PALMERSTON NORTH
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">THE MONTHLY COMPASS</h2>
          <p class="text-xs sm:text-sm text-slate-300">Sunday Celebration 4:30 PM • Palmerston North, New Zealand</p>
        </div>
        <div id="public-monthly-banner" class="bg-white/10 backdrop-blur p-4 rounded-xl border border-white/10">
          <p class="text-xs text-slate-300">Loading monthly theme...</p>
        </div>
      </div>

      <div id="public-compass-detail"></div>

      <div id="public-dj-classes-section" class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <p class="text-xs text-slate-500">Loading Discipleship Journey (DJ) classes...</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="lg:col-span-2 space-y-3">
          <h3 class="font-bold text-sm uppercase tracking-wider text-slate-700">Monthly Journey Pathway</h3>
          <div id="public-upcoming-services" class="space-y-3"></div>
        </div>
        <div class="space-y-5">
          <div class="space-y-3">
            <h3 class="font-bold text-sm uppercase tracking-wider text-slate-700">Daily Reflections</h3>
            <div id="public-devotions-list" class="space-y-3"></div>
          </div>
          <div class="space-y-3">
            <h3 class="font-bold text-sm uppercase tracking-wider text-slate-700">Media &amp; Sermons</h3>
            <div id="public-media-list" class="space-y-2.5"></div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function buildMyPortalSectionHtml() {
  return `
    <section id="panel-myportal" class="tab-panel hidden space-y-4">
      <div class="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-2">
        <button type="button" class="myportal-subtab bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold" data-myportal-subtab="profile">My Profile &amp; Duties</button>
        <button type="button" id="subtab-btn-dept-roles" class="myportal-subtab hidden bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold" data-myportal-subtab="dept-roles">Departments &amp; Service Roles</button>
        <button type="button" id="subtab-btn-curriculum" class="myportal-subtab hidden bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold" data-myportal-subtab="curriculum">Curriculum</button>
        <button type="button" id="subtab-btn-media-services" class="myportal-subtab hidden bg-slate-100 text-slate-700 hover:bg-slate-200 px-3.5 py-2 rounded-lg text-xs font-semibold" data-myportal-subtab="media-services">Media &amp; Services</button>
      </div>

      <div id="myportal-subpanel-profile" class="myportal-subpanel space-y-4">
        <div id="member-unregistered-notice" class="hidden bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-900">
          Your account is signed in, but not yet linked to a disciple profile. Please contact an IFGF Palmy coordinator to link your email address.
        </div>

        <div id="member-selfservice-body" class="space-y-4">
          <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <h2 id="my-profile-name" class="font-bold text-lg text-slate-900"></h2>
            <p id="my-profile-meta" class="text-xs text-slate-500 mt-0.5"></p>
          </div>

          <div id="my-portal-dj-teaching-panel" class="space-y-3"></div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div class="lg:col-span-2 space-y-3">
              <h3 class="font-bold text-sm text-slate-900">My Upcoming Ministry Duties</h3>
              <div id="my-duties-list" class="space-y-2.5"></div>
            </div>

            <div class="space-y-4">
              <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h3 class="font-bold text-sm text-slate-900">My Unavailable Dates</h3>
                <form id="form-my-blockout" class="space-y-2 text-xs">
                  <div class="grid grid-cols-2 gap-2">
                    <div>
                      <label class="font-semibold text-slate-600">From Date *</label>
                      <input type="date" id="my-blockout-from" required class="w-full px-2.5 py-2 border border-slate-300 rounded-lg mt-0.5" />
                    </div>
                    <div>
                      <label class="font-semibold text-slate-600">To Date *</label>
                      <input type="date" id="my-blockout-to" required class="w-full px-2.5 py-2 border border-slate-300 rounded-lg mt-0.5" />
                    </div>
                  </div>
                  <input type="text" id="my-blockout-reason" placeholder="Reason (e.g., Shift work / Away)" class="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                  <button type="submit" class="w-full bg-slate-900 text-white font-semibold py-2 rounded-lg">Mark Unavailable</button>
                </form>
                <div id="my-blockouts-list" class="space-y-1.5 pt-1"></div>
              </div>

              <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h3 class="font-bold text-sm text-slate-900">Update My Contact &amp; Interests</h3>
                <form id="form-my-profile" class="space-y-2 text-xs">
                  <div>
                    <label class="font-semibold text-slate-600">WhatsApp / Phone</label>
                    <input type="text" id="my-phone-input" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-0.5" />
                  </div>
                  <div>
                    <label class="font-semibold text-slate-600">Palmerston North Address</label>
                    <input type="text" id="my-address-input" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-0.5" />
                  </div>
                  <div>
                    <label class="font-semibold text-slate-600 block mb-1.5">Ministry Interests</label>
                    <div id="my-interests-checklist" class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto p-2.5 bg-slate-50 border border-slate-300 rounded-lg">
                      <p class="text-slate-400 text-[11px]">Loading ministry roles...</p>
                    </div>
                  </div>
                  <button type="submit" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 rounded-lg">Save Changes</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="myportal-subpanel-dept-roles" class="myportal-subpanel hidden space-y-4">
        <div id="dept-roles-mount" class="space-y-4"></div>
      </div>

      <div id="myportal-subpanel-curriculum" class="myportal-subpanel hidden space-y-4">
        <div id="curriculum-mount" class="space-y-4"></div>
      </div>

      <div id="myportal-subpanel-media-services" class="myportal-subpanel hidden space-y-4">
        <div id="media-services-mount" class="space-y-4"></div>
      </div>
    </section>
  `;
}

/**
 * Menyisipkan bagian Church Portal dan My Portal ke dalam container mount secara idempoten.
 */
export function mountPortalSections(mountId = "portal-panels-mount") {
  const mountEl = document.getElementById(mountId);
  if (!mountEl) {
    console.warn(`[portal-sections] Mount container "#${mountId}" not found.`);
    return false;
  }

  if (isPortalSectionsMounted && mountEl.querySelector("#panel-public") && mountEl.querySelector("#panel-myportal")) {
    return true;
  }

  try {
    const wrapper = document.createElement("div");
    wrapper.className = "space-y-4";
    wrapper.innerHTML = `${buildPublicSectionHtml()}${buildMyPortalSectionHtml()}`;
    mountEl.appendChild(wrapper);
    isPortalSectionsMounted = true;
    return true;
  } catch (err) {
    console.error("[portal-sections] Failed to mount portal sections:", err);
    return false;
  }
}
