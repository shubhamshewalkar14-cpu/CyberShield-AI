# Asset licenses and provenance

This file records only evidence present in this repository and its reachable Git history. Presence in Git is not proof of ownership or a redistribution license.

## Original replacement artwork

| Asset | Repository evidence | Runtime use | Release status |
| --- | --- | --- | --- |
| `public/station.webp` | Replaced after rights could not be established for the historical binary introduced in commit `3cfdbf5`. New image is rendered locally from `artwork/station-original.svg` by `artwork/render-artwork.mjs` using the repository’s `sharp` dependency. Source is authored vector geometry; no external image, texture, or photo is read. Output is 1672×941 WebP, optimized quality 87, 24,670 bytes. | Landing background via `src/product/product.css`; Northwatch background in the original concept prototype via `src/styles.css`; Northwatch projected scenery / WebGL fallback through `src/plates.ts` and `src/Scene.tsx`. | **Original project-generated artwork. No third-party license or attribution is incorporated. No separate root project license is present; redistribution terms for the project as a whole must be selected by its owner.** |
| `public/aisle.webp` | Replaced after rights could not be established for the historical binary introduced in commit `3cfdbf5`. New image is rendered locally from `artwork/aisle-original.svg` by `artwork/render-artwork.mjs` using `sharp`. Source is authored vector geometry; no external image, texture, or photo is read. Output is 1672×941 WebP, optimized quality 87, 39,890 bytes. | Deep Vault original concept prototype background in `src/styles.css`; photo-projected scenery and fallback in `src/plates.ts` / `src/Scene.tsx`. It remains available in the prototype and fallback paths. | **Original project-generated artwork. No third-party license or attribution is incorporated. No separate root project license is present; redistribution terms for the project as a whole must be selected by its owner.** |

The original developer workspace history still contains the previous unverified binaries and screenshots made from them. That history was not rewritten or deleted. The separately prepared sanitized distribution repository starts from the replacement artwork and excludes legacy captures; it does not carry those historical blobs. Do not publish the original workspace history. Screenshots containing the previous backgrounds must not be placed in a public distribution snapshot.

## Other assets and notices

- The five bundled font families (Archivo Black, Barlow Condensed, Bodoni Moda, IBM Plex Mono, Space Grotesk) are installed from the `@fontsource` packages. Their package metadata declares `OFL-1.1`; corresponding license texts are retained in `public/licenses/`. Preserve the notices with redistributed font files.
- The SVG favicon in `public/favicon.svg` is a locally authored simple shield/check vector in this project; it has no external asset dependency.
- Northwatch, Deep Vault, Trace Lab, their textures/effects, and rain are procedural application code. No third-party 3D model or downloaded audio asset is listed in the project.
- `screenshots/` contains project captures and concept captures. The captures are not independent licenses for any underlying image; rights to images visible inside them follow the source asset.
- Runtime package license declarations for the current lockfile’s primary frameworks: React, React DOM, Three.js, React Three Fiber, and Vite declare MIT; TypeScript declares Apache-2.0. Review and preserve each distributed package’s own notice when producing a formal third-party notices/SBOM bundle. This summary is not a full transitive dependency license audit.

## Required next steps before public release

1. Keep previous image-bearing files out of the sanitized distribution repository; do not push the original workspace history containing the unverified binaries.
2. Review the original-art replacements in the actual landing and Deep Vault fallback/prototype renders. Screenshots and test evidence must be regenerated from the replacements.
3. Choose and add an explicit project-wide license before public source redistribution. The artwork files themselves have no separate third-party restriction identified by this record.
