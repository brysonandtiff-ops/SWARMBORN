# SWARMBORN (working title)

A phone-first insect arena game built from the whiteboard designs. It's one self-contained file (`index.html`): no build step, no server. Open it in any browser to play. Progress saves in the browser.

**3D terrarium:** fights take place inside a 3D glass terrarium on a wooden table, lit by an overhead lamp. Each biome has its own tank: Garden, Desert (Salt Flats), Cave, and an Aquarium used for Chaos mode. Bugs are modelled from real anatomy: segmented bodies, jointed legs that walk, compound eyes, scorpion tails and claws, spider hair, beetle wing-cases. A camera director cuts to close-ups for specials, wind-ups, ultimates and knockouts. The camera flies in from the room, and you can drag to look around. Bugs are 3D models generated from their body parts, so hybrids mix parts too. Bugs also spin on a 3D turntable on the Arena and bug detail screens. This uses three.js r128 (WebGL) from cdnjs. If WebGL or the CDN isn't available, the game falls back to the flat 2D art automatically.

`SWARMBORN.html` is the owner-supplied baseline copy of the game, kept unchanged. `index.html` is the current version.

**Quick Duel in the Amber Pit (first arena-combat milestone):** a featured one-on-one on the Arena tab. Your bug meets a rival at the same level, with no modifiers: a rival Spider, or a rival Scorpion if your bug is a spider. Scorpion vs Spider is the signature matchup. It uses the same battle rules as every other fight.
- **The Amber Pit** is the first open-world arena: no glass tank, a sunken sand pit ringed by dunes, ancient amber crystals (some with insects trapped inside), a low sun and drifting sand. The amber glows brighter as both bugs build Focus.
- **Battle-first layout:** in 3D fights the arena fills the screen, with the health bars, a turn indicator ("Turn 3 · Your move") and large move buttons on top. On wide landscape screens (Galaxy Fold unfolded, tablets, TV) the moves sit in a column on the right and the camera frames the bugs in the uncovered part.
- **Signature animation:** bugs walk in from the edge of the pit. The scorpion pinches with its claws on Strike and cocks then whips its tail over its head on Tail Sting. The spider rears up to bite, shoots a web strand on Web Trap and leaps onto its target for its Ultimate. Status effects show on the bug: a web under a slowed bug, a sway when stunned, venom bubbles when poisoned. At a knockout the loser flips, struggles and curls its legs. The winner celebrates in its own way, and the end card waits for that sequence to play.
- **Reduce motion** in Settings turns off camera cuts, shakes and walk-ins (the device setting is honoured too).

**Other name ideas:** Chitin Clash · Brood Arena · Splice & Sting · Exo Arena. To rename, change the `<title>` and the two `SWARM<b>BORN</b>` brand spots in `index.html`.

## How to play

1. Pick a starter (Scorpion, Spider or Beetle) and win the 3-step tutorial fight.
2. Each fight is turn-based:
   - **Strike** is a quick hit that's always ready.
   - **Special** is your bug's big move. It recharges over 3 turns.
   - **Guard** halves Strikes and **Perfect Guards** Specials: it blocks most of the hit and counters.
   - Enemies **wind up** before a Special. Guard to block it, or hit it with your own Special to interrupt it.
   - Trading blows fills your **Focus** bar. When it's full, Special becomes an **Ultimate**.
   - After you attack, a ring closes in. Tap again when it turns gold for a **Perfect**: more damage, more crits and extra Focus. You can turn the ring off in Settings.
   - From turn 12 the arena shrinks, so fights stay short. Each fight has a difficulty label (Easy / Even / Tough / Boss), and the ? button opens a "How to fight" guide.
3. Type loop: **Venom › Swarm › Armor › Venom**. Each type deals 1.2× to the next and 0.85× back.
4. Wins give XP, amber and eggs. Level up, spend talent points and evolve your bugs.

## Whiteboard → game

| Whiteboard | In the game |
|---|---|
| Insect ARENA, vs system | Quick Fight, turn-based 1v1 with type advantage |
| Different types → species | 3 types × 3 species (common / rare / epic) |
| Evolution / evolve trees | Each species evolves at Lv 5 and Lv 10 (e.g. Scorpion → Emperor Scorpion → Deathstalker) |
| Level trees / talent trees | 1 point per level; Power / Shell / Speed branches, 3 nodes each |
| Modifiers | Arena modifiers per fight (Toxic Mist, Heatwave, Mud, Full Moon…) |
| Eggs collection | Wins drop eggs that hatch after 2/3/5 wins, plus a Bug-dex |
| Genetic lab + splicer, cross-species hybrids | Lab: splice two Lv 3+ bugs. Body and type come from the first bug, the special move from the second |
| Trade system | Trader with offers that rotate every 3 wins, plus friend trades with copy-paste codes |
| Challenges / events | Daily challenge, seeded by date |
| Story / multi / experimental modes | 3-biome campaign with bosses, Local VS pass-and-play, Chaos mode |
| Add reptiles, sea, cave, jungle | Cave biome is in the campaign. Jungle, Tide Pools and Reptile Realm are shown as "Soon" tiles |
| Fast to complete, easy to learn | Fights take about 8 turns; 5-tab bottom navigation; tutorial on first launch |

