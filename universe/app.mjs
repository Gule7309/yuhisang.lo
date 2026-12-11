import {strings} from './i18n.mjs';
import {planetFromHash,angle} from './core.mjs';
import {SharedVisits} from './metrics.mjs';
import {Soundscape} from './audio.mjs';
import {readJourney,saveJourney} from './journey.mjs';

const $=s=>document.querySelector(s);
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let language='en',scene=null,data=null,selected=null,opener=null,afterLaunch=null,pendingVisit=null,snapshot=null;
let LANDMARKS=[];
let joystickEnabled=false,returningToOrbit=false,progressAt=0,leaveOpener=null,journeyStorage=null;
let journey={version:1,mode:'orbit',selected:null,positions:{}};
try{journeyStorage=localStorage;}catch{}
function persistProgress(){
  if(!scene||!data)return;
  const position=scene.checkpoint();
  if(position){journey.positions[scene.selected.slug]=position;journey.mode='surface';journey.selected=scene.selected.slug;}
  else if(scene.state==='orbit'){journey.mode='orbit';journey.selected=scene.selected.slug;}
  saveJourney(journeyStorage,journey);
}
const audio=new Soundscape();
try{language=localStorage.getItem('gule-language')==='zh'?'zh':'en';}catch{}
const hashLanguage=new URLSearchParams(location.hash.slice(1)).get('lang');
if(['en','zh'].includes(hashLanguage)){language=hashLanguage;try{localStorage.setItem('gule-language',language);}catch{}}
const t=k=>strings[language][k]||strings.en[k]||k;
const tr=(p,key)=>p?.[key+'_'+language]||p?.[key+'_en']||'';
const short=p=>({'home':language==='zh'?'Gule 的思想宇宙':"Gule's little universe",
  'authority-aware-agents':language==='zh'?'Authority-Aware Agents':'Authority-Aware Agents',
  'when2ask':'When2Ask'}[p.slug]||tr(p,'title').split(/ [—:] /)[0]);
