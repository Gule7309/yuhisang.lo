const {server}=require('./capture_universe_qa.cjs');
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.PORTFOLIO_BROWSER||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle','--in-process-gpu','--no-zygote']});
 const results=[],errors=[],dir=path.resolve('artifacts/uiqa/universe-art');fs.mkdirSync(dir,{recursive:true});
 try{
  const planets=JSON.parse(fs.readFileSync('content/universe-data.json')).planets;
  for(const p of planets){
   const page=await browser.newPage({viewport:{width:1000,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/yuhisang.lo/universe/?qa=1#planet='+p.slug);
   await page.waitForFunction(()=>window.universeDiagnostics?.state==='docked');
   await page.locator('#surface-action').click();await page.waitForFunction(()=>window.universeDiagnostics?.state==='exploring'&&window.universeDiagnostics?.cameraSettled);
   await page.locator('#universe-canvas').blur();
   await page.screenshot({path:path.join(dir,p.slug+'.png')});
   const d=await page.evaluate(()=>window.universeDiagnostics);
   assert.ok(d.renderCalls<180,p.slug+': static detail must remain batched');
   const picks=await page.evaluate(async planet=>{
    const T=await import('./vendor/three.module.js');
    const {makeWorld,releaseWorld,LANDMARKS}=await import('./models.mjs');
    const w=makeWorld(planet,1,true);w.root.updateMatrixWorld(true);
    try{return LANDMARKS.map(l=>{
      const n=new T.Vector3(...l.normal),ray=new T.Raycaster(n.clone().multiplyScalar(w.radius+10),n.clone().negate());
      const h=ray.intersectObject(w.root,true)[0];
      return {expected:l.id,actual:h?.object.userData.landmark||h?.object.userData.landmarkFaces?.[h.faceIndex]||null};
    });}finally{releaseWorld(w);}
   },p);
   for(const pick of picks)assert.equal(pick.actual,pick.expected,p.slug+': merged mesh retains clickable landmark identity');
   // Every authored biome must still allow the guided walk to its main landmark.
   await page.locator('#surface-action').click();await page.locator('[data-walk="station"]').click();
   await page.waitForFunction(()=>document.querySelector('#panel').open,null,{timeout:30000});
   results.push({slug:p.slug,calls:d.renderCalls,triangles:d.triangles,stationWalk:'PASS',landmarkPicks:picks});
   await page.close();console.log(JSON.stringify(results.at(-1)));
  }
  if(errors.length)throw Error(errors.join('\n'));
  fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify({results,errors},null,2));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
