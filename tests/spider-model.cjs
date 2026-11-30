'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const current=fs.readFileSync(path.join(root,'pwa/index.html'),'utf8');
const baseline=cp.execFileSync('git',['show','f80e403b7e3ef0726b367bd1a42119ac7bc3e06d:pwa/index.html'],{cwd:root,encoding:'utf8'});
const THREE=require('../pwa/vendor/three.min.js');
const extract=(s,id)=>s.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const mod={exports:{}};new Function('module','exports',extract(current,'engine'))(mod,mod.exports);
const SW=mod.exports;
function factory(html,reduced=false){
  const scene=extract(html,'scene3d').split('// three.js loads async.')[0];
  const ctx={THREE,SW,window:{THREE,matchMedia:()=>({matches:reduced})},matchMedia:()=>({matches:reduced}),document:{createElement:()=>({getContext:()=>({})})}};
  vm.createContext(ctx);
  return vm.runInContext(scene.replace('return { ok: true, Arena, Viewer, setQuality };','return {buildBug,animateIdle};')+'\nmakeG3()',ctx);
}
const old=factory(baseline),now=factory(current),calm=factory(current,true);
function stats(b){
  let meshes=0,triangles=0;const matrices=[];
  b.root.updateMatrixWorld(true);
  b.root.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;triangles+=(g.index?g.index.count:g.attributes.position.count)/3;
    assert(o.matrixWorld.elements.every(Number.isFinite));matrices.push(o.matrixWorld.elements.slice());
  });
  const box=new THREE.Box3().setFromObject(b.root);assert(!box.isEmpty());
  return {meshes,triangles,min:box.min.toArray(),max:box.max.toArray(),matrices};
}
function dispose(b){const seen=new Set();b.root.traverse(o=>{if(o.isMesh&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose()}});for(const m of b.mats)m.dispose()}
const look=SW.SPECIES.spider.look;
for(let stage=0;stage<3;stage++){
  const b=now.buildBug(look,stage),s=stats(b);
  assert.equal(b.root.userData.modelId,'spider-v2');
  assert.equal(b.legs.length,8);assert.equal(b.spiderRig.joints.length,8);assert.equal(b.root.scale.x,1+stage*.12);
  assert(s.triangles<=24000&&s.meshes<=140,'triangle/draw-call budget');
  assert(s.min[0]>=-.55&&s.max[0]<=.55&&s.min[1]>=-.03&&s.max[1]<=.55&&s.min[2]>=-.5&&s.max[2]<=.5,'arena footprint');
  for(const j of b.spiderRig.joints){assert.equal(j.knee.parent,j.hip);assert.equal(j.ankle.parent,j.knee)}
  const patch=b.body.children.find(o=>o.isMesh&&o.geometry.attributes.position.count===65);
  assert(patch&&patch.geometry.attributes.normal.getY(0)>.7,'curved diamond outward normal');
  const rest=JSON.stringify(s.matrices);
  now.animateIdle(b,.71);assert.notEqual(JSON.stringify(stats(b).matrices),rest);
  for(let i=0;i<32;i++) {now.animateIdle(b,i/13);stats(b)}
  const c=calm.buildBug(look,stage);const still=JSON.stringify(stats(c).matrices);calm.animateIdle(c,1.7);assert.equal(JSON.stringify(stats(c).matrices),still);
  console.log('PASS spider stage '+stage+' '+JSON.stringify({meshes:s.meshes,triangles:s.triangles,min:s.min,max:s.max,legs:8,joints:24}));
  dispose(b);dispose(c);
}
let checked=0;
function same(look,stage){const a=old.buildBug(look,stage),b=now.buildBug(look,stage);assert.equal(JSON.stringify(stats(a)),JSON.stringify(stats(b)));assert(!b.spiderRig);dispose(a);dispose(b);checked++}
for(const id of SW.SPECIES_IDS)if(id!=='spider')for(let s=0;s<3;s++)same(SW.SPECIES[id].look,s);
for(const a of SW.SPECIES_IDS)for(const b of SW.SPECIES_IDS)same(SW.bugLook(SW.splice(SW.makeBug(a),SW.makeBug(b))),0);
assert.equal(checked,105);
console.log('PASS 24 non-spider evolution models, including all scorpions, and 81 ordered hybrids exactly preserved');
