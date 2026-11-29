# SWARMBORN (working title)

A phone-first insect arena game built from the whiteboard designs. It's one self-contained file (`index.html`): no build step, no server. Open it in any browser to play. Progress saves in the browser.

**3D terrarium:** fights take place inside a 3D glass terrarium on a wooden table, lit by an overhead lamp. The camera flies in from the room, and you can drag to look around. Bugs are 3D models generated from their body parts, so hybrids mix parts too. Bugs also spin on a 3D turntable on the Arena and bug detail screens. This uses three.js r128 (WebGL) from cdnjs. If WebGL or the CDN isn't available, the game falls back to the flat 2D art automatically.

**Other name ideas:** Chitin Clash · Brood Arena · Splice & Sting · Exo Arena. To rename, change the `<title>` and the two `SWARM<b>BORN</b>` brand spots in `index.html`.

## How to play

1. Pick a starter (Scorpion, Spider or Beetle) and win the 3-step tutorial fight.
2. Each fight is turn-based: **Strike**, your bug's **Special** (recharges over 3 turns) or **Guard** (−60% damage, heals 8%). From turn 10 the arena shrinks, so fights stay short.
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

## Tests

```sh
node games/insect-arena/test.mjs
```

The tests cover type math, XP and evolution, talents, splicing, battle termination and fight length, daily seed stability, egg rarity, and that trade codes round-trip and reject tampered or forged values.

## Roadmap (not built yet)

- Online PvP and real-time trading (needs a backend)
- Expansion packs: Jungle, Tide Pools (sea creatures), Reptile Realm
- Sound and haptics
- Port to Godot as its own repo if it grows past a web prototype
