// Engine smoke tests: node games/insect-arena/test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(fileURLToPath(new URL('./index.html', import.meta.url)), 'utf8');
const src = /<script id="engine">([\s\S]*?)<\/script>/.exec(html)[1];
const ctx = { module: { exports: {} }, Buffer };
vm.runInNewContext(src, ctx);
const SW = ctx.module.exports;

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', name); };
const plain = (x) => JSON.parse(JSON.stringify(x));

test('type triangle', () => {
  assert.equal(SW.typeMult('venom', 'swarm'), 1.2);
  assert.equal(SW.typeMult('swarm', 'armor'), 1.2);
  assert.equal(SW.typeMult('armor', 'venom'), 1.2);
  assert.equal(SW.typeMult('swarm', 'venom'), 0.85);
  assert.equal(SW.typeMult('venom', 'venom'), 1);
});

test('every species has 3 evolution names, a valid special and type', () => {
  for (const id of SW.SPECIES_IDS) {
    const sp = SW.SPECIES[id];
    assert.equal(sp.names.length, 3, id);
    assert.ok(SW.SPECIALS[sp.special], id);
    assert.ok(SW.TYPES[sp.type], id);
  }
});

test('xp, level ups and evolution thresholds', () => {
  const b = SW.makeBug('scorpion');
  assert.equal(SW.canEvolve(b), false);
  const ups = SW.addXp(b, 500);
  assert.ok(ups.length >= 4 && b.level >= 5);
  assert.equal(SW.canEvolve(b), true);
  assert.ok(SW.evolve(b));
  assert.equal(SW.bugName(b), 'Emperor Scorpion');
  SW.addXp(b, 100000);
  assert.equal(b.level, SW.MAX_LEVEL);
  assert.ok(SW.evolve(b));
  assert.equal(b.stage, 2);
  assert.equal(SW.evolve(b), false);
});

test('talents cost points and unlock in order', () => {
  const b = SW.makeBug('beetle', 3);
  assert.equal(SW.talentPoints(b), 2);
  const before = SW.bugStats(b).atk;
  assert.ok(SW.learnTalent(b, 'power'));
  assert.ok(SW.bugStats(b).atk > before);
  assert.ok(SW.learnTalent(b, 'power'));
  assert.equal(SW.learnTalent(b, 'shell'), false);
});

test('splice makes a valid dual-type hybrid', () => {
  const a = SW.makeBug('scorpion', 3); a.id = 1;
  const c = SW.makeBug('spider', 3); c.id = 2;
  assert.ok(SW.canSplice(a, c));
  assert.equal(SW.canSplice(a, a), false);
  const h = SW.splice(a, c);
  assert.deepEqual({ ...h.hy }, { a: 'scorpion', b: 'spider' });
  assert.equal(SW.bugType(h), 'venom');
  assert.equal(SW.bugSpecialId(h), 'webTrap');
  assert.match(SW.bugName(h), /^Scor/);
  const look = SW.bugLook(h);
  assert.ok(look.parts.fangs && !look.parts.pincers);
  assert.ok(SW.bugStats(h).hp > 0);
});

test('battles always end, deterministically for a seed', () => {
  const run = (seed) => {
    const rng = SW.mulberry32(seed);
    const B = SW.newBattle(SW.enemyFor(SW.pick(SW.SPECIES_IDS, rng), 6), SW.randomHybrid(rng, 6), [SW.pick(SW.MOD_IDS, rng)]);
    let guard = 0;
    while (!B.over && guard++ < 200) SW.resolveTurn(B, SW.aiMove(B, 'p', rng), SW.aiMove(B, 'e', rng), rng);
    assert.ok(B.over, 'battle ended');
    return [B.winner, B.turn];
  };
  for (let s = 1; s <= 300; s++) assert.deepEqual(run(s), run(s));
  const turns = Array.from({ length: 300 }, (_, i) => run(i + 1)[1]);
  const avg = turns.reduce((a, b) => a + b, 0) / turns.length;
  console.log('   average turns per fight:', avg.toFixed(1));
  assert.ok(avg >= 3 && avg <= 14, 'fights stay fast');
});

test('type advantage wins more often', () => {
  let wins = 0;
  for (let s = 1; s <= 200; s++) {
    const rng = SW.mulberry32(s);
    const B = SW.newBattle(SW.enemyFor('scorpion', 5), SW.enemyFor('spider', 5));
    while (!B.over) SW.resolveTurn(B, SW.aiMove(B, 'p', rng), SW.aiMove(B, 'e', rng), rng);
    if (B.winner === 'p') wins++;
  }
  console.log('   scorpion vs spider win rate:', wins / 200);
  assert.ok(wins > 110 && wins < 200, "advantage matters but is not absolute");
});

