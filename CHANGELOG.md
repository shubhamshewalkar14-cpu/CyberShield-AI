# Changelog

## v1.0.1 — 2026-12-30

### Deep Vault

- Increased modeled server-hall camera follow response from 7/s to 12/s for quicker settling.
- Increased drag orbit and pitch sensitivity, and wheel zoom response, while retaining existing camera bounds and demand rendering.
- No geometry, lighting, mission logic, or other environment behavior changed.

### Verification

- Full `npm.cmd test` passed, including production builds, unit tests, bundle checks, product/accessibility/responsive/offline/fallback journeys, prototype controls/captures, and Firefox/WebKit smoke tests.
- `THREE.Clock` deprecation warnings remain; WebKit checks do not certify Safari compatibility.
- No GPU throughput benchmark was performed.

## v1.0.0

- Initial sanitized release candidate with locally authored replacement backgrounds, project MIT license, retained third-party font notices, static Vercel configuration, and existing cybersecurity training environments and missions.
