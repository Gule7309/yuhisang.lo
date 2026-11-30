const test=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const core=import(pathToFileURL(path.join(__dirname,'../universe/core.mjs')));

test('sphere interpolation remains finite and unit length, including antipodes',async()=>{
 const {slerp,norm}=await core;
 for(const end of [[0,1,0],[0,-1,0],[1,0,0],[0,0,-1]]){
  for(let i=0;i<=20;i++){const p=slerp([0,0,1],end,i/20);
   assert.ok(p.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...p)-1)<1e-8);}
 }
});
test('path finds an alternate route without crossing a spherical obstacle',async()=>{
 const {radial,navigationGraph,findPath,segmentClear}=await core;
 const obstacles=[{normal:radial(0,0),radius:.32}],start=radial(0,-45),end=radial(0,45);
 assert.equal(segmentClear(start,end,obstacles),false);
 const route=findPath(start,end,navigationGraph(obstacles));assert.ok(route?.length>=2);
 let previous=start;for(const p of route){assert.ok(segmentClear(previous,p,obstacles));previous=p;}
 assert.equal(findPath(start,radial(0,0),navigationGraph(obstacles)),null);
});
test('growth is bounded, nonnegative, and responsive to all three sources',async()=>{
 const {growth}=await core;
 assert.equal(growth(0,0,0).scale,1);
 assert.ok(growth(1,0,0).scale>1);assert.ok(growth(0,1,0).scale>1);assert.ok(growth(0,0,1).scale>1);
 assert.ok(Math.abs(growth(999,999,999999).scale-1.32)<1e-9);
 assert.equal(growth(-4,-5,-9).scale,1);assert.equal(growth(NaN,null,undefined).scale,1);
});
test('state guards reject duplicate disembark and unsafe departure',async()=>{
 const {canTransition}=await core;
 assert.equal(canTransition('docked','disembarking'),true);
 assert.equal(canTransition('disembarking','disembarking'),false);
 assert.equal(canTransition('exploring','launching'),false);
 assert.equal(canTransition('exploring','boarding'),true);
});
test('deep links accept only known destinations',async()=>{
 const {planetFromHash}=await core;const planets=[{slug:'when2ask'}];
 assert.equal(planetFromHash('#planet=when2ask&lang=zh',planets),planets[0]);
 assert.equal(planetFromHash('#planet=../../admin',planets),null);
});
test('every guided landmark entry is outside the collision footprint',async()=>{
 const {LANDMARKS}=await import('../universe/models.mjs');
 const {walkable}=await core;
 const obstacles=LANDMARKS.map(l=>({normal:l.normal,radius:l.radius}));
 for(const place of LANDMARKS)assert.ok(walkable(place.entry,obstacles),place.id+' entry must remain reachable');
});
