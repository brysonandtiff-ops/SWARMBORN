'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname,'..');
const pwa = path.join(root,'pwa');
const read = p=>fs.readFileSync(path.join(root,p));
const blob = b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const original = read('SWARMBORN.html');
assert.equal(blob(original),'8277802846ce3f443980575b126e5b2966b2d1cf');
console.log('PASS original game blob');
const app = read('pwa/index.html').toString('utf8');
for (const id of ['engine','scene3d','ui']) {
  const extract = s=>s.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
  let actual = extract(app);
  if (id === 'scene3d') {
    const spiderParent = require('node:child_process').execFileSync('git',['show','f80e403b7e3ef0726b367bd1a42119ac7bc3e06d:pwa/index.html'],{cwd:root,encoding:'utf8'});
    assert.equal((actual.match(/\/\* SPIDER_V2_BEGIN \*\//g)||[]).length,1);
    actual=actual.replace(/^  \/\* SPIDER_V2_BEGIN \*\/[\s\S]*?^  \/\* SPIDER_V2_END \*\/\n/m,'')
      .replace(/^    \/\* SPIDER_V2_DISPATCH \*\/.*\n/m,'')
      .replace(/^    \/\* SPIDER_V2_IDLE_BEGIN \*\/[\s\S]*?^    \/\* SPIDER_V2_IDLE_END \*\/\n/m,'');
    assert.equal(actual,extract(spiderParent,'scene3d'),'Spider-only source scope');
    const parent = require('node:child_process').execFileSync('git',['show','d7e928b53d18f4d0da68b78f135803a9987c5c23:pwa/index.html'],{cwd:root,encoding:'utf8'});
    const reverse = t=>t.replace("const legs = [], wings = [], fingers = [], hands = [];","const legs = [], wings = [], fingers = [];")
      .replace("body.add(hand); hands.push(hand);","body.add(hand);")
      .replace("scorpionRig: { tail, fingers, hands, tailJoints }","scorpionRig: { tail, fingers }")
      .replace(/^    \/\* SCORPION_COMBAT_CHAIN_BEGIN \*\/[\s\S]*?^    \/\* SCORPION_COMBAT_CHAIN_END \*\/\n/m,"")
      .replace(/^  \/\* SCORPION_COMBAT_POSE_BEGIN \*\/[\s\S]*?^  \/\* SCORPION_COMBAT_POSE_END \*\/\n/m,"")
      .replace(/^          \/\* SCORPION_COMBAT_FRAME_BEGIN \*\/[\s\S]*?^          \/\* SCORPION_COMBAT_FRAME_END \*\/\n/m,"")
      .replace(/^ *\/\* SCORPION_COMBAT_(RESET|ACTIVE|OFFSET|APPLY) \*\/.*\n/gm,"")
      .replace("/* SCORPION_COMBAT_DURATION */ F.anims.push({ kind, t0: performance.now(), dur: (F.b.scorpionRig && SCORPION_CLIPS[kind]) || DUR[kind] || 400 });","F.anims.push({ kind, t0: performance.now(), dur: DUR[kind] || 400 });");
    actual=reverse(actual);
    assert.equal(actual,extract(parent,'scene3d'),'Animation-only change relative to Scorpion V2');
    assert.equal((actual.match(/\/\* SCORPION_V2_BEGIN \*\//g)||[]).length,1);
    actual = actual.replace(/^  \/\* SCORPION_V2_BEGIN \*\/[\s\S]*?^  \/\* SCORPION_V2_END \*\/\n/m,'')
      .replace(/^    \/\* SCORPION_V2_DISPATCH \*\/.*\n/m,'')
      .replace(/^    \/\* SCORPION_V2_IDLE_BEGIN \*\/[\s\S]*?^    \/\* SCORPION_V2_IDLE_END \*\/\n/m,'');
  }
  assert.equal(actual,extract(original.toString('utf8')),id);
  new Function(extract(app));
}
console.log('PASS exact original game/UI scripts and unchanged scene outside isolated scorpion upgrade');
const deps = JSON.parse(read('pwa/dependencies.json'));
for (const dep of deps) assert.equal(blob(read(dep.destination)),dep.blob,dep.destination);
assert.equal(deps.length,11);
console.log('PASS all 11 dependency and licence blobs');
const manifest = JSON.parse(read('pwa/manifest.webmanifest'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.scope,'./');
assert.equal(manifest.start_url,'./index.html');
for (const icon of manifest.icons) {
  const b = fs.readFileSync(path.resolve(pwa,icon.src));
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(b.readUInt32BE(16),Number(icon.sizes.split('x')[0]));
  assert.equal(b.readUInt32BE(20),Number(icon.sizes.split('x')[1]));
}
console.log('PASS manifest and 3 PNG icon headers');
const sw = read('pwa/sw.js').toString('utf8');
const entries = [...sw.match(/const CORE = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
assert.equal(new Set(entries).size,15);
for (const entry of entries) assert(fs.statSync(path.resolve(pwa,entry)).isFile(),entry);
assert(entries.includes(manifest.start_url));
assert(!/https?:\/\/(?:fonts\.googleapis|fonts\.gstatic|cdnjs\.cloudflare)/.test(app));
console.log('PASS all 15 precache paths exist; external runtime CDN removed');
