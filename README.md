# CyberShield AI

Release notes: [`CHANGELOG.md`](./CHANGELOG.md). Current release: **v1.0.1**.

**Live production site:** [https://cybershield-ai-kappa.vercel.app](https://cybershield-ai-kappa.vercel.app)

**Staging preview:** [https://cybershield-7u7tbtby3-shubham-projects7.vercel.app](https://cybershield-7u7tbtby3-shubham-projects7.vercel.app)

**Northwatch** is the primary visual direction: a cinematic, industrial security headquarters with an open-wall 3D operations floor. **Deep Vault** and **Trace Lab** are specialized facilities in the same world for network defense and digital forensics. This is a browser-only training simulator using deterministic synthetic data; it does not contact real targets, collect real passwords, execute files, or change real systems.

## Run locally

Requires Node.js 22 or newer and npm.

```powershell
npm.cmd install
npm.cmd run dev
```

Open <http://127.0.0.1:5174/>. The server binds to loopback only. The production build is served locally with:

```powershell
npm.cmd run build
npm.cmd run preview
```

Then open <http://127.0.0.1:4174/>. The concept comparison remains available at `/review.html`; individual concept prototypes are served from `/prototypes.html`. No deployment or publishing step is configured.

## Simulations

| Mission | Environment | Skills exercised |
| --- | --- | --- |
| **M01 — The Suspicious Email** | Northwatch | Synthetic phishing evidence, explainable SIEM correlation, proportionate message containment and a bounded incident report. |
| **M02 — Traffic After Hours** | Deep Vault | Synthetic traffic analysis, a narrow source/destination/protocol/port firewall rule, and preservation of trusted internal traffic. |
| **M03 — Digital Footprints** | Trace Lab | Read-only exhibit handling, a matching synthetic SHA-256 manifest, timeline analysis and chain of custody. |
| **M04 — Identity Under Pressure** | Northwatch | MFA fatigue investigation, session scoping, phishing-resistant MFA and password-manager guidance without handling a password. |

Each mission has evidence records, rule-explained SIEM events, objectives, up to three scored hints, defensive actions, report conclusions, optional local analyst notes, readiness checks and an after-action debrief. Missions unlock in sequence. A six-lesson Academy covers phishing, passwords, firewalls, SIEM reasoning, evidence handling and segmentation.

## Controls and data

- Navigate the connected facilities using the top navigation or bottom environment dock. World hotspots open linked evidence and system panels.
- Settings expose local sound-effect mute, reduced motion and three 3D quality levels. The generated short cues use the Web Audio API; there is no background soundtrack or downloaded audio.
- If WebGL is missing or a graphics context is lost, a labelled 2D facility diagram keeps the investigation workflows usable.
- Mission progress, completion, scoring and optional report notes are stored in this browser's `localStorage`. Nothing syncs to a server. Use the browser's site-data controls to remove it.
- Addresses in the network exercise are reserved documentation/test ranges. All names, message contents, events, hashes and policies are fictional.

## Quality checks

```powershell
npm.cmd test
```

The suite builds the local multi-page product and concept gallery, checks bundle boundaries, runs mission-engine tests, performs desktop/mobile Playwright journeys for all four missions, runs axe WCAG 2.1 A/AA checks across key app screens, checks the no-WebGL fallback and absence of external requests, then reruns the preserved prototype controls and refreshes their captures.

To target a different already-running local server, set `BASE_URL` for the command, for example:

```powershell
$env:BASE_URL = "http://127.0.0.1:5174/"
npm.cmd test
```

Implementation details and verified limitations are in [ARCHITECTURE.md](./ARCHITECTURE.md) and [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md). Current entry and concept captures are in [screenshots/](./screenshots/).

## Original design concepts

The pre-approval prototypes remain interactive at `/review.html`; B and C also remain specialized production environments, not discarded options.

| Direction | Entry | Workspace |
| --- | --- | --- |
| **A — Northwatch** | [Desktop](./screenshots/a-entry.jpg) · [Phone](./screenshots/a-phone-entry.jpg) | [Desktop](./screenshots/a-work.jpg) · [Phone](./screenshots/a-phone-work.jpg) |
| **B — Deep Vault** | [Desktop](./screenshots/b-entry.jpg) · [Phone](./screenshots/b-phone-entry.jpg) | [Desktop](./screenshots/b-work.jpg) · [Phone](./screenshots/b-phone-work.jpg) |
| **C — Trace Lab** | [Desktop](./screenshots/c-entry.jpg) · [Phone](./screenshots/c-phone-entry.jpg) | [Desktop](./screenshots/c-work.jpg) · [Phone](./screenshots/c-phone-work.jpg) |
# Production-readiness audit status (2026-12-30)

`npm.cmd test` is the complete local verification command (production/typecheck builds, unit, bundle, product, accessibility, responsive/offline/fallback and prototype checks). The product is a static, client-only synthetic training simulator. The 3D runtime is lazy-loaded and a 2D fallback is available when WebGL is unavailable.

The latest audit found zero npm dependency advisories. Seven independent Playwright Chromium contexts verified actual viewport sizes from 360×800 through 1920×1080, Trace Lab canvas readiness, no document horizontal overflow, and in-bounds visible hotspot controls. Screenshots are under `screenshots/production-audit-*.png`. WebGL fallback and user journeys are exercised by the regular suite.

Known release caveats: the browser test matrix is Chromium-only; no physical low-end GPU benchmark or independent screen-reader review was performed; Three.js/R3F emits a `THREE.Clock` deprecation warning; `index.html` now has a locally authored SVG favicon and Open Graph title/description/image tags; Open Graph presentation has not been validated against external social crawlers. No deployment has occurred.

## Facility environments

- **Northwatch:** the headquarters and incident-command environment for the phishing and identity missions.
- **Deep Vault:** a procedural server aisle for the contained traffic/SIEM exercise.
- **Trace Lab:** a layered forensic drive exhibit for read-only evidence, manifest and custody inspection.
- **Academy:** six short lessons on phishing, passwords, firewalls, SIEM reasoning, evidence handling and segmentation.

All mission targets and evidence are synthetic. The app makes no backend/API calls, performs no scanning, and does not collect passwords or execute artifacts.

## Technology and architecture

React 19 + TypeScript 7 + Vite 8, Three.js and React Three Fiber. Mission state is deterministic and stored locally in `localStorage`; there is no server, database or environment-variable configuration. The 3D scene is lazy-loaded, with a labelled 2D fallback when WebGL is unavailable. `npm.cmd run build` emits static files to `dist/`; `npm.cmd run preview` serves that build locally.

## Staging on Vercel

The project is static and needs only the Vite build output. The checked-in `vercel.json` adds security response headers; no routes or serverless functions are required. No environment variables are needed.

1. Import the repository into a Vercel project (personal/non-commercial use is required for Hobby).
2. Set **Build Command** to `npm run build` and **Output Directory** to `dist` (Install Command may remain the platform default).
3. Deploy a preview with the Vercel CLI using `npx vercel`; do not use `--prod` for staging.
4. Verify `/`, `/review.html`, `/prototypes.html`, assets, headers, missions, WebGL fallback, reduced motion, and the viewport matrix before any production promotion.

No Vercel deployment was performed. Hobby is listed at $0/month, subject to personal/non-commercial eligibility and shared usage limits; see [Vercel Hobby plan and limits](https://vercel.com/docs/plans/hobby) and [Vercel pricing](https://vercel.com/pricing). No paid service is introduced by this app.

## Screenshots

- [Current cinematic entry, desktop](./screenshots/product-entry.png)
- [Current cinematic entry, mobile](./screenshots/product-mobile-entry.png)
- Northwatch concept: [desktop](./screenshots/a-entry.jpg) / [phone](./screenshots/a-phone-entry.jpg)
- Deep Vault concept: [desktop](./screenshots/b-entry.jpg) / [phone](./screenshots/b-phone-entry.jpg)
- Trace Lab concept: [desktop](./screenshots/c-entry.jpg) / [phone](./screenshots/c-phone-entry.jpg)

## Asset licensing

Project-authored code and artwork that the copyright holder has rights to license are offered under the MIT License in [`LICENSE`](./LICENSE). This project license does not replace or override third-party licenses or notices. The `@fontsource` font files retain their SIL Open Font License 1.1 notices in `public/licenses/`; review those terms independently. The facility scenes, replacement backgrounds and weather are locally authored/procedural; no third-party 3D or downloaded audio asset is included. Current `station.webp` and `aisle.webp` are rendered from the repository’s original SVG sources under `artwork/`. See [ASSET_LICENSES.md](./ASSET_LICENSES.md) for provenance and third-party terms.
