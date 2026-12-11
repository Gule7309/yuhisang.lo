'use strict';
const {server}=require('./capture_universe_qa.cjs');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=path.resolve('artifacts/uiqa/universe-journey');fs.mkdirSync(out,{recursive:true});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/yuhisang.lo/universe/';
 const browser=await chromium.launch({executablePath:process.env.PORTFOLIO_BROWSER||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle','--in-process-gpu','--no-zygote']});
 const results=[],errors=[];
 const state=(page,value)=>page.waitForFunction(s=>window.universeDiagnostics?.state===s,value,{timeout:45000});
 const choose=async(page,slug)=>{await page.locator('#worlds-button').click();await page.locator('[data-select="'+slug+'"]').click();};
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:width===390?844:1000},deviceScaleFactor:1,isMobile:width===390,hasTouch:width===390,reducedMotion:'no-preference'});
   await context.addInitScript(()=>{
    window.journeyTrace=[];
    const observe=()=>{const d=window.universeDiagnostics;if(d&&window.journeyTrace.at(-1)!==d.state)window.journeyTrace.push(d.state);requestAnimationFrame(observe);};requestAnimationFrame(observe);
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'?qa=1#lang=zh');await state(page,'orbit');
   await choose(page,'authority-aware-agents');
   await page.waitForFunction(()=>window.universeDiagnostics.orbitAnimating);
   await page.waitForFunction(()=>window.universeDiagnostics.orbitPositions.some(w=>w.slug==='authority-aware-agents'&&w.scale>.25&&w.scale<.52));
   await page.screenshot({path:path.join(out,'rotation-'+width+'.png')});
   // Retarget before the first orbit motion finishes; the selected world must settle.
   await choose(page,'when2ask');
   await page.waitForFunction(()=>!window.universeDiagnostics.orbitAnimating&&window.universeDiagnostics.planet==='when2ask');
   await page.locator('#travel-button').click();await state(page,'cruising');
   const first=await page.evaluate(()=>window.universeDiagnostics.shipPosition);
   await page.waitForFunction(a=>Math.hypot(...window.universeDiagnostics.shipPosition.map((v,i)=>v-a[i]))>.5,first);
   const screen=await page.evaluate(()=>window.universeDiagnostics.shipScreen);
   assert.ok(Math.abs(screen[0])<.95&&Math.abs(screen[1])<.95&&screen[2]<1,'cruising ship stays in the frame');
   await page.screenshot({path:path.join(out,'flight-'+width+'.png')});
   await state(page,'approaching');await page.screenshot({path:path.join(out,'approach-'+width+'.png')});
   await state(page,'exploring');
   await page.waitForFunction(()=>window.journeyTrace.includes('exploring'));
   const arrival=await page.evaluate(()=>({states:window.journeyTrace,visible:window.universeDiagnostics.actorVisible}));
   for(const expected of ['cruising','approaching','disembarking','exploring'])assert.ok(arrival.states.includes(expected),expected+' must be observed');
   assert.equal(arrival.visible,true);
   console.log('PASS '+width+'px flight and automatic disembark');
   await page.locator('#surface-action').click();await page.locator('[data-walk="station"]').click();
   await page.waitForFunction(()=>document.querySelector('#panel').open,null,{timeout:45000});
   await page.locator('#close-panel').click();
   const checkpoint=await page.evaluate(()=>window.universeDiagnostics.normal);
   await page.reload();await state(page,'exploring');
   const restored=await page.evaluate(()=>({normal:window.universeDiagnostics.normal,trace:window.journeyTrace}));
   assert.ok(Math.hypot(...restored.normal.map((v,i)=>v-checkpoint[i]))<1e-8,'reload restores the exact spherical position');
   assert.ok(!restored.trace.includes('cruising')&&!restored.trace.includes('disembarking'),'resume does not replay arrival');
   await page.goto(base+'?qa=1');await state(page,'exploring');
   assert.ok(await page.evaluate(a=>Math.hypot(...window.universeDiagnostics.normal.map((v,i)=>v-a[i]))<1e-8,checkpoint),'entry without a deep link resumes the last world');
   await page.screenshot({path:path.join(out,'restored-'+width+'.png')});
   console.log('PASS '+width+'px reload and no-hash resume');
   await page.locator('#surface-read').click();
   await page.getByRole('link',{name:/閱讀完整內容/}).click();
   assert.equal(await page.locator('#leave-dialog').evaluate(n=>n.open),true);
   assert.match(await page.locator('#leave-copy').textContent(),/是否跳轉到 Gule 的個人網站/);
   await page.screenshot({path:path.join(out,'confirmation-'+width+'.png')});
   await page.locator('#leave-cancel').click();
   assert.equal(await page.locator('#panel').evaluate(n=>n.open),true);
   assert.equal(await page.getByRole('link',{name:/閱讀完整內容/}).evaluate(n=>n===document.activeElement),true);
   await page.getByRole('link',{name:/閱讀完整內容/}).click();
   await page.keyboard.press('Escape');assert.equal(await page.locator('#leave-dialog').evaluate(n=>n.open),false);
   await page.getByRole('link',{name:/閱讀完整內容/}).click();
   await Promise.all([page.waitForURL('**/zh/research/when2ask/'),page.locator('#leave-confirm').click()]);
   await page.goBack();await state(page,'exploring');
   assert.ok(await page.evaluate(a=>Math.hypot(...window.universeDiagnostics.normal.map((v,i)=>v-a[i]))<1e-8,checkpoint),'return from article restores position');
   // Surface-to-surface travel must board, launch, cruise, land and step out.
   await choose(page,'authority-aware-agents');await state(page,'boarding');
   await state(page,'launching');await state(page,'cruising');
   await page.locator('#surface-action').click();await state(page,'exploring');
   assert.equal((await page.evaluate(()=>window.universeDiagnostics)).planet,'authority-aware-agents');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   results.push({width,result:'PASS',arrival:arrival.states,checkpoint:restored.normal,confirmation:'cancel / Escape / confirm / history return PASS'});
   await context.close();console.log('PASS continuous journey '+width+'px');
  }
  // Storage denial must not break the initial flight or automatic step outside.
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:390,height:844}});
  await context.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('denied');};Storage.prototype.setItem=()=>{throw Error('denied');};});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'?qa=1#planet=home');await state(page,'exploring');
  await context.close();
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({result:'PASS',environment:'Chromium / SwiftShader, desktop and touch viewports; not handset performance',cases:results,blockedStorage:'PASS',errors},null,2));
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
