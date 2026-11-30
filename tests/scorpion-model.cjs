'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const original=fs.readFileSync(path.join(root,'SWARMBORN.html'),'utf8');
const current=fs.readFileSync(path.join(root,'pwa/index.html'),'utf8');
const THREE=require('../pwa/vendor/three.min.js');
const extract=(s,id)=>s.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const mod={exports:{}};new Function('module','exports',extract(original,'engine'))(mod,mod.exports);
const SW=mod.exports;
function modelFactory(html,reduced=false) {
  const scene=extract(html,'scene3d').split('// three.js loads async.')[0];
  const marker='return { ok: true, Arena, Viewer, setQuality };';
  assert(scene.includes(marker));
  const context={THREE,SW,window:{THREE,matchMedia:()=>({matches:reduced})},
    matchMedia:()=>({matches:reduced}),document:{createElement:()=>({getContext:()=>({})})}};
  vm.createContext(context);
  return vm.runInContext(scene.replace(marker,'return { ok: true, buildBug, animateIdle };')+'\nmakeG3()',context);
}
const old=modelFactory(original), now=modelFactory(current), calm=modelFactory(current,true);
function meshStats(b){
  let meshes=0, triangles=0;
  b.root.updateMatrixWorld(true);
  b.root.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;triangles+=(g.index?g.index.count:g.attributes.position.count)/3;
    assert(o.matrixWorld.elements.every(Number.isFinite));
  });
  const box=new THREE.Box3().setFromObject(b.root);
  assert(!box.isEmpty());assert([...box.min.toArray(),...box.max.toArray()].every(Number.isFinite));
  return {meshes,triangles,min:box.min.toArray(),max:box.max.toArray()};
}
function dispose(b){const seen=new Set();b.root.traverse(o=>{if(o.isMesh&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose()}});for(const m of b.mats)m.dispose()}
const look=SW.SPECIES.scorpion.look;
for(let stage=0;stage<3;stage++){
  const b=now.buildBug(look,stage), stats=meshStats(b);
  assert.equal(b.root.userData.modelId,'scorpion-v2');
  assert.equal(b.legs.length,8);
  assert.equal(b.scorpionRig.fingers.length,4);
  let tailMeshCount=0; b.scorpionRig.tail.traverse(o=>{if(o.isMesh)tailMeshCount++}); assert.equal(tailMeshCount,13); assert.equal(b.scorpionRig.tailJoints.length,5);
  assert.equal(b.root.scale.x,1+stage*.12);
  assert(stats.triangles<=20000,'triangle budget');
  assert(stats.min[0]>=-.66 && stats.max[0]<=.72 && stats.min[1]>=-.03 && stats.max[1]<=.76 && stats.max[2]<=.43,'arena footprint');
  const before=b.scorpionRig.tail.rotation.z;now.animateIdle(b,.7);assert.notEqual(b.scorpionRig.tail.rotation.z,before);
  console.log('PASS scorpion stage',stage,JSON.stringify(stats));dispose(b);
}
const still=calm.buildBug(look,0);calm.animateIdle(still,1);assert.equal(still.scorpionRig.tail.rotation.z,0);const angle=still.scorpionRig.fingers[0].pivot.rotation.y;calm.animateIdle(still,2);assert.equal(still.scorpionRig.fingers[0].pivot.rotation.y,angle);dispose(still);
console.log('PASS reduced-motion tail and pincer idle');
let checked=0;
function unchanged(l,stage){const a=old.buildBug(l,stage),b=now.buildBug(l,stage);assert.deepEqual(meshStats(a),meshStats(b));assert(!b.scorpionRig);dispose(a);dispose(b);checked++}
for(const id of SW.SPECIES_IDS)if(id!=='scorpion'&&id!=='spider')for(let s=0;s<3;s++)unchanged(SW.SPECIES[id].look,s);
for(const a of SW.SPECIES_IDS)for(const b of SW.SPECIES_IDS)unchanged(SW.bugLook(SW.splice(SW.makeBug(a),SW.makeBug(b))),0);
assert.equal(checked,102);
console.log('PASS all 21 untouched evolution forms and 81 ordered hybrid shapes unchanged (Spider V2 checked separately)');
