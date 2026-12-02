# Meshy AI prompt pack: SWARMBORN bugs

These are prompts for generating game-ready 3D models of every SWARMBORN species and evolution stage in [Meshy](https://www.meshy.ai). Drop the exported files into `models/` and the game uses them instead of its built-in procedural bugs (see **Using the models in the game** below).

## Recommended Meshy settings

Setting names change between Meshy versions; pick the closest match.

| Setting | Value | Why |
|---|---|---|
| Mode | **Text to 3D** (or **Image to 3D** with a reference photo, see tips) | |
| Art style | **Realistic** | Matches the terrarium look |
| Textures | **PBR** on (base colour, roughness, metallic, normal) | Glossy chitin needs roughness/normal maps |
| Symmetry | **On** | Bugs are bilaterally symmetric; this fixes uneven legs |
| Topology | **Quad**, remeshed | Cleaner silhouettes and shading |
| Target polycount | **20,000–30,000 triangles** | Runs well on phones and Xbox; the game shows two bugs at once |
| Texture size | **2K** (1K for phones-first) | Keeps each file under about 5 MB |
| Export | **GLB** | One file with textures embedded |

Generate the preview mesh first. When the legs and body look right, run **Refine/Texture** and reuse the prompt as the texture prompt.

## House style: add to the start of every prompt

```
Hyper-detailed realistic macro photograph style 3D model of a single
```

## House style: add to the end of every prompt

```
, standing on all legs in a neutral symmetrical pose, legs spread evenly and
touching the ground, body level, viewed as a complete creature, anatomically
correct leg count and segments, glossy chitin with subtle surface detail, PBR
materials, clean silhouette, centered, no base, no pedestal, no ground plane
```

## Negative prompt: use for every model

```
pedestal, base, ground, stand, multiple creatures, extra legs, missing legs,
fused legs, merged limbs, asymmetrical, broken antennae, blurry texture,
text, watermark, logo, human, cartoon, toy, plastic look, low detail
```

## Prompts per species and stage

Stage 1 is what you hatch. Stages 2 and 3 are evolutions at Lv 5 and Lv 10. Stage 3 can be a little more dramatic and fantasy-tinged; it's the version players work hardest for. File names are what the game expects (see the table at the end).

### Venom type

**Wasp** (`wasp-0.glb`)
> common paper wasp, slender body with narrow waist (petiole), bright yellow and jet black striped abdomen ending in a sharp stinger, two pairs of translucent amber-tinted veined wings folded back along the body, large dark compound eyes, short segmented antennae, six thin yellow legs

**Hornet** (`wasp-1.glb`)
> giant hornet, larger and bulkier than a wasp, orange-yellow head with strong black mandibles, dark brown thorax, abdomen banded in gold and dark brown, prominent stinger, two pairs of smoky translucent veined wings, big compound eyes, six sturdy legs

**Tarantula Hawk** (`wasp-2.glb`)
> tarantula hawk wasp, long glossy metallic blue-black body with iridescent sheen, bright rust-orange wings with dark veins held slightly raised, long curled black antennae, long spiny black legs with hooked claws, long curved stinger, menacing hunter posture

**Scorpion** (`scorpion-0.glb`)
> desert bark scorpion, amber-tan translucent exoskeleton, flat segmented body, two pincer arms (pedipalps) with slender claws held forward, eight walking legs, long five-segment tail curled up and over the back ending in a bulbous telson with a sharp curved stinger, small eyes on top of the head

**Emperor Scorpion** (`scorpion-1.glb`)
> emperor scorpion, large glossy jet-black armoured exoskeleton with a faint blue-green sheen, very large wide bulky pincer claws with granular texture held forward, eight thick walking legs, segmented tail arched high over the back with a reddish-brown stinger bulb

**Deathstalker** (`scorpion-2.glb`)
> deathstalker scorpion, pale straw-yellow exoskeleton with darker yellow-brown joints, slender sharp pincers, thick powerful segmented tail arched over the back with a large venomous stinger, eight long walking legs, aggressive raised fighting stance, subtle venom glisten on the stinger tip

**Centipede** (`centipede-0.glb`)
> giant desert centipede, long flattened body of 21 segments, glossy rust-red back plates with dark band at each segment edge, one pair of yellow-orange legs per segment, long segmented antennae, curved venom claws (forcipules) under the head, last pair of legs longer and trailing behind

**Giant Centipede** (`centipede-1.glb`)
> Amazonian giant centipede Scolopendra gigantea, very long armoured body, dark maroon-red segment plates with black edges, bright yellow legs on every segment, large dark head plate, long antennae, big black-tipped venom forcipules, body in a gentle S-curve

**Elder Centipede** (`centipede-2.glb`)
> ancient elder centipede, massive armoured body of thick overlapping deep crimson plates with faint glowing amber seams between segments, spiked plate edges, golden legs with sharp tips, huge curved venom fangs, long whip antennae, gentle S-curve, imposing and ancient

### Armor type

**Pill Bug** (`pillbug-0.glb`)
> pill bug woodlouse (Armadillidium), domed oval body of seven overlapping slate-grey armour plates with subtle mottling, small head with two short bent antennae, fourteen tiny legs underneath, matte-satin shell, compact and round

**Armadillo Bug** (`pillbug-1.glb`)
> large armadillo isopod, high domed body of thick overlapping charcoal and steel-grey armour bands with lighter edges, yellow-spotted plate rims, short sturdy antennae, fourteen short legs, heavy tank-like build

**Iron Isopod** (`pillbug-2.glb`)
> armoured iron isopod creature, domed body of thick riveted gunmetal plates with brushed-metal look and slight rust in the seams, glowing faint blue between plates, spiked rear tail plates, short armoured antennae, fourteen strong legs, fortress-like silhouette

**Beetle** (`beetle-0.glb`)
> jewel scarab beetle, rounded oval body, shiny metallic cobalt-blue wing cases (elytra) with fine lengthwise grooves, smooth pronotum, small head with short clubbed antennae, six spiny legs, small upward horn on the head

**Stag Beetle** (`beetle-1.glb`)
> stag beetle, glossy dark blue-black elytra with metallic sheen, very large antler-like mandibles projecting forward with inner teeth, broad head and pronotum, six long spiny legs, short elbowed antennae

**Goliath Beetle** (`beetle-2.glb`)
> goliath beetle, huge heavy body, velvety white and black striped pronotum, cream elytra with black edges, Y-shaped head horn, thick spiny legs with hooked claws, powerful and massive

**Mantis** (`mantis-0.glb`)
> European praying mantis, slender bright green body, long upright prothorax neck, triangular head with large bulging eyes, folded spiked raptorial forelegs held in front ready to strike, four long walking legs, long wings folded flat over the abdomen

**Orchid Mantis** (`mantis-1.glb`)
> orchid mantis, white and pale pink body that looks like a flower, petal-shaped flat lobes on the walking legs, triangular head, spiked raptorial forelegs folded in front, curled-up abdomen tip, delicate and beautiful

**Ghost Mantis** (`mantis-2.glb`)
> ghost mantis, dry-leaf brown body with ragged leaf-like flaps on the prothorax and legs, tall pointed crown on the head, large eyes, spiked raptorial forelegs, wings like a dried crumpled leaf, eerie and camouflaged

### Swarm type

**Ant** (`ant-0.glb`)
> fire ant worker, glossy red-brown body, large head with strong serrated mandibles, elbowed antennae, narrow waist with a node (petiole), shiny oval gaster, six long legs

**Bullet Ant** (`ant-1.glb`)
> bullet ant Paraponera clavata, large glossy reddish-black body, big head with long mandibles, elbowed antennae, thick spiny waist node, shiny gaster with a visible stinger, six long strong legs, intimidating

**Army Ant Queen** (`ant-2.glb`)
> army ant queen, enormous elongated swollen golden-amber gaster with dark segment bands, dark red head with huge curved sickle mandibles, elbowed antennae, armoured thorax, six long powerful legs, regal and monstrous

**Spider** (`spider-0.glb`)
> garden orb weaver spider, round brown abdomen with an orange diamond pattern on top, fine hairs, two-part body, eight long jointed legs with banding, small cluster of eight shiny eyes, short chelicerae with fangs

**Wolf Spider** (`spider-1.glb`)
> wolf spider, robust hairy dark brown and grey body, light stripe down the carapace, two large forward-facing glossy eyes plus smaller eyes, thick hairy legs with bands, strong fanged chelicerae, low hunting stance

**Goliath Birdeater** (`spider-2.glb`)
> goliath birdeater tarantula, very large heavily haired body in deep brown with lighter reddish hairs, massive hairy legs with pale joint rings, large black fangs on thick chelicerae, cluster of eyes on a raised mound, imposing and huge

**Locust** (`locust-0.glb`)
> desert locust, long slender olive-yellow body, large hind jumping legs with thick muscular thighs and spiny shins, short antennae, big eyes, long leathery forewings folded along the back like a roof, segmented abdomen

**Plague Locust** (`locust-1.glb`)
> plague locust in swarming phase, bright yellow body with bold black markings, powerful hind jumping legs with spines, mottled brown and yellow wings folded along the back, strong jaws, alert stance

**Storm Locust** (`locust-2.glb`)
> storm locust, sleek dark olive and charcoal armoured body, large iridescent wings with electric-blue glowing veins folded along the back, oversized spiked hind jumping legs, crest on the pronotum, energetic and dramatic

## Tips for better results

- **Anatomy first.** Bug leg counts often come out wrong. If a preview has 5 or 7 legs on a side, regenerate before texturing; it's quicker than fixing it later.
- **Image to 3D** usually gets anatomy more accurate than text. Use a clean top-and-side photo, or a reference made in an image generator, with the bug on a plain background. Add the same negative prompt.
- **One subject only.** Words like "swarm" or "nest" make Meshy add extra creatures. They're kept out of the prompts above.
- **Pose.** Ask for a neutral pose. The game animates attacks by moving the whole model, so dramatic baked poses look odd when the bug stands idle.
- **Size and orientation don't matter.** The game rescales every model to a consistent size and puts its feet on the ground automatically.
- **Hybrids** aren't covered. Spliced bugs are built from parts, so they keep the procedural models.

## Using the models in the game

1. Export each model as GLB and name it as in the table, e.g. `scorpion-0.glb` (stage 0 = first form, 1 = second, 2 = third).
2. Put the files in a `models/` folder next to `index.html`.
3. Create `models/manifest.json` listing the models you have. Every field except `file` is optional:

```json
{
  "scorpion-0": { "file": "scorpion-0.glb" },
  "spider-0":   { "file": "spider-0.glb", "yaw": 180 },
  "beetle-1":   { "file": "beetle-1.glb", "scale": 1.1, "lift": 0.02 }
}
```

| Field | Meaning |
|---|---|
| `file` | GLB file name inside `models/` |
| `yaw` | Turn the model (degrees) if it faces the wrong way in the arena. Bugs should face their opponent; try `180` or `90`. |
| `scale` | Size tweak on top of the automatic sizing (1 = normal) |
| `lift` | Raise the model if its feet sink into the floor (in bug lengths, e.g. `0.02`) |

Species keys: `wasp`, `scorpion`, `centipede`, `pillbug`, `beetle`, `mantis`, `ant`, `spider`, `locust`.

What changes with imported models:
- They appear in battles, on bug cards, the turntable and menu portraits.
- Missing models and hybrids keep the procedural bugs.
- A model that fails to load falls back silently.
- Imported models are static meshes: they lunge, hop, flinch and flip like the procedural bugs, but their legs don't walk. Meshy's auto-rigging only supports humanoid and four-legged skeletons, not insects.
- Keep each file under about 5 MB. For the published artifact, each file must be under 15 MB.
