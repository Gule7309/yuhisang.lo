'use strict';
/* Own static server + Chromium stay in one process, also inside isolated executors. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(ROOT,'artifacts/uiqa/universe');
fs.mkdirSync(OUT,{recursive:true});
const TYPES={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript',
 '.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname);
 let file=path.resolve(ROOT,'.'+pathname.replace(/^\/yuhisang.lo(?=\/)/,''));
 if(file!==ROOT&&!file.startsWith(ROOT+path.sep)){res.writeHead(403);res.end();return;}
 try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
   res.setHeader('Content-Type',TYPES[path.extname(file)]||'application/octet-stream');
   res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end('Not found');}
});
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const BASE='http://127.0.0.1:'+server.address().port+'/yuhisang.lo';
 const browser=await chromium.launch({executablePath:process.env.PORTFOLIO_BROWSER||'/usr/bin/google-chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle','--in-process-gpu','--no-zygote']});
 const results=[],errors=[],screenshots=[];
 const assertState=(page,state)=>page.waitForFunction(s=>window.universeDiagnostics?.state===s,state,{timeout:15000});
 const shot=async(page,name)=>{
   if(!name.startsWith('approach')&&await page.evaluate(()=>Boolean(window.universeDiagnostics))){
     await page.waitForFunction(()=>window.universeDiagnostics?.cameraSettled,{timeout:8000});
   }
   const file=path.join(OUT,name+'.png');await page.screenshot({path:file,animations:'disabled'});screenshots.push(file);
 };
 try{
  for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
   const mobile=viewport.width<600;
   const context=await browser.newContext({viewport,deviceScaleFactor:1,reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile});
   const page=await context.newPage();
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(BASE+'/universe/?qa=1#planet=authority-aware-agents&lang='+(mobile?'zh':'en'));
   await page.waitForFunction(()=>document.body.dataset.ready==='true');
   await assertState(page,'docked');await page.waitForTimeout(350);
   await shot(page,'docked-'+viewport.width);
   assert.match(await page.locator('#surface-name').textContent(),/Authority/);
   await page.locator('#surface-action').click();await assertState(page,'exploring');
   assert.equal((await page.evaluate(()=>window.universeDiagnostics)).actorVisible,true);
   await page.locator('#universe-canvas').focus();
   const before=await page.evaluate(()=>window.universeDiagnostics.normal);
   await page.keyboard.down('d');
   try{await page.waitForFunction(start=>Math.hypot(...window.universeDiagnostics.normal.map((v,i)=>v-start[i]))>.02,before,{timeout:10000});}
   finally{await page.keyboard.up('d');}
   const after=await page.evaluate(()=>window.universeDiagnostics.normal);
   assert.ok(Math.hypot(...after.map((v,i)=>v-before[i]))>.02,'Spherical keyboard movement');
   assert.ok(Math.abs(Math.hypot(...after)-1)<1e-8,'Actor remains on sphere');
   await shot(page,'exploration-'+viewport.width);
   const diagnostics=await page.evaluate(()=>window.universeDiagnostics);
   assert.ok(diagnostics.renderCalls<180,'Bounded draw calls after static batching');
   // Accessible list can lead the character to a real 3D place.
   await page.locator('#surface-action').click();
   await page.locator('[data-walk="experiment"]').click();
   await page.waitForFunction(()=>document.querySelector('#panel').open,{timeout:30000}).catch(async error=>{
     console.error('Navigation diagnostics',await page.evaluate(()=>({scene:window.universeDiagnostics,message:document.querySelector('#announcement').textContent})));
     await shot(page,'navigation-failure');throw error;
   });
   assert.equal(await page.locator('#experiment-toggle').count(),1);
   await page.locator('#experiment-toggle').check();await page.locator('#confirm-experiment').click();
   assert.equal((await page.evaluate(()=>window.universeDiagnostics)).experiment,true);
   await page.waitForFunction(()=>window.universeDiagnostics?.papersX>.5,null,{timeout:15000});
   assert.ok((await page.evaluate(()=>window.universeDiagnostics)).papersX>.5,'Documents visibly reach the authorized workspace');
   await page.locator('#reset-experiment').click();
   assert.equal((await page.evaluate(()=>window.universeDiagnostics)).experiment,false);
   await shot(page,'experiment-'+viewport.width);
   await page.locator('#close-panel').click();
   // Direct read is also available without walking or solving a puzzle.
   await page.locator('#surface-action').click();await page.locator('[data-read="tower"]').click();
   await page.locator('[data-go="when2ask"]').click();
   await page.waitForFunction(()=>window.universeDiagnostics?.planet==='when2ask'&&window.universeDiagnostics.state==='docked',{timeout:15000});
   await page.locator('#surface-action').click();await assertState(page,'exploring');
   await page.locator('#surface-action').click();await page.locator('[data-read="experiment"]').click();
   await page.locator('#experiment-toggle').check();await page.locator('#confirm-experiment').click();
   await page.waitForFunction(()=>window.universeDiagnostics?.missingCandidateVisible===true,null,{timeout:10000});
   assert.equal((await page.evaluate(()=>window.universeDiagnostics)).missingCandidateVisible,true);
   assert.match(await page.locator('#experiment-result').textContent(),mobile?/不代表模型/:/does not establish/);
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#panel').evaluate(el=>el.open),false);
   await page.locator('#universe-back').click();await assertState(page,'orbit');
   await shot(page,'orbit-'+viewport.width);
   // All published categories, including ideas and home, are real destinations.
   await page.locator('#worlds-button').click();await page.locator('[data-filter="project"]').click();
   await page.locator('[data-select="pixelfit"]').click();await page.locator('#travel-button').click();
   await assertState(page,'docked');await page.locator('#surface-read').click();
   assert.match(await page.locator('#panel-title').textContent(),/PixelFit/);
   assert.equal(await page.locator('.project-preview').count(),1);
   await page.locator('#close-panel').click();
   await page.locator('#universe-back').click();
   await page.locator('#worlds-button').click();await page.locator('#world-search').fill('unlikely-no-results');
   assert.equal(await page.locator('#world-results .world-item').count(),0);
   await page.locator('#world-search').fill('');await page.locator('[data-filter="idea"]').click();
   assert.equal(await page.locator('#world-results .world-item').count(),2);
   await page.keyboard.press('Escape');
   // Repeated travel releases detailed world resources.
   const memories=[];
   for(let i=0;i<5;i++){
     await page.locator('#travel-button').click();await assertState(page,'docked');
     memories.push((await page.evaluate(()=>window.universeDiagnostics)).geometries);
     await page.locator('#universe-back').click();await assertState(page,'orbit');
   }
   assert.ok(Math.max(...memories)-Math.min(...memories)<=1,'No geometry accumulation over repeated journeys');
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert.ok(overflow<=1);
   results.push({viewport,journey:'PASS',geometryCounts:memories,diagnostics});
   await context.close();
  }
  // A 320px viewport must retain usable controls and a legible fallback.
  const small=await browser.newPage({viewport:{width:320,height:700},reducedMotion:'reduce'});
  await small.goto(BASE+'/universe/?qa=1');await small.waitForFunction(()=>document.body.dataset.ready==='true');
  await shot(small,'orbit-320');
  assert.ok(await small.locator('#travel-button').isVisible());
  await small.close();
  // Real animation path, with controls used to interrupt safely.
  const animated=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  await animated.goto(BASE+'/universe/?qa=1#planet=authority-aware-agents');
  await animated.waitForFunction(()=>window.universeDiagnostics?.state==='approaching');
  await animated.waitForTimeout(1200);await shot(animated,'approach-animated');
  await animated.locator('#surface-action').click();await assertState(animated,'docked');
  await animated.locator('#surface-action').click();await assertState(animated,'exploring');
  await animated.locator('#settings-button').click();await animated.locator('#joystick-toggle').check();
  await animated.locator('#quality-select').selectOption('low');await animated.locator('#close-panel').click();
  assert.equal((await animated.evaluate(()=>window.universeDiagnostics)).pixelRatio,.75,'Light quality uses the lowest rendering cap');
  assert.equal(await animated.locator('#joystick').isVisible(),true);
  const pad=await animated.locator('#joystick').boundingBox();
  const beforePad=await animated.evaluate(()=>window.universeDiagnostics.normal);
  await animated.mouse.move(pad.x+pad.width/2,pad.y+pad.height/2);await animated.mouse.down();
  await animated.mouse.move(pad.x+pad.width/2-20,pad.y+pad.height/2);
  try{await animated.waitForFunction(start=>Math.hypot(...window.universeDiagnostics.normal.map((v,i)=>v-start[i]))>.01,beforePad,{timeout:10000});}
  finally{await animated.mouse.up();}
  const afterPad=await animated.evaluate(()=>window.universeDiagnostics.normal);
  assert.ok(Math.hypot(...afterPad.map((v,i)=>v-beforePad[i]))>.01,'Touch movement pad drives spherical walking');
  await shot(animated,'joystick');
  await animated.close();
  // WebGL unavailable is a normal, usable reading mode.
  const fallback=await browser.newPage({viewport:{width:390,height:844}});
  await fallback.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return /^webgl/.test(type)?null:get.call(this,type,...args);};
  });
  await fallback.goto(BASE+'/universe/');
  await fallback.waitForFunction(()=>document.body.dataset.ready==='fallback');
  assert.ok(await fallback.locator('#fallback-links a').count()>=3);await shot(fallback,'fallback');
  await fallback.close();
  // A failed engine fetch must not strand the user on an infinite loading screen.
  const missing=await browser.newPage();
  await missing.route('**/vendor/**',r=>r.abort());
  await missing.goto(BASE+'/universe/');await missing.waitForFunction(()=>document.body.dataset.ready==='fallback');
  await missing.close();
  // Existing homepage retains its ordinary payload and now has working entry links.
  const home=await browser.newPage({viewport:{width:390,height:844}});
  const resources=[];home.on('request',r=>resources.push(r.url()));
  await home.goto(BASE+'/');await home.waitForFunction(()=>document.querySelector('#site-status').hidden);
  assert.equal(resources.filter(u=>u.includes('/universe/vendor/')||u.includes('/universe-data.json')).length,0);
  await home.locator('#universe').scrollIntoViewIfNeeded();await shot(home,'homepage-entry');
  await home.locator('.universe-preview').click();await home.waitForFunction(()=>document.body.dataset.ready==='true');
  await home.locator('#portfolio-link').click();await home.waitForFunction(()=>document.querySelector('#site-status')?.hidden);
  await home.waitForTimeout(300);assert.ok(await home.evaluate(()=>scrollY)>300,'Return restores reading location');
  await home.close();
  assert.deepEqual(errors,[],'No unexpected browser errors');
  fs.writeFileSync(path.join(OUT,'journey-results.json'),JSON.stringify({
    result:'PASS',environment:'Headless Chromium / software WebGL; mobile viewport emulation, not physical phone performance',
    cases:results,screenshots,errors
  },null,2)+'\n');
  console.log(JSON.stringify({result:'PASS',cases:results,shots:screenshots.length},null,2));
 }finally{await browser.close();server.close();}
}
if(require.main===module)main().catch(error=>{console.error(error);server.close();process.exitCode=1;});
module.exports={server};
