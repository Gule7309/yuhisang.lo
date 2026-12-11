const test=require('node:test');
const assert=require('node:assert/strict');
const api=import('../universe/journey.mjs');
const planets=[{slug:'home'},{slug:'when2ask'}];
const point={normal:[0,0,1],quaternion:[0,0,0,1],heading:.5};
test('local checkpoints restore known worlds and normalize finite positions',async()=>{
 const {readJourney,saveJourney,JOURNEY_KEY}=await api;const values=new Map();
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const saved={version:1,mode:'surface',selected:'when2ask',positions:{when2ask:point,unknown:point}};
 assert.equal(saveJourney(storage,saved),true);assert.ok(values.has(JOURNEY_KEY));
 const result=readJourney(storage,planets);
 assert.deepEqual(result.positions,{when2ask:point});assert.equal(result.selected,'when2ask');
 values.set(JOURNEY_KEY,JSON.stringify({...saved,positions:{home:{...point,normal:[0,0,1.2]}}}));
 assert.deepEqual(readJourney(storage,planets).positions.home.normal,[0,0,1]);
});
test('corrupt, unknown and obsolete checkpoints cannot redirect or place the actor',async()=>{
 const {readJourney}=await api;
 for(const raw of ['bad JSON','null',JSON.stringify({version:0}),JSON.stringify({version:1,mode:'surface',selected:'../../admin'})]){
  assert.equal(readJourney({getItem:()=>raw},planets).selected,null);
 }
 for(const normal of [[0,0,0],[0,0,999],[0,0,'1'],[1,2],null]){
  const raw=JSON.stringify({version:1,mode:'surface',selected:'home',positions:{home:{...point,normal}}});
  assert.deepEqual(readJourney({getItem:()=>raw},planets).positions,{});
 }
});
test('blocked browser storage leaves the journey usable',async()=>{
 const {readJourney,saveJourney}=await api;
 const blocked={getItem(){throw Error('denied');},setItem(){throw Error('quota');}};
 assert.equal(readJourney(blocked,planets).mode,'orbit');assert.equal(saveJourney(blocked,{}),false);
});
