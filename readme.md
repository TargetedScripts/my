# MyIFGFPalmy — Modular Church Portal (`TargetedScripts/my`)

Modular web portal for **IFGF Palmerston North**, connected to Firebase project `myifgfpalmy` (`Pacific/Auckland` timezone, `dd/mm/yyyy` display dates, and `NZD` currency).

## Architecture & Engineering Standards

* **Max 200 Active Lines Rule:** Every code, markup, and style file stays at or below 200 active lines (excluding the top Indonesian header comment block).
* **Startup Order:** `Auth -> State -> Fetch Data -> Render UI` orchestrated idempotently from `js/main.js` without circular dependencies.
* **Layered Structure:**
  * `index.html` & `manifest.json`: Thin HTML shell and web app manifest.
  * `css/app.css`: Base styles for shell, navigation, auth panel, views, and alerts.
  * `js/config/firebase-config.js`: Firebase app, Auth, and Firestore initialization for `myifgfpalmy`.
  * `js/state/store.js`: Centralized application state store with subscribe/update helpers.
  * `js/utils/format-utils.js`: Shared helpers for `dd/mm/yyyy` (`Pacific/Auckland`), `NZD` formatting, and text sanitization.
  * `js/services/*`: External I/O only (`auth-service.js`, `disciples-service.js`, `roster-service.js`, `content-service.js`) with no direct DOM manipulation.
  * `js/ui/*`: DOM rendering and role-based UI (`auth-panel.js`, `portal-shell.js`, `disciples-view.js`, `roster-member-cards.js`, `roster-view.js`, `content-view.js`) with no direct database queries.
  * `js/main.js`: Single entry point wiring state, auth lifecycle, data fetching, and UI rendering.

## Firebase & Custom Domain Notes

1. **Authorized Domains:** Ensure `localhost`, `targetedscripts.github.io`, `myifgfpalmy.ifgfpalmy.org`, and `my.ifgfpalmy.org` are registered in Firebase Authentication settings.
2. **Firestore & Storage Rules:** Internal collections require an authenticated session (`request.auth != null`) and follow soft-delete conventions where required; Storage access on `myifgfpalmy.firebasestorage.app` should match authentication and role policies.
3. **Custom Domain (`my.ifgfpalmy.org`):** When ready to cut over custom domain routing on GitHub Pages, configure DNS records and add a root `CNAME` file containing `my.ifgfpalmy.org`.
