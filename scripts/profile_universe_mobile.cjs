'use strict';
// Sequential software-WebGL profiling. Viewports and CPU multipliers are not devices.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright-core');
const {server}=require('./capture_universe_qa.cjs');
const {createHash}=require('node:crypto');
const runtimeHashes=Object.fromEntries(['scene.mjs','performance.mjs','models.mjs','world-themes.mjs','cosmos.mjs'].filter(name=>fs.existsSync(path.join(__dirname,'../universe',name)))
 .map(name=>[name,createHash('sha256').update(fs.readFileSync(path.join(__dirname,'../universe',name))).digest('hex')]));
const profile={label:process.env.PROFILE_LABEL||'mobile-software',planet:process.env.PROFILE_PLANET||'authority-aware-agents',
 width:Number(process.env.PROFILE_WIDTH||390),height:Number(process.env.PROFILE_HEIGHT||844),
 dpr:Number(process.env.PROFILE_DPR||3),cpu:Number(process.env.PROFILE_CPU||1),
 seconds:Number(process.env.PROFILE_SECONDS||300),quality:process.env.PROFILE_QUALITY||'auto'};
for(const key of ['width','height','dpr','cpu','seconds'])if(!Number.isFinite(profile[key])||profile[key]<=0)throw Error('Invalid '+key);
const out=path.resolve(process.env.PROFILE_OUTPUT||'artifacts/uiqa/universe-performance/'+profile.label+'.json');
const percentile=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]:null;
const summarize=frames=>({frames:frames.length,
 fps:frames.length?1000*frames.length/frames.reduce((n,f)=>n+f.ms,0):0,
 p50_ms:percentile(frames.map(f=>f.ms),.5),p95_ms:percentile(frames.map(f=>f.ms),.95),
 p99_ms:percentile(frames.map(f=>f.ms),.99),
 over_50_ms:frames.filter(f=>f.ms>50).length,over_100_ms:frames.filter(f=>f.ms>100).length});
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/yuhisang.lo';
 const browser=await chromium.launch({executablePath:process.env.PORTFOLIO_BROWSER||'/tmp/chromium',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle','--in-process-gpu','--no-zygote']});
 try{
  const context=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:profile.dpr,
   isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[],snapshots=[];
  page.on('pageerror',error=>errors.push(error.message));
  const cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
  await page.addInitScript(()=>{
   const p=window.__universeProfile={frames:[],longtasks:[],inputs:[],losses:0,active:false};
   new PerformanceObserver(list=>{if(p.active)for(const e of list.getEntries())p.longtasks.push({at:e.startTime-p.start,duration:e.duration});}).observe({type:'longtask',buffered:false});
   document.addEventListener('webglcontextlost',()=>p.losses++,true);
   document.addEventListener('pointerdown',e=>{
    if(p.active&&e.isTrusted&&e.target.closest('#joystick'))p.pending={at:performance.now(),normal:[...window.universeDiagnostics.normal],pointer:e.pointerType};
   },true);
   let last=0;
   const frame=time=>{
    if(p.active&&!document.hidden){
     if(last)p.frames.push({at:time-p.start,ms:time-last});
     last=time;
     if(p.pending){
      const n=window.universeDiagnostics?.normal;
      if(n&&Math.hypot(...n.map((v,i)=>v-p.pending.normal[i]))>.0001){
       p.inputs.push({ms:performance.now()-p.pending.at,pointer:p.pending.pointer});p.pending=null;
      }else if(time-p.pending.at>2000){p.inputs.push({ms:null,pointer:p.pending.pointer,reason:'No motion observed (possibly collision)'});p.pending=null;}
     }
    }else last=0;
    requestAnimationFrame(frame);
   };requestAnimationFrame(frame);
   p.begin=()=>{p.start=performance.now();p.active=true;last=0;};
  });
  await page.goto(base+'/universe/?qa=1#planet='+encodeURIComponent(profile.planet)+'&lang=zh');
  await page.waitForFunction(()=>window.universeDiagnostics?.state==='docked',null,{timeout:60000});
  await page.locator('#surface-action').click();
  await page.waitForFunction(()=>window.universeDiagnostics?.state==='exploring',null,{timeout:30000});
  await page.locator('#settings-button').click();
  await page.locator('#quality-select').selectOption(profile.quality);
  await page.locator('#joystick-toggle').check();await page.locator('#close-panel').click();
  await page.waitForTimeout(3000);
  const environment=await page.evaluate(()=>{
   const gl=document.querySelector('canvas').getContext('webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');
   return {userAgent:navigator.userAgent,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    vendor:debug?gl.getParameter(debug.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),dpr:devicePixelRatio};
  });
  await page.evaluate(()=>window.__universeProfile.begin());
  const started=Date.now();
  console.log(JSON.stringify({event:'start',profile,environment}));
  const snapshot=async()=>{
   const d=await page.evaluate(()=>window.universeDiagnostics),heap=await cdp.send('Runtime.getHeapUsage');
   const value={seconds:(Date.now()-started)/1000,pixelRatio:d.pixelRatio,fps_window:d.fps,
    calls:d.renderCalls,triangles:d.triangles,geometries:d.geometries,textures:d.textures,
    walkingDistance:d.walkingDistance,renderedFrames:d.renderedFrames,adaptiveLevel:d.adaptiveLevel,
    drawingBuffer:d.drawingBuffer,usedHeapBytes:heap.usedSize};
   snapshots.push(value);console.log(JSON.stringify({event:'sample',...value}));
  };await snapshot();
  const pad=await page.locator('#joystick').boundingBox();
  for(const [dx,dy] of [[18,0],[0,18],[-18,0],[0,-18],[18,0],[-18,0]]){
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pad.x+pad.width/2+dx,y:pad.y+pad.height/2+dy}]});
   await page.waitForTimeout(800);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForTimeout(200);
  }
  await page.locator('#universe-canvas').focus();
  let keyIndex=0,nextSample=30000;
  while(Date.now()-started<profile.seconds*1000){
   const key=['d','w','a','s'][keyIndex++%4];await page.keyboard.down(key);
   try{await page.waitForTimeout(Math.min(5000,Math.max(1,profile.seconds*1000-(Date.now()-started))));}
   finally{await page.keyboard.up(key);}
   if(Date.now()-started>=nextSample){await snapshot();nextSample+=30000;}
  }
  await snapshot();
  const raw=await page.evaluate(()=>{const p=window.__universeProfile;p.active=false;return {frames:p.frames,longtasks:p.longtasks,inputs:p.inputs,contextLosses:p.losses,elapsedMs:performance.now()-p.start};});
  const latencies=raw.inputs.map(x=>x.ms).filter(x=>x!==null),minutes=[];
  for(let i=0;i<Math.ceil(profile.seconds/60);i++)minutes.push({minute:i+1,...summarize(raw.frames.filter(f=>f.at>=i*60000&&f.at<(i+1)*60000))});
  const result={date:new Date().toISOString(),profile,runtimeHashes,environment:{...environment,browser:browser.version(),node:process.version,hostCPUs:os.cpus().length},
   physicalPhoneAcceptance:'NOT_TESTED',limitations:['Headless Chromium with software WebGL, not an Android handset or Android emulator.',
    'CPU multiplier is relative to this host; it does not emulate a specific phone GPU, battery or thermal throttling.',
    'Input timing is trusted-touch delivery to observed scene motion, not end-to-end display latency.'],
   summary:summarize(raw.frames),minutes,inputs:{samples:raw.inputs,p50_ms:percentile(latencies,.5),p95_ms:percentile(latencies,.95)},
   longtasks:{count:raw.longtasks.length,totalMs:raw.longtasks.reduce((n,t)=>n+t.duration,0),maxMs:Math.max(0,...raw.longtasks.map(t=>t.duration))},
   contextLosses:raw.contextLosses,elapsedMs:raw.elapsedMs,errors,snapshots};
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({event:'complete',output:out,summary:result.summary,inputs:result.inputs,errors,contextLosses:result.contextLosses}));
  if(errors.length||raw.contextLosses||!raw.frames.length)throw Error('Profiling detected runtime errors, context loss or no frames; see '+out);
  await context.close();
 }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);server.close();process.exitCode=1;});
