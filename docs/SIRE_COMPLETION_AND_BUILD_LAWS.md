# S.I.R.E. completion and build laws — SWARMBORN

Work order SWARMBORN-ONBOARD-20261130. Goal: preserve original source and establish a reviewable browser-game baseline. Owner authorised repository setup. Executor for this work: ChatGPT with authenticated GitHub connector and local isolated Node/Chromium test environment. Existing S.I.R.E. master: AXIOM G.A.I.S.; proposed game specialist: KRAIT (GENESIS). No new agent or runtime dispatch created.

Governance: [S.I.R.E. AGENTS.md](https://github.com/brysonandtiff-ops/SIRE/blob/main/AGENTS.md) and [engineering laws](https://github.com/brysonandtiff-ops/SIRE/tree/main/docs/engineering-laws).

## State and evidence
- FIND: original baseline commit 8101dfc18afc505171a86b0afca7475c32529045; original HTML blob verified against local bytes.
- PLAN/BUILD: preserve original game, add documentation and repeatable logic tests only.
- TEST/RETEST: original engine syntax 3/3, logic 12/12; in-memory browser interactions 14/14 including tutorial victory and one Local VS turn. No external requests allowed during browser test; 2D path only.
- SHOW/PROVE: original browser screenshot and live screencast captured; evidence supplied in owner conversation. Not independently certified.
- HARDEN: pending proper HTTP-origin persistence, full trade safety, resource lifecycle, accessibility, graphics performance and offline assets.
- FINISH: HOLD until independent review and physical phone acceptance.

## Integration boundaries
The existing [KRAIT router](https://github.com/brysonandtiff-ops/SIRE/blob/main/sire/ai/krait_game_routing.py) targets an existing SIRE-GODOT worker and Godot engine gates. SWARMBORN is a Three.js browser game. Do not register it as Godot, set fake engine-gate paths, claim a live runner, or change engine simply to fit that router. A future reviewable central registry candidate must distinguish web engine execution from native Godot execution, preserve authority checks, and use the existing master and specialist. No central registry mutation in this onboarding PR.

## Next gates
1. Authorised browser HTTP origin: onboarding, campaign, eggs, lab, local VS, trade and save/restore across reloads.
2. Real Three.js load and WebGL render, orbit, combat animation and context-loss fallback; genuine screenshot/video.
3. Audit local trade codes (not authenticated transfers), save backup recovery and resource disposal.
4. Separate installable PWA candidate with pinned offline assets, manifest, icons, service worker, upgrade/rollback and no save migration without evidence.
5. Samsung Fold acceptance; controller and thermal/performance testing.
6. Independent verification and owner release authority.

No deployment, spend, engine conversion, original artwork change, or promotion. Rollback: close this draft PR; original main baseline remains unchanged.