const current=()=>scene?.world?scene.selected:selected;
const url=p=>p?.['url_'+language]||'../research/';
const safeURL=value=>{
  if(typeof value!=='string'||!value.trim())return '';
  try{const u=new URL(value,location.href);return u.protocol==='https:'||(u.origin===location.origin&&u.protocol===location.protocol)?u.href:'';}
  catch{return '';}
};
const kindLabel=k=>t({home:'home',research:'research',project:'projects',idea:'ideas'}[k]||'ideas');
const paras=s=>String(s||'').split(/\\n\\n|\n\s*\n/).filter(Boolean).map(p=>'<p>'+e(p)+'</p>').join('');
let announcementTimer;
function announce(key){
  const node=$('#announcement');node.textContent=t(key);node.classList.add('visible');
  clearTimeout(announcementTimer);announcementTimer=setTimeout(()=>node.classList.remove('visible'),4200);
}
function persistHash(p){
  const params=new URLSearchParams({planet:p.slug,lang:language});
  history.replaceState(null,'','#'+params);
}
function destination(p){
  if(!p)return;selected=p;
  $('#destination-kind').textContent=kindLabel(p.kind);
  $('#destination-status').textContent=tr(p,'status');
  $('#destination-title').textContent=short(p);
  $('#destination-summary').textContent=tr(p,'summary');
  $('#read-directly').href=url(p);
  document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===p.kind)));
  if(scene?.state==='orbit')persistProgress();
}
function localize(){
  document.documentElement.lang=language==='zh'?'zh-Hant':'en';
  document.title=(language==='zh'?'思想宇宙':'Idea Universe')+' · Gule Luo';
  document.querySelectorAll('[data-t]').forEach(n=>{
    const value=t(n.dataset.t);
    if(['heading','intro'].includes(n.dataset.t))n.innerHTML=value;
    else n.textContent=value;
  });
  $('#language-button').textContent=language==='zh'?'EN':'中文';
  $('#language-button').setAttribute('aria-label',language==='zh'?'Switch to English':'切換為繁體中文');
  $('#settings-button').setAttribute('aria-label',t('settings'));
  $('#close-panel').setAttribute('aria-label',t('close'));
  $('#globe-button').setAttribute('aria-label',t('overview'));
  $('#portfolio-link').setAttribute('aria-label',t('backPortfolio'));
  $('#universe-canvas').setAttribute('aria-label',t(scene?.state==='exploring'?'surfaceLabel':'canvasLabel'));
  $('.skip').textContent=language==='zh'?'跳至目的地':'Skip to destination';
  if(selected)destination(selected);
  renderState(scene?.state||'orbit');
}
function renderState(state){
  const orbital=state==='orbit',p=current();
  $('#orbit-hero').hidden=!orbital;$('#destination').hidden=!orbital;$('#orbit-filters').hidden=!orbital;
  $('#surface-title').hidden=orbital;$('#surface-controls').hidden=orbital;
  $('#landmark-markers').hidden=!['exploring','docked'].includes(state);
  $('#orbit-labels').hidden=!orbital;
  if(orbital)$('#announcement').classList.remove('visible');
  $('#joystick').hidden=state!=='exploring'||!joystickEnabled;
  $('#universe-canvas').setAttribute('aria-label',t(state==='exploring'?'surfaceLabel':'canvasLabel'));
  if(p){
    $('#surface-kind').textContent=kindLabel(p.kind);$('#surface-name').textContent=short(p);
    $('#surface-status').textContent=tr(p,'status');
    document.querySelector('[data-landmark="station"] span:last-child').textContent=t(p.kind==='project'?'workshop':p.kind==='idea'?'observatory':'station');
  }
  const hints={orbit:'orbitHint',cruising:'cruiseHint',approaching:'approachHint',docked:'dockedHint',disembarking:'disembarkHint',
    exploring:matchMedia('(pointer:coarse)').matches?'walkHint':'keyboardHint',boarding:'boardingHint',launching:'launchHint'};
  $('#movement-hint').textContent=t(hints[state]);
  $('#scene-announcement').textContent=t(hints[state]);
  const primary={docked:'disembark',exploring:'places',cruising:'skip',approaching:'skip',disembarking:'skip',boarding:'skip',launching:'skip'};
  $('#surface-action').textContent=t(primary[state]||'places');
  $('#ship-button').hidden=!['docked','exploring'].includes(state);
  $('#ship-button').textContent=t(state==='docked'?'depart':'board');
  $('#globe-button').hidden=state!=='exploring';
  $('#surface-read').hidden=!['docked','exploring'].includes(state);
  if(state==='exploring'){
    persistProgress();
    if(returningToOrbit)setTimeout(()=>{if(scene?.state==='exploring')scene.board();},0);
    visits?.start(p.slug);
    if(pendingVisit){const id=pendingVisit;pendingVisit=null;scene.visit(id);}
  }else if(visits)visits.active=null;
  if(state==='docked'&&returningToOrbit)setTimeout(()=>{if(scene?.state==='docked')scene.launch();},0);
  if(state==='orbit'&&returningToOrbit){
    const next=afterLaunch;afterLaunch=null;returningToOrbit=false;persistProgress();
    if(next)setTimeout(()=>travel(next),20);
  }
}
function depart(next=null){
  persistProgress();closePanel();afterLaunch=next;returningToOrbit=true;
  if(scene.state==='exploring')scene.board();
  else if(scene.state==='docked')scene.launch();
  // During arrival/boarding, the next stable state continues this request.
}
function travel(p){
  if(!scene||!p)return;closePanel();
  if(scene.state==='orbit'){
    scene.select(p);destination(p);persistHash(p);persistProgress();
    scene.travel(p,snapshot?.[p.slug]||0);
    $('#universe-canvas').focus({preventScroll:true});
  }else depart(p);
}
function openPanel(title,html,eyebrow=''){
  const panel=$('#panel');
  if(!panel.open)opener=document.activeElement;
  $('#panel-title').textContent=title;$('#panel-eyebrow').textContent=eyebrow;
  $('#panel-content').innerHTML=html;
  scene?.setPaused(true);
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
}
function closePanel(){if($('#panel').open){scene?.setPaused(false);$('#panel').close();}}
$('#close-panel').addEventListener('click',closePanel);
$('#panel').addEventListener('click',event=>{if(event.target===$('#panel')){
  const r=event.target.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closePanel();
}});
$('#panel').addEventListener('close',()=>{
  scene?.setPaused(false);if(opener?.isConnected)opener.focus({preventScroll:true});
});
function requestPortfolio(target){
  const safe=safeURL(target);if(!safe)return;
  leaveOpener=document.activeElement;persistProgress();scene?.setPaused(true);
  $('#leave-confirm').href=safe;
  if(!$('#leave-dialog').open)$('#leave-dialog').showModal();
  $('#leave-cancel').focus();
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  if(!link||link.closest('#leave-dialog')||link.id==='portfolio-link'||event.defaultPrevented)return;
  const target=new URL(link.href,location.href),base=new URL('../',location.href);
  if(target.origin!==base.origin||!target.pathname.startsWith(base.pathname)||target.pathname.startsWith(new URL('./',location.href).pathname))return;
  event.preventDefault();requestPortfolio(target.href);
});
$('#leave-cancel').addEventListener('click',()=>$('#leave-dialog').close());
$('#leave-confirm').addEventListener('click',()=>persistProgress());
$('#leave-dialog').addEventListener('close',()=>{
  scene?.setPaused($('#panel').open);
  if(leaveOpener?.isConnected)leaveOpener.focus({preventScroll:true});
});
function panelLinks(p){
  const github=safeURL(p.github);
  return '<div class="panel-actions"><a class="primary" href="'+e(url(p))+'">'+e(t('fullArticle'))+' ↗</a>'+
    (github?'<a class="quiet" href="'+e(github)+'" target="_blank" rel="noopener noreferrer">'+e(t('code'))+' ↗</a>':'')+
    (safeURL(p.demo)?'<a class="quiet" href="'+e(safeURL(p.demo))+'" target="_blank" rel="noopener noreferrer">Demo ↗</a>':'')+'</div>';
}
function openContent(p=current()){
  const fields=p.kind==='home'?['body']:p.kind==='idea'?['body']:
    p.kind==='research'?['research_question','research_approach','research_progress','research_limitations','research_next_steps']:
    ['challenge','approach','outcome','next_steps'];
  const fieldLabels={research_question:'question',research_approach:'approach',research_progress:'progress',
    research_limitations:'limitations',research_next_steps:'progress',challenge:'question',approach:'approach',outcome:'progress',next_steps:'progress'};
  let html='<p>'+e(tr(p,'summary'))+'</p>';
  if(p.kind==='research'||p.kind==='idea')html+='<p class="disclosure">'+e(tr(p,'status'))+(p.kind==='idea'?' · '+e(t('ideaState')):'')+'</p>';
  for(const key of fields)if(tr(p,key))html+=(fieldLabels[key]?'<h3>'+e(t(fieldLabels[key]))+'</h3>':'')+paras(tr(p,key));
  if(p.kind==='project'){
    const image=safeURL(p.gallery?.[0]?.image||p.image);
    if(image)html+='<a href="'+e(url(p))+'"><img class="project-preview" loading="lazy" src="'+e(image)+'" alt="'+e(short(p))+'"></a>';
    for(const v of p.versions||[])if(v.version&&tr(v,'changes'))html+='<h3>'+e(v.version)+' · '+e(v.date||'')+'</h3>'+paras(tr(v,'changes'));
  }
  html+=panelLinks(p);
  openPanel(short(p),html,kindLabel(p.kind));
  visits?.record();
}
function relations(p){
  return data.relations.filter(edge=>edge.from===p.slug||edge.to===p.slug).map(edge=>({
    edge,planet:data.planets.find(q=>q.slug===(edge.from===p.slug?edge.to:edge.from))
  }));
}
function openRelations(){
  const p=current(),related=relations(p);
  const html=(related.length?related.map(({edge,planet:q})=>
    '<div class="related-item"><h3>'+e(short(q))+'</h3><p>'+e(tr(edge,'reason'))+'</p>'+
    '<div class="panel-actions"><button class="primary" data-go="'+e(q.slug)+'">'+e(t('launchTo'))+' ↗</button>'+
    '<a class="quiet" href="'+e(url(q))+'">'+e(t('read'))+'</a></div></div>').join(''):'<p>'+e(t('noRelations'))+'</p>')+
    '<div class="panel-actions"><button class="quiet" id="all-worlds">'+e(t('worlds'))+'</button></div>';
  openPanel(t('related'),html,short(p));visits?.record();
  $('#panel-content').querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>travel(data.planets.find(p=>p.slug===b.dataset.go))));
  $('#all-worlds').addEventListener('click',()=>openWorlds());
}
function openExperiment(){
  const p=current(),authority=p.slug==='authority-aware-agents',when=p.slug==='when2ask';
  if(!authority&&!when){
    openPanel(p.kind==='idea'?t('observatory'):t('genericExhibit'),
      '<p>'+e(p.kind==='idea'?t('publicNotes'):t('genericCopy'))+'</p>'+paras(tr(p,'body')||tr(p,'outcome')||tr(p,'summary'))+
      panelLinks(p),short(p));visits?.record();return;
  }
  const key=authority?'permission':'addCandidate';
  openPanel(t(authority?'authorityTitle':'whenTitle'),
    '<p class="disclosure">'+e(t('illustration'))+'</p><p>'+e(t(authority?'authorityTask':'whenTask'))+'</p>'+
    '<div class="experiment-block"><label><input id="experiment-toggle" type="checkbox"> <span>'+e(t(key))+'</span></label>'+
    '<div class="panel-actions"><button id="confirm-experiment" class="primary">'+e(t('confirmScope'))+'</button>'+
    '<button id="reset-experiment" class="quiet">'+e(t('reset'))+'</button></div>'+
    '<p id="experiment-result" class="experiment-result" role="status">'+e(t(authority?'outside':'candidateMissing'))+'</p></div>'+panelLinks(p),short(p));
  // The visible scene keeps running this small illustration while locomotion stays paused.
  scene.setExperiment(false);
  $('#confirm-experiment').addEventListener('click',()=>{
    const value=$('#experiment-toggle').checked;scene.setExperiment(value);
    $('#experiment-result').textContent=t(authority?(value?'inside':'outside'):(value?'candidatePresent':'candidateMissing'));
    visits?.record();
  });
  if(when)$('#confirm-experiment').textContent=language==='zh'?'比較候選集合':'Compare candidates';
  $('#reset-experiment').addEventListener('click',()=>{
    $('#experiment-toggle').checked=false;scene.setExperiment(false);
    $('#experiment-result').textContent=t(authority?'outside':'candidateMissing');announce('activeScope');
  });
}
function openLandmark(id){
  if(scene.state==='docked'){pendingVisit=id;scene.disembark();return;}
  if(id==='station')openContent();
  else if(id==='experiment')openExperiment();
  else openRelations();
}
function openPlaces(){
  const p=current();
  const items=[['station',p.kind==='project'?'workshop':p.kind==='idea'?'observatory':'station','about'],
    ['experiment','experiment',p.kind==='research'?'question':'progress'],['tower','connections','related']];
  openPanel(t('places'),items.map(([id,label,desc])=>'<div class="related-item"><h3>'+e(t(label))+'</h3>'+
    '<p>'+e(t(desc))+'</p><div class="panel-actions"><button class="primary" data-walk="'+id+'">'+e(t('walkHere'))+' ↗</button>'+
    '<button class="quiet" data-read="'+id+'">'+e(t('readHere'))+'</button></div></div>').join(''),short(p));
  $('#panel-content').querySelectorAll('[data-walk]').forEach(b=>b.addEventListener('click',()=>{
    closePanel();scene.visit(b.dataset.walk);announce('moveAnnounce');
  }));
  $('#panel-content').querySelectorAll('[data-read]').forEach(b=>b.addEventListener('click',()=>openLandmark(b.dataset.read)));
}
function openWorlds(filter='all'){
  openPanel(t('worlds'),
    '<label class="sr-only" for="world-search">'+e(t('search'))+'</label><input id="world-search" class="search" type="search" placeholder="'+e(t('search'))+'">'+
    '<div class="panel-filters" role="group" aria-label="'+e(t('worlds'))+'">'+['all','home','research','project','idea'].map(k=>
      '<button data-filter="'+k+'" aria-pressed="'+(k===filter)+'">'+e(k==='all'?t('all'):kindLabel(k))+'</button>').join('')+
    '</div><div id="world-results" class="world-list"></div>',t('mode'));
  let activeFilter=filter;
  const render=()=>{
    const q=$('#world-search').value.toLocaleLowerCase().trim();
    const result=data.planets.filter(p=>(activeFilter==='all'||activeFilter===p.kind)&&
      [tr(p,'title'),tr(p,'summary'),...(p.tags||[])].join(' ').toLocaleLowerCase().includes(q));
    $('#world-results').innerHTML=result.length?result.map(p=>
      '<button class="world-item" data-select="'+e(p.slug)+'"><span class="world-dot" style="background:'+e(p.accent)+'"></span>'+
      '<span><strong>'+e(short(p))+'</strong><small>'+e(kindLabel(p.kind))+' · '+e(tr(p,'status'))+'</small></span><span class="arrow" aria-hidden="true">↗</span></button>').join(''):
      '<p>'+e(t('noResults'))+'</p>';
    $('#world-results').querySelectorAll('[data-select]').forEach(b=>b.addEventListener('click',()=>{
      const p=data.planets.find(p=>p.slug===b.dataset.select);
      if(scene?.state==='orbit'){closePanel();scene.select(p);destination(p);$('#travel-button').focus();}
      else if(scene)travel(p);else requestPortfolio(url(p));
    }));
  };
  $('#world-search').addEventListener('input',render);
  $('#panel-content').querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{
    activeFilter=b.dataset.filter;$('#panel-content').querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();
  }));
  render();
}
function openSettings(){
  const p=current(),links=relations(p).length,visitsCount=snapshot?.[p.slug];
  openPanel(t('settings'),
    '<label class="setting">'+e(t('quality'))+'<select id="quality-select">'+['auto','low','high'].map(k=>
      '<option value="'+k+'"'+(scene?.quality===k?' selected':'')+'>'+e(t(k))+'</option>').join('')+'</select></label>'+
    '<label class="setting">'+e(t('motion'))+'<input id="motion-toggle" type="checkbox"'+(scene?.reduced?' checked':'')+'></label>'+
    '<label class="setting">'+(language==='zh'?'顯示觸控搖桿':'Show touch movement pad')+'<input id="joystick-toggle" type="checkbox"'+(joystickEnabled?' checked':'')+'></label>'+
    '<label class="setting">'+(language==='zh'?'輕柔音效':'Quiet sound effects')+'<input id="audio-toggle" type="checkbox"'+(audio.enabled?' checked':'')+'></label>'+
    '<h3>'+e(t('growth'))+'</h3><p>'+e(t('growthCopy'))+'</p><div class="growth-stats">'+
    [[p?.content_units||0,'content'],[links,'links'],[visitsCount===undefined?'—':visitsCount,'visits']].map(([n,label])=>
      '<div><strong>'+e(n)+'</strong><small>'+e(t(label))+'</small></div>').join('')+'</div>'+
    (snapshot===null?'<p>'+e(t('growthPending'))+'</p>':'')+
    '<div class="panel-actions"><a class="quiet" href="'+e(url(p))+'">'+e(t('restore'))+' ↗</a></div>',short(p));
  $('#quality-select').addEventListener('change',event=>scene?.setQuality(event.target.value));
  $('#motion-toggle').addEventListener('change',event=>{if(scene)scene.reduced=event.target.checked;});
  $('#joystick-toggle').addEventListener('change',event=>{joystickEnabled=event.target.checked;renderState(scene?.state||'orbit');});
  $('#audio-toggle').addEventListener('change',event=>audio.enable(event.target.checked).catch(()=>{}));
}
function showFallback(){
  scene?.dispose();scene=null;
  $('#loading').hidden=true;$('#fallback').hidden=false;
  for(const id of ['orbit-hero','destination','orbit-filters','surface-title','surface-controls','landmark-markers','joystick'])$('#'+id).hidden=true;
  $('#universe-canvas').hidden=true;
  if(data)$('#fallback-links').innerHTML=data.planets.map(p=>'<a href="'+e(url(p))+'">'+e(short(p))+'</a>').join('');
  document.body.dataset.ready='fallback';$('#fallback').focus({preventScroll:true});
}
function updateMarkers(s){
  const markers=$('#landmark-markers');
  if(!markers.hidden&&s.world)for(const b of markers.children){
    const l=LANDMARKS.find(l=>l.id===b.dataset.landmark);
    const p=s.projected(l.normal,l.id==='station'?1.9:l.id==='tower'?2.25:.8);
    const minY=s.width>600?100:215;
    const show=p&&p.y>65&&p.y<s.height-130;
    b.hidden=!show;if(show){b.style.left=Math.min(s.width-80,Math.max(80,p.x))+'px';b.style.top=Math.max(minY,p.y)+'px';}
  }
  if(s.state==='orbit'){
    for(const w of s.orbits){
      const node=$('#orbit-labels [data-slug="'+w.planet.slug+'"]');if(!node)continue;
      if(!w.root.visible){node.hidden=true;continue;}
      if(w.planet.slug===selected.slug){node.hidden=true;continue;}
      const p=w.root.position.clone();p.y-=w.radius*w.root.scale.x+.45;p.project(s.camera);
      const x=(p.x+1)*s.width/2,y=(1-p.y)*s.height/2;
      const visible=x>45&&x<s.width-45&&y>240&&y<s.height-235;
      node.hidden=!visible;if(visible){node.style.left=x+'px';node.style.top=y+'px';}
    }
  }
  visits?.tick();
  if(performance.now()-progressAt>1000){progressAt=performance.now();persistProgress();}
}
let visits;
$('#worlds-button').addEventListener('click',()=>{if(data)openWorlds();});
$('#settings-button').addEventListener('click',()=>{if(data)openSettings();});
$('#language-button').addEventListener('click',()=>{
  closePanel();language=language==='zh'?'en':'zh';
  try{localStorage.setItem('gule-language',language);}catch{}
  localize();if(current())persistHash(current());
  for(const node of $('#orbit-labels').children){const p=data?.planets.find(p=>p.slug===node.dataset.slug);if(p)node.textContent=short(p);}
});
$('#travel-button').addEventListener('click',()=>travel(selected));
$('#surface-action').addEventListener('click',()=>{
  if(scene.state==='docked')scene.disembark();
  else if(scene.state==='exploring')openPlaces();else scene.skip();
});
$('#ship-button').addEventListener('click',()=>{
  if(scene.state==='docked')scene.launch();else{persistProgress();scene.board();}
});
$('#universe-back').addEventListener('click',()=>depart());
$('#globe-button').addEventListener('click',()=>{
  scene.overview=!scene.overview;$('#globe-button').setAttribute('aria-pressed',String(scene.overview));
  $('#globe-button').setAttribute('aria-label',t(scene.overview?'normalView':'overview'));
});
$('#surface-read').addEventListener('click',()=>openContent());
$('#retry-button').addEventListener('click',()=>location.reload());
document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>{
  const p=data?.planets.find(p=>p.kind===b.dataset.kind);if(p){scene?.select(p);destination(p);}
}));
document.querySelectorAll('[data-landmark]').forEach(b=>b.addEventListener('click',()=>{
  const id=b.dataset.landmark;if(scene.state==='docked'){pendingVisit=id;scene.disembark();}else scene.visit(id);
}));
window.addEventListener('hashchange',()=>{
  if(!data)return;const target=planetFromHash(location.hash,data.planets);
  const lang=new URLSearchParams(location.hash.slice(1)).get('lang');
  if(['en','zh'].includes(lang)&&lang!==language){language=lang;localize();}
  if(target&&target.slug!==scene?.selected?.slug)travel(target);
});
$('#portfolio-link').addEventListener('click',event=>{
  try{
    const state=JSON.parse(sessionStorage.getItem('gule-universe-return')||'null');
    if(state&&typeof state.url==='string'){
      const target=new URL(state.url,location.href);
      if(target.origin===location.origin&&target.pathname.startsWith('/yuhisang.lo/')){
        event.preventDefault();location.href=target.href;
      }
    }
  }catch{}
});
window.addEventListener('pagehide',()=>{persistProgress();if(scene){scene.dispose();scene=null;}audio.dispose();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)persistProgress();});
window.addEventListener('pageshow',event=>{if(event.persisted&&!scene)location.reload();});
$('#joystick').addEventListener('pointerdown',event=>{
  if(!scene||scene.paused)return;
  event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);
  scene.path=[];scene.pendingLandmark=null;moveJoystick(event);
});
function moveJoystick(event){
  if(!$('#joystick').hasPointerCapture(event.pointerId)||!scene)return;
  const r=$('#joystick').getBoundingClientRect(),dx=event.clientX-r.left-r.width/2,dy=event.clientY-r.top-r.height/2;
  const mag=Math.max(24,Math.hypot(dx,dy));
  scene.touchMove={x:dx/mag,y:-dy/mag};
  $('#joystick span').style.transform='translate('+dx/mag*23+'px,'+dy/mag*23+'px)';
}
$('#joystick').addEventListener('pointermove',moveJoystick);
for(const eventName of ['pointerup','pointercancel','lostpointercapture'])$('#joystick').addEventListener(eventName,()=>{
  if(scene)scene.touchMove=null;$('#joystick span').style.transform='';
});