test('special cooldown blocks reuse', () => {
  const B = SW.newBattle(SW.makeBug('beetle', 5), SW.makeBug('pillbug', 20, 2));
  const rng = SW.mulberry32(3);
  SW.resolveTurn(B, 'special', 'guard', rng);
  assert.ok(B.p.cd > 0);
  const cd = B.p.cd;
  SW.resolveTurn(B, 'special', 'guard', rng);
  assert.equal(B.p.cd, cd - 1);
});

test('daily challenge is stable per date', () => {
  const a = SW.dailyChallenge('2026-11-29', 4), b = SW.dailyChallenge('2026-11-29', 4), c = SW.dailyChallenge('2026-11-30', 4);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  assert.notDeepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(c)));
});

test('eggs hatch the right rarity', () => {
  const rng = SW.mulberry32(9);
  for (const r of SW.RARITY_ORDER) for (let i = 0; i < 20; i++) assert.equal(SW.SPECIES[SW.hatch(SW.makeEgg(r), rng).sp].rarity, r);
  assert.equal(SW.rollRarity(SW.EGG_WEIGHTS.boss, () => 0.99), 'epic');
});

test('trade codes round-trip and reject tampering', () => {
  const b = SW.makeBug('mantis', 12, 2); b.talents = { power: 3, shell: 2, speed: 1 };
  const code = SW.encodeBug(b, 'abc123');
  const r = SW.decodeBug(code);
  assert.equal(r.nonce, 'abc123');
  assert.equal(r.bug.sp, 'mantis'); assert.equal(r.bug.level, 12); assert.equal(r.bug.stage, 2);
  assert.deepEqual({ ...r.bug.talents }, { power: 3, shell: 2, speed: 1 });
  assert.equal(SW.decodeBug(code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a')), null);
  assert.equal(SW.decodeBug('garbage'), null);
  // forged code with impossible values gets clamped
  const json = JSON.stringify({ v: 1, sp: 'ant', l: 999, s: 9, t: { power: 99, shell: 99, speed: 99 }, n: 'x' });
  const b64 = Buffer.from(json).toString('base64');
  const forged = 'SWB1-' + b64 + '-' + (SW.hashStr(b64) % 9973).toString(36);
  const f = SW.decodeBug(forged).bug;
  assert.equal(f.level, SW.MAX_LEVEL); assert.equal(f.stage, 2);
  assert.ok(f.talents.power + f.talents.shell + f.talents.speed <= f.level - 1);
  const h = SW.splice(SW.makeBug('ant', 3), SW.makeBug('wasp', 3));
  assert.deepEqual({ ...SW.decodeBug(SW.encodeBug(h, 'n')).bug.hy }, { a: 'ant', b: 'wasp' });
});

test('trader offers rotate by seed', () => {
  const a = SW.traderOffers(0), b = SW.traderOffers(1);
  assert.equal(a.length, 3);
  assert.notEqual(a[0].id, b[0].id);
});

test('move hints follow the type loop', () => {
  assert.equal(SW.moveHint('venom', 'swarm'), 'super');
  assert.equal(SW.moveHint('venom', 'armor'), 'weak');
  assert.equal(SW.moveHint('venom', 'venom'), '');
});

test('sanitizeSave repairs corrupt and forged saves', () => {
  const empty = SW.sanitizeSave(null);
  assert.equal(empty.bugs.length, 0); assert.equal(empty.onboarded, false); assert.equal(empty.amber, 60);
  const bad = SW.sanitizeSave({
    v: 1, player: 'X'.repeat(99), amber: -50, onboarded: true, active: 999, nextId: 'nope',
    bugs: [
      { id: 1, sp: 'scorpion', level: 999, stage: 9, xp: 1e9, talents: { power: 50, shell: 50, speed: 50 } },
      { id: 1, sp: 'spider', level: 3 },              // duplicate id gets a new one
      { id: 7, sp: '__proto__', level: 3 },           // unknown species dropped
      { id: 8, hy: { a: 'ant', b: 'nope' }, level: 4 }, // bad hybrid dropped
      'garbage', null,
    ],
    eggs: [{ rarity: 'epic', left: 99 }, { rarity: 'legendary', left: 1 }, { rarity: 'common', left: -3 }, {}, {}, {}, {}],
    dex: { ant: [1, 'x', 0], fake: [1, 1, 1] }, story: { b: 99, f: -4, done: 'yes' }, hybrids: [1, 'Antwasp'], codes: [{}, 'abc'],
  });
  assert.equal(bad.player.length, 16);
  assert.equal(bad.amber, 0);
  assert.equal(bad.bugs.length, 2);
  const [a, b] = bad.bugs;
  assert.equal(a.level, SW.MAX_LEVEL); assert.equal(a.stage, 2); assert.equal(a.xp, 0);
  assert.ok(a.talents.power + a.talents.shell + a.talents.speed <= a.level - 1);
  assert.ok(Object.values(a.talents).every((v) => v <= 3));
  assert.notEqual(a.id, b.id);
  assert.ok(bad.nextId > Math.max(a.id, b.id));
  assert.equal(bad.active, a.id);
  assert.deepEqual(plain(bad.eggs.map((e) => [e.rarity, e.left])), [['epic', 5], ['common', 0]]);
  assert.deepEqual(plain(Object.keys(bad.dex).sort()), ['ant', 'scorpion', 'spider']);
  assert.deepEqual(plain(bad.story), { b: SW.BIOMES.length - 1, f: 0, done: true });
  assert.deepEqual(plain(bad.hybrids), ['Antwasp']); assert.deepEqual(plain(bad.codes), ['abc']);
  // stage can't exceed what the level allows
  assert.equal(SW.sanitizeSave({ bugs: [{ id: 1, sp: 'ant', level: 4, stage: 2 }] }).bugs[0].stage, 0);
});

test('save backup codes round-trip, keep unicode names and reject tampering', () => {
  const s = SW.sanitizeSave({ v: 1, player: 'Zoë 🦂', onboarded: true, amber: 321, bugs: [{ id: 3, sp: 'mantis', level: 11, stage: 2, talents: { power: 2 } }] });
  const code = SW.encodeSave(s);
  const back = SW.decodeSave(code);
  assert.equal(back.player, 'Zoë 🦂'); assert.equal(back.amber, 321); assert.equal(back.bugs[0].sp, 'mantis'); assert.equal(back.bugs[0].stage, 2);
  assert.equal(SW.decodeSave(code.slice(0, -1) + (code.endsWith('a') ? 'b' : 'a')), null);
  assert.equal(SW.decodeSave('SWS1-notbase64!!-1'), null);
  assert.equal(SW.decodeSave(''), null);
  assert.ok(SW.decodeSave(code.match(/.{1,20}/g).join('\n')), 'line breaks from copy-paste are ignored');
});

test('prototype keys are never accepted as species', () => {
  for (const k of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.equal(SW.sanitizeBug({ id: 1, sp: k, level: 3 }), null, k);
    assert.equal(SW.sanitizeBug({ id: 1, hy: { a: k, b: 'ant' }, level: 3 }), null, k);
    assert.equal(SW.sanitizeBug({ id: 1, hy: { a: 'ant', b: k }, level: 3 }), null, k);
    const forge = (o) => { const b64 = Buffer.from(JSON.stringify(o)).toString('base64'); return 'SWB1-' + b64 + '-' + (SW.hashStr(b64) % 9973).toString(36); };
    assert.equal(SW.decodeBug(forge({ v: 1, hy: { a: k, b: 'ant' }, l: 3, n: 'x' })), null, k);
    assert.equal(SW.decodeBug(forge({ v: 1, sp: k, l: 3, n: 'x' })), null, k);
  }
  const ok = SW.encodeBug(SW.makeBug('ant', 4), 'nn');
  assert.ok(SW.decodeBug(ok.match(/.{1,16}/g).join('\n ')), 'trade codes survive line breaks');
});

test('AI telegraphs specials and guarding perfectly blocks them with a counter', () => {
  const rng = SW.mulberry32(5);
  const B = SW.newBattle(SW.makeBug('ant', 5), SW.makeBug('beetle', 5));
  assert.equal(SW.legalMove(B.e, 'windup'), 'windup');
  let ev = SW.resolveTurn(B, 'strike', 'windup', rng);
  assert.ok(B.e.windup, 'enemy is winding up');
  assert.ok(ev.some((e) => e.k === 'windup' && e.who === 'e'));
  assert.equal(SW.aiMove(B, 'e', rng), 'special', 'a wound-up AI always unleashes');
  const hpBefore = B.p.hp;
  ev = SW.resolveTurn(B, 'guard', 'special', () => 0.99);
  assert.ok(ev.some((e) => e.k === 'pguard' && e.who === 'p'), 'perfect guard');
  assert.ok(ev.some((e) => e.k === 'hit' && e.who === 'e' && e.counter), 'counter hit');
  assert.ok(B.p.hp > hpBefore - 12, 'blocked most of the damage');
  assert.ok(B.p.focus >= 30, 'perfect guard builds focus');
});

test('specials interrupt a wind-up; strikes only with a perfect or crit', () => {
  const B = SW.newBattle(SW.makeBug('scorpion', 5), SW.makeBug('beetle', 5));
  SW.resolveTurn(B, 'guard', 'windup', () => 0.99);
  assert.ok(B.e.windup);
  B.p.cd = 0;
  const ev = SW.resolveTurn(B, 'special', 'special', () => 0.99);
  assert.ok(ev.some((e) => e.k === 'interrupt' && e.who === 'e') || !B.e.windup);
  const B2 = SW.newBattle(SW.makeBug('scorpion', 5), SW.makeBug('beetle', 5));
  B2.p.spd = 99; B2.e.windup = true;
  SW.resolveTurn(B2, 'strike', 'guard', () => 0.99); // plain strike, no crit: the enemy guards instead
  const B3 = SW.newBattle(SW.makeBug('scorpion', 5), SW.makeBug('beetle', 5));
  B3.p.spd = 99; B3.e.windup = true;
  const ev3 = SW.resolveTurn(B3, 'strike', 'special', () => 0.99, { perfect: { p: true } });
  assert.ok(ev3.some((e) => e.k === 'interrupt'), 'perfect strike interrupts');
  assert.ok(ev3.some((e) => e.k === 'perfect' && e.who === 'p'));
});

test('focus fills and unlocks the ultimate', () => {
  const B = SW.newBattle(SW.makeBug('spider', 8), SW.makeBug('wasp', 8));
  assert.equal(SW.legalMove(B.p, 'ultimate'), 'strike');
  B.p.focus = SW.FOCUS_MAX;
  assert.equal(SW.legalMove(B.p, 'ultimate'), 'ultimate');
  const ev = SW.resolveTurn(B, 'ultimate', 'strike', SW.mulberry32(2));
  assert.ok(ev.some((e) => e.k === 'act' && e.ultimate && e.who === 'p'));
  assert.ok(B.p.focus < SW.FOCUS_MAX);
  const B2 = SW.newBattle(SW.makeBug('ant', 3), SW.makeBug('ant', 3));
  SW.resolveTurn(B2, 'strike', 'strike', SW.mulberry32(4));
  assert.ok(B2.p.focus > 0 && B2.e.focus > 0, 'trading blows builds focus');
});

test('quick duel: scorpion meets a spider at the same level, and it is a real fight', () => {
  const sc = SW.makeBug('scorpion', 6, 1), sp = SW.makeBug('spider', 4);
  const r1 = SW.duelFor(sc), r2 = SW.duelFor(sp), r3 = SW.duelFor(SW.makeBug('beetle', 3));
  assert.equal(r1.sp, 'spider'); assert.equal(r1.level, 6);
  assert.equal(r2.sp, 'scorpion'); assert.equal(r2.level, 4);
  assert.equal(r3.sp, 'spider', 'other bugs meet the signature spider');
  // same rules as every other fight: battles end, and neither side wins every time
  let pWins = 0, turns = 0;
  for (let i = 0; i < 300; i++) {
    const B = SW.newBattle(SW.makeBug('scorpion', 6, 1), SW.duelFor(SW.makeBug('scorpion', 6, 1)));
    const rng = SW.mulberry32(1000 + i);
    while (!B.over && B.turn < 60) SW.resolveTurn(B, SW.aiMove(B, 'p', rng), SW.aiMove(B, 'e', rng), rng);
    assert.ok(B.over, 'duel ends'); if (B.winner === 'p') pWins++; turns += B.turn;
  }
  console.log(`   scorpion vs rival spider (both AI) win rate: ${(pWins / 300).toFixed(2)}, avg turns ${(turns / 300).toFixed(1)}`);
  assert.ok(pWins > 30 && pWins < 270, 'the duel is contested');
});

console.log(`\n${n} tests passed`);
