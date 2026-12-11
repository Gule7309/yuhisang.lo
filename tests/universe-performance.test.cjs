const test=require('node:test'),assert=require('node:assert/strict');
const policy=import('../universe/performance.mjs');
test('adaptation still responds after a long initially smooth visit',async()=>{
 const {AdaptiveResolution}=await policy,p=new AdaptiveResolution();
 for(let i=0;i<720;i++)p.observe(1000/60);assert.equal(p.ratio,1.35);
 for(let i=0;i<200;i++)p.observe(33.34);assert.ok(p.ratio<1.35);
});
test('very slow active frames are counted and adaptation has a floor',async()=>{
 const {AdaptiveResolution}=await policy,p=new AdaptiveResolution();
 for(let i=0;i<100;i++)p.observe(350);assert.equal(p.ratio,.75);
 for(let i=0;i<100;i++)p.observe(900);assert.equal(p.ratio,.75);
});
test('one exceptional frame per otherwise smooth window does not blur the scene',async()=>{
 const {AdaptiveResolution}=await policy,p=new AdaptiveResolution();
 for(let window=0;window<10;window++){p.observe(1000);for(let i=0;i<120;i++)p.observe(1000/60);}
 assert.equal(p.ratio,1.35);
});
test('pause resets sampling without increasing an already reduced resolution',async()=>{
 const {AdaptiveResolution}=await policy,p=new AdaptiveResolution();
 for(let i=0;i<200;i++)p.observe(33.34);const ratio=p.ratio;
 p.resetWindow();for(let i=0;i<720;i++)p.observe(1000/60);assert.equal(p.ratio,ratio);
});