localize();
try {
  const response=await fetch('../content/universe-data.json',{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Universe data unavailable');
  data=await response.json();
  if(!Array.isArray(data.planets)||!data.planets.length)throw Error('No destinations');
  journey=readJourney(journeyStorage,data.planets);
  const linked=planetFromHash(location.hash,data.planets),resumeSurface=journey.mode==='surface';
  selected=linked||data.planets.find(p=>p.slug===journey.selected)||data.planets.find(p=>p.slug===data.default_planet)||data.planets[0];
  visits=new SharedVisits(data.metrics_endpoint,value=>{snapshot=value;});visits.load();
  destination(selected);
  $('#orbit-labels').innerHTML=data.planets.map(p=>'<span data-slug="'+e(p.slug)+'">'+e(short(p))+'</span>').join('');
  const [{UniverseScene},models]=await Promise.all([import('./scene.mjs'),import('./models.mjs')]);
  LANDMARKS=models.LANDMARKS;
  scene=new UniverseScene($('#universe-canvas'),data,{
    onSelect:destination,onState:state=>{renderState(state);audio.state(state);},
    onLandmark:openLandmark,onMessage:announce,onFrame:updateMarkers,onError:showFallback
  });
  scene.select(selected);$('#travel-button').disabled=false;$('#loading').hidden=true;
  document.body.dataset.ready='true';localize();
  const saved=journey.positions[selected.slug];
  if(saved&&(linked||resumeSurface)){scene.restore(selected,saved,snapshot?.[selected.slug]||0);destination(selected);persistHash(selected);}
  else if(linked)travel(selected);
  // Read-only diagnostics are exposed only in an explicitly requested QA session.
  if(new URLSearchParams(location.search).get('qa')==='1')Object.defineProperty(window,'universeDiagnostics',{get:()=>scene?.diagnostics()});
}catch(error){
  console.error('Universe could not start',error);showFallback();
}
