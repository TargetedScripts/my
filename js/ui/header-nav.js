/**
 * Nama Script: js/ui/header-nav.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js
 * Tujuan Script: Merapikan header & navigasi utama agar hanya menampilkan 3 item inti (Church Portal, My Portal, dan Sign In / Sign Out).
 */

function switchPrimaryTab(tabName) {
  const targetTab = tabName || "public";
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const isActive = btn.dataset.tab === targetTab;
    btn.classList.toggle("active", isActive);
    btn.classList.toggle("bg-slate-900", isActive);
    btn.classList.toggle("text-white", isActive);
    btn.classList.toggle("text-slate-700", !isActive);
  });

  document.querySelectorAll(".tab-panel").forEach((panel) => {
    const isMatch = panel.id === `panel-${targetTab}`;
    panel.classList.toggle("hidden", !isMatch);
    panel.style.display = isMatch ? "block" : "none";
  });
}

export function enforceThreeTabHeader() {
  const navMyPortal = document.getElementById("nav-my-portal");
  const navContainer = navMyPortal?.parentElement;

  // Sembunyikan tab tambahan di luar Church Portal & My Portal agar header tetap 3 kontrol utama
  if (navContainer) {
    navContainer.querySelectorAll(".tab-btn").forEach((btn) => {
      const tab = btn.dataset.tab;
      if (tab !== "public" && tab !== "myportal") {
        btn.classList.add("hidden");
        btn.style.display = "none";
      } else {
        btn.style.display = "";
      }
    });
  }

  // Pastikan tombol Sign In terlihat saat belum login
  const btnOpenLogin = document.getElementById("btn-open-login");
  const headerUser = document.getElementById("header-user-info");
  const isLoggedIn = headerUser && !headerUser.classList.contains("hidden");
  if (btnOpenLogin && !isLoggedIn) {
    btnOpenLogin.classList.remove("hidden");
  }
}

export function bindThreeTabNavigation() {
  enforceThreeTabHeader();

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const tab = btn.dataset.tab;
    if (tab !== "public" && tab !== "myportal") return;
    if (btn.dataset.threeTabBound === "1") return;
    btn.dataset.threeTabBound = "1";
    btn.addEventListener("click", () => {
      switchPrimaryTab(tab);
      enforceThreeTabHeader();
    });
  });
}

export { switchPrimaryTab };
