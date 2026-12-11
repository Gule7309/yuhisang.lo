'use strict';
const {server}=require('./capture_universe_qa.cjs');
const {chromium}=require('playwright-core');
const AxeBuilder=require(process.env.UNIVERSE_AXE_MODULE||'@axe-core/playwright').default;
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/yuhisang.lo/universe/';
 const browser=await chromium.launch({executablePath:process.env.PORTFOLIO_BROWSER||'/usr/bin/google-chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle','--in-process-gpu','--no-zygote']});
 const results=[];
 try{
  for(const language of ['en','zh']){
   const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
   const page=await context.newPage();
   await page.goto(base+'?qa=1#lang='+language);await page.waitForFunction(()=>document.body.dataset.ready==='true');
   const audit=async state=>{
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    results.push({language,state,violations:result.violations});
   };
   await audit('orbit');
   await page.locator('#worlds-button').click();await page.locator('[data-select="authority-aware-agents"]').click();
   await page.locator('#travel-button').click();await page.waitForFunction(()=>window.universeDiagnostics?.state==='exploring');
   await audit('surface');
   await page.locator('#surface-action').click();await audit('places-dialog');
   await page.locator('[data-read="experiment"]').click();await audit('experiment-dialog');
   await page.getByRole('link',{name:language==='zh'?/閱讀完整內容/:/Read the full page/}).click();await audit('leave-confirmation');
   await context.close();
  }
  const output=path.join(__dirname,'../artifacts/uiqa/universe/accessibility.json');
  fs.writeFileSync(output,JSON.stringify(results,null,2)+'\n');
  const issues=results.flatMap(r=>r.violations.map(v=>({language:r.language,state:r.state,id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})));
  console.log(JSON.stringify({states:results.length,violations:issues},null,2));
  assert.deepEqual(issues,[]);
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
