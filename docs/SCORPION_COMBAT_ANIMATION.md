# Scorpion combat animation candidate

Work order: SWARMBORN-SCORPION-COMBAT-20261130. Goal: distinct visual-only motions for existing strike, special, guard and victory. Base d7e928b53d18f4d0da68b78f135803a9987c5c23. Authorised executor: ChatGPT with authenticated GitHub connector and public standard runner. AXIOM/HORIZON live dispatch not asserted.

## Scope
- Preserve original HTML, V2 scorpion rest geometry, original amber identity, other species, hybrids, SVG, UI, game rules, saves and cooldowns.
- Reparent the existing tail meshes into five connected pivot groups without changing rest transforms. Add finite keyframed claw snap (380 ms), tail sting (640 ms), defensive brace (1100 ms) and victory (1500 ms). Existing moves keep their rules. No new combat ability or damage. New action poses respect reduced motion.
- Version the offline cache for this separate branch. Preserve PR #3 and main unchanged.

## Acceptance
Exact reversal to V2 source and original script guards; all three rest mesh transforms and clip pose trajectories; reduced-motion poses; other species and hybrid regression; 12 game-rule checks; 11 real browser PWA checks; four unedited browser sessions triggered by actual buttons and normal victory, screenshot captures, real WebM decode and elapsed RAF sampling. Evidence uses a repeatable QA RNG, fast event pacing and low graphics. Full session videos include each whole named clip, not isolated rig exports. Independent semantic approval, physical-phone performance and install remain HOLD. Rollback: close this draft and use d7e928b53d18f4d0da68b78f135803a9987c5c23. No merge, deployment or additional spend.
