'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'), current=fs.readFileSync(path.join(root,'pwa/index.html'),'utf8');
const baseline=cp.execFileSync('git',['show','d7e928b53d18f4d0da68b78f135803a9987c5c23:pwa/index.html'],{cwd:root,encoding:'utf8'});
const THREE=require('../pwa/vendor/three.min.js');
const extract=(s,id)=>s.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const mod={exports:{}};new Function('module','exports',extract(current,'engine'))(mod,mod.exports);
const SW=mod.exports;
function factory(html,newVersion){
  const scene=extract(html,'scene3d').split('// three.js loads async.')[0];
  const context={THREE,SW,window:{THREE,matchMedia:()=>({matches:false})},matchMedia:()=>({matches:false}),document:{createElement:()=>({getContext:()=>({})})}};
  vm.createContext(context);
  return vm.runInContext(scene.replace('return { ok: true, Arena, Viewer, setQuality };',newVersion?'return { buildBug,animateIdle,scorpionPose,applyScorpionPose,SCORPION_CLIPS };':'return { buildBug,animateIdle };')+'\nmakeG3()',context);
}
const old=factory(baseline,false),now=factory(current,true),look=SW.SPECIES.scorpion.look;
const serial=x=>JSON.stringify(x), rest={x:0,y:0,tail:0,bend:0,pinch:0,lift:0};
const near=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<eps, a+' != '+b);
const matrices=b=>{b.root.updateMatrixWorld(true);const out=[];b.root.traverse(o=>{if(o.isMesh)out.push(o.matrixWorld.elements.slice())});return out};
const equalMatrices=(a,b)=>{assert.equal(a.length,b.length);a.forEach((m,i)=>m.forEach((x,j)=>near(x,b[i][j])))};
const dispose=b=>{const seen=new Set();b.root.traverse(o=>{if(o.isMesh&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose()}});for(const m of b.mats)m.dispose()};
assert.equal(serial(now.SCORPION_CLIPS),serial({lunge:380,special:640,guard:1100,win:1500}));
for(const kind of Object.keys(now.SCORPION_CLIPS)){
  for(const q of [-1,0,1,2,NaN])assert.equal(serial(now.scorpionPose(kind,q)),serial(rest));
  for(let i=0;i<=100;i++){
    const q=i/100,p=now.scorpionPose(kind,q);assert(Object.values(p).every(Number.isFinite));
    assert(Math.abs(p.tail)<=1.2&&Math.abs(p.bend)<=.25&&Math.abs(p.pinch)<=.5&&Math.abs(p.lift)<=.5);
    assert(p.x>=-.11&&p.x<=.57&&p.y>=0&&p.y<=.06);
    assert.equal(serial(now.scorpionPose(kind,q,true)),serial(rest));
  }
}
assert(now.scorpionPose('lunge',.22).pinch<0);assert(now.scorpionPose('lunge',.48).pinch>.3);
assert(now.scorpionPose('special',.24).tail>0);assert(now.scorpionPose('special',.5).tail<-.9);assert(now.scorpionPose('special',.5).bend<-.15);
assert(now.scorpionPose('guard',.5).x<0);assert(now.scorpionPose('guard',.5).pinch>0);
assert(now.scorpionPose('win',.23).lift>.4);assert(now.scorpionPose('win',.44).lift<.3);
console.log('PASS four distinct finite clips, action-specific peaks and reduced-motion poses');
for(let stage=0;stage<3;stage++){
  const a=old.buildBug(look,stage),b=now.buildBug(look,stage);
  equalMatrices(matrices(a),matrices(b));
  assert.equal(b.scorpionRig.tailJoints.length,5);assert.equal(b.scorpionRig.hands.length,2);
  for(let i=1;i<5;i++)assert.equal(b.scorpionRig.tailJoints[i].parent,b.scorpionRig.tailJoints[i-1]);
  now.animateIdle(b,0);
  const idle=matrices(b);
  for(const kind of Object.keys(now.SCORPION_CLIPS)){
    for(let i=0;i<=100;i++){
      now.animateIdle(b,0);
      now.applyScorpionPose(b,now.scorpionPose(kind,i/100));
      const mats=matrices(b);assert(mats.every(m=>m.every(Number.isFinite)));
      if(i===0||i===100)equalMatrices(idle,mats);
    }
    now.animateIdle(b,0);equalMatrices(idle,matrices(b));
  }
  console.log('PASS stage',stage,'identical rest mesh transforms; 4 x 101 pose samples; reset to idle; connected tail');
  dispose(a);dispose(b);
}
const ant=now.buildBug(SW.SPECIES.ant.look,0),before=matrices(ant);now.applyScorpionPose(ant,now.scorpionPose('special',.5));equalMatrices(before,matrices(ant));dispose(ant);
console.log('PASS non-scorpion unaffected by pose application');