## Code layout

- `<script id="engine">`: data (species, specials, talents, modifiers, biomes) and pure game rules. It never touches the DOM, and battles are deterministic when you pass a seeded RNG.
- `<script id="scene3d">`: the 3D terrarium, procedural 3D bug models (`buildBug`), battle animations and particles (`Arena`), and the menu turntable (`Viewer`).
- `<script id="ui">`: screens, the 2D SVG fallback art, battle flow, save/load.
- To add content (an expansion), add entries to `SPECIES`, `SPECIALS`, `BIOMES` or `MODS`. The UI picks them up.

## Controls

| Input | Move | Select | Back | Fight moves | Tabs |
|---|---|---|---|---|---|
| Touch / mouse | tap | tap | ‹ buttons, phone Back | tap | tab bar |
| Keyboard | arrows | Enter | Esc | 1 · 2 · 3 | — |
| Controller (Xbox) | D-pad / stick | A | B | X Strike · Y Special · RB Guard | LB / RB |

The controller's Menu button opens Settings. On Xbox Edge the game switches off the mouse-cursor mode so the controller moves focus between buttons.

## Settings

Sound, graphics (Auto / High / Low / 2D), battle speed, reduce motion, keeper name, save backup and restore as a code, and start over. Auto drops shadows and resolution if the 3D runs below about 28 fps.

## Browser support

| Browser | Status |
|---|---|
| Safari on iPhone / iPad (iOS 15+) and Mac | Supported. Safe areas, no double-tap zoom, iOS copy menu on code boxes |
| Edge on Xbox | Supported with the controller, widescreen TV layout, larger text at 1280px+ |
| Chrome, Edge, Firefox (desktop and Android) | Supported |
| No WebGL or no CDN access | Falls back to 2D automatically |

## Hardening

- three.js loads asynchronously. The game starts in 2D right away and upgrades to 3D when it arrives, so a slow or blocked CDN never stalls the page.
- If WebGL loses its context (common on iOS when switching apps), a fight carries on in 2D.
- Saves are validated on load, and pasted trade and backup codes are validated too: unknown species, impossible levels, forged talents and junk fields are dropped or clamped. A backup copy is kept from the last clean load.
- Action buttons ignore double taps. Unexpected errors show a reload banner instead of a broken screen.

## Tests

```sh
node test.mjs                 # engine, save validation, trade and backup codes
npm install && node tests/smoke.mjs   # browser run-through (BROWSER=chromium|webkit|firefox)
```

The smoke test serves the game over HTTP on localhost. It checks once whether the browser has WebGL. Without WebGL, the 3D steps print `SKIP` and are counted as skipped, never as passed, while the 2D fallback steps still run. `REQUIRE_WEBGL=1` turns a missing WebGL into a failure. CI sets it for Chromium, so the Chromium job always exercises real WebGL (SwiftShader software rendering on CI, not a GPU).

The smoke test plays every mode on a phone. It also covers:
- the 2D fallback with the CDN blocked, and a slow CDN that upgrades to 3D later
- WebGL context loss in the middle of a fight
- corrupt saves
- keyboard-only and controller-only play at 1920×1080
- iPad layout
- every species and every two-parent hybrid model animating in 3D without errors
- Quick Duel in the Amber Pit on a phone (open arena, scorpion vs spider move sets, full-screen layout, knockout sequence before the end card) and on a Fold-size landscape screen, plus the same duel in 2D
- loading a GLB model through `models/manifest.json`
- building and animating all 81 species pairings, to catch hybrid crashes

CI runs it on Chromium, WebKit (Safari's engine) and Firefox. The game is served over local http, the way real players load it. Browsers without WebGL skip the 3D-only steps.

The tests cover type math, XP and evolution, talents, splicing, battle termination and fight length, daily seed stability, egg rarity, and that trade codes round-trip and reject tampered or forged values.

## Custom 3D models (Meshy)

You can replace any species' built-in procedural model with your own GLB, for example one generated in Meshy AI. [`docs/MESHY_PROMPTS.md`](docs/MESHY_PROMPTS.md) has:
- recommended Meshy settings and a house-style prompt
- a negative prompt
- 27 ready-to-use prompts, one per species and evolution stage

To add models:
1. Put each GLB in `models/` and list it in `models/manifest.json`, e.g. `{ "scorpion-0": { "file": "scorpion-0.glb" } }`.
2. The game sizes the model, stands it on the floor, and turns it to face its opponent automatically. `yaw`, `scale` and `lift` in the manifest fine-tune that.

What to expect:
- Imported models are used in battles, on cards, on turntables and in portraits.
- Missing models, failed loads and hybrids fall back to the procedural bugs.
- Imported models are static meshes, so their legs don't walk. Meshy can't rig insects.

## Roadmap (not built yet)

- Online PvP and real-time trading (needs a backend)
- Expansion packs: Jungle, Tide Pools (sea creatures), Reptile Realm
- Sound and haptics
- Port to Godot as its own repo if it grows past a web prototype
