# SWARMBORN

<!-- SIRE-FLEET-STATUS:BEGIN -->
## Current status (5 Dec 2026)

_This section is generated from the repository and from a cloud capture run. It replaces older status text and is not a release certificate._

| Item | Status |
|---|---|
| Latest commit on `main` | `8101dfc` (2026-11-29): Preserve original owner-supplied SWARMBORN game baseline |
| Stack | Standalone HTML game `SWARMBORN.html` (inline game and UI scripts; loads three.js r128 and Google Fonts from CDNs; no build step). This is the preserved owner baseline on `main` |
| Open pull requests | 8. Newest: #8 2026-12-02 SWARMBORN: Quick Duel in the Amber Pit (Scorpion vs Spider, |
| Newer work | Some of the latest work may still be in open pull requests, not yet on this branch. |
| Capture source | PR #8 head `a2b6dcdd8ee148393cdbebc11798303e7816b4f8` (newer Quick Duel work, not yet on `main`). The `main` baseline `SWARMBORN.html` was **not** captured in this run |
| Cloud capture | `swarmborn`: Chromium phone-size (412×915) walkthrough 20 s + 4 screenshots; page errors 0, console errors 1 (`net::ERR_TUNNEL_CONNECTION_FAILED`: one outside resource, the three.js CDN or Google Fonts, did not load through the cloud sandbox proxy; the log does not record which) |
| Evidence files | Owner's private Google Drive folder *S.I.R.E. Fleet Evidence 2026-12-05*; SHA-256 hashes listed in the manifest there |
| Real-phone test (Android 17) | NOT RUN: still needs the owner's phone |
| Release | HOLD |
<!-- SIRE-FLEET-STATUS:END -->


**Insect arena.** Raise bugs, evolve them, splice hybrids in the lab and fight in the arena. Fights take under a minute.

<p align="center"><img src="docs/screenshot.png" alt="SWARMBORN start screen: keeper name, choice of Scorpion, Spider or Beetle, and the type rule" width="320"></p>

## Play

SWARMBORN is one self-contained file, [`SWARMBORN.html`](SWARMBORN.html). There's nothing to install or build.

- **Phone or desktop:** open `SWARMBORN.html` in a modern browser. The layout is made for phones.
- **Offline:** everything works offline in 2D. With internet access, the game downloads three.js r128 from cdnjs and switches to a 3D terrarium arena if the device supports WebGL. The in-game settings let you choose 3D, Low or 2D.
- **Saves:** progress is kept in the browser's `localStorage`, so it stays on that device and in that browser.

## How it plays

- **Pick a first bug:** Scorpion (Venom), Spider (Swarm) or Beetle (Armor), then play the tutorial fight.
- **Type loop:** Venom beats Swarm, Swarm beats Armor, Armor beats Venom. Super-effective hits deal 1.2× and resisted hits 0.85×.
- **Modes:** Campaign, Challenge, Local VS (pass the phone between turns so moves stay secret; everyone fights at Lv 10) and the experimental Chaos mode (random hybrids, three arena modifiers at once).
- **Grow your roster:**
  - **Bugs:** level up, evolve, and pick the active bug. Each level earns a skill point for the Power, Shell or Speed branch.
  - **Genetic lab:** splice two Lv 3+ bugs into a cross-species hybrid. The first gives body and type, the second its special move. The parents stay in your roster.
  - **Incubator:** wins drop eggs, and each win warms every egg by one step (Common 2 wins, Rare 3, Epic 5).
  - **Bug-dex** and **Trader:** collection and rotating offers (new offers every 3 wins).
  - **Trade:** send a bug to a friend as a code they paste under Receive. The bug leaves your roster when you make the code.
- **Biomes and modifiers:** each Campaign biome (Garden Border, Salt Flats, Blind Cave and more) has its own fights, boss and arena modifiers, such as Toxic Mist (Venom +25%), Heatwave or Frenzy (all damage +30%).

### Controls

Touch or mouse for everything. On a keyboard, the arrow keys move between controls, Tab cycles focus, Escape or Backspace goes back, and in battle `1` is Strike, `2` is Special and `3` is Guard.

## Status

This repository holds the owner-supplied baseline (`8101dfc`, "Preserve original owner-supplied SWARMBORN game baseline").

| Check | Result |
| :--- | :--- |
| Loads in headless Chromium (412×915) and shows the start screen | observed 2026-12-01, no script errors |
| 3D arena with three.js | not checked here (the sandbox blocked the cdnjs download, so the game stayed in 2D) |
| Real-phone acceptance | **not done** |
| Automated tests | none in this repository |

## Repository layout

```text
SWARMBORN.html      the whole game: markup, styles, engine, 2D/3D renderers, audio
docs/screenshot.png start screen, for this README
```
