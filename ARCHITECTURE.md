# Application architecture

## Product shell and environments

- `index.html` starts the product. `src/main.tsx` mounts the React shell in `src/product/App.tsx`.
- `App.tsx` owns navigation, local preferences, the active mission and workflow panels. A shared Northwatch visual language is adapted with environment-specific surface colors and 3D rooms: Northwatch (A), Deep Vault (B), and Trace Lab (C).
- `Scene.tsx` owns the Three.js / React Three Fiber canvas and reuses the three original procedural scene systems. Scenes render on demand; the renderer updates during active camera interpolation rather than keeping an idle animation loop. The world geometry is disposed on scene changes.
- Product navigation and forms remain DOM controls above the visual environment. The no-WebGL and lost-context path exposes a labelled SVG floor-plan and buttons into the same mission panels.

## Simulation model

`src/engine.ts` holds immutable mission definitions and the pure state reducer. Four deterministic missions provide synthetic evidence, SIEM rules, explanations, correct and incorrect findings, proportionate defensive actions and hints. Progression is prerequisite-based; submission checks the case file and each mission's required response, including the exact simulated M02 firewall rule. Scoring rewards evidence, alert review, grounded findings and required controls, and subtracts hint/high-impact action costs.

The engine does not open sockets, scan, resolve, or connect to any address. The M02 network artifacts use documentation-only IP space. The M03 digest is fixed synthetic training data, not a digest obtained from an actual exhibit. M04 never displays or collects secret values. Reports and analyst notes are local browser state only.

## Preferences, privacy and audio

- Simulation state is saved under `cybershield-simulation-v1`; reduced-motion, render-quality and mute settings are separate local preferences.
- State loading validates the seed and required arrays, applies a small migration for earlier mission records without notes, and otherwise starts from the initial state.
- All content and 3D scene data are bundled locally. The browser journey test records requests and fails on a non-local application request.
- Short interaction cues are generated locally with Web Audio oscillators. They are optional, muted by default only if the user previously chose mute, and there is no background audio or external media.

## Loading and performance strategy

- The cinematic entry does not import the 3D scene. `React.lazy` loads `Scene.tsx` only after opening a facility.
- The build runs two isolated Vite passes: the product first, then the retained prototype/gallery pages. This prevents the static concept launcher from promoting 3D libraries into the product's entry graph. Rolldown groups the Three.js and React Three Fiber modules with `includeDependenciesRecursively: false` and strict execution order so those chunks stay behind the product's lazy scene import; the build is set up so every emitted JS chunk remains under the 500 KiB warning threshold.
- Device quality controls cap device-pixel ratio at 1.0 (low), 1.35 (balanced), or 1.7 (high); low quality also disables the Northwatch shadow pass. Small/mobile layouts default to low quality.
- The renderer uses demand-driven frames, modest geometry/material systems and no remote textures. A WebGL initialization failure or lost context selects the 2D map path.

The successful local build numbers are recorded in [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md); they are transfer/build-size observations, not a universal FPS or GPU benchmark.

## Verification coverage

`src/engine.test.ts` checks reducer transitions, sequential unlocks, invalid/duplicate evidence, exact firewall scope, score costs, notes limits and reset behavior. `tests/product.mjs` exercises each complete mission, report/debrief flows, the Academy, sound and render settings, responsive overflow, axe audits and the 2D fallback. `tests/controls.mjs` and `tests/review.mjs` preserve and exercise the original prototypes. `tests/bundle.mjs` inspects emitted chunk sizes, HTML entries and static review captures.

## Explicit boundaries

This is a client-only training app. It does not authenticate analysts, synchronize progress, attach external files, export formal case packages, run real-time monitoring, or integrate a real SIEM/firewall/identity provider. The 3D scenes illustrate environments rather than exposing a live interactive network topology. Browser and WebGL coverage is Chromium/Playwright in the supplied workstation environment; cross-browser GPU behavior remains unverified.
