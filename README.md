# SWARMBORN

An original browser insect arena and collection game.

## Original source

- Owner-uploaded file: `SWARMBORN.html` (152334 bytes).
- Immutable baseline commit: `8101dfc18afc505171a86b0afca7475c32529045`.
- Git blob: `8277802846ce3f443980575b126e5b2966b2d1cf`.
- SHA-256: `2c18e6dd47ef8b247fc618198bc4eb5fe4485fc74d16820795963282bd4bc098`.

The game is HTML, CSS and JavaScript with Three.js r128 (externally loaded), WebGL, procedural SVG fallback, WebAudio and localStorage. It is not currently a Godot project, APK or installed PWA.

## Run

Open SWARMBORN.html in a supported browser. An HTTP origin is recommended for predictable storage. Three.js and Google Fonts require network access in the original version; the game can fall back to SVG if 3D is unavailable.

## Tests

With Node.js available, run `node tests/logic-tests.cjs`. No package installation is needed.

Baseline evidence (30 November 2026 Perth): 3 JavaScript syntax checks, 12 game-logic tests including 81 seeded combat matchups, and 14 in-memory Chromium 144 interaction checks at 412 x 760 with external requests blocked. Tutorial victory and local VS handoff observed. These checks do not prove 3D, persistent-origin storage, physical phone acceptance, Xbox controller or release readiness.

See [the S.I.R.E. completion plan](docs/SIRE_COMPLETION_AND_BUILD_LAWS.md). Release: HOLD. No deployment or active runner connection is claimed.
