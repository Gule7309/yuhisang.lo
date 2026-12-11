/* Tiny regular-site bridge. Never imports a renderer or universe content. */
(function(){
  'use strict';
  document.addEventListener('click',function(event){
    const link=event.target.closest('a[href]');
    if(!link)return;
    try{
      const target=new URL(link.href,location.href);
      if(target.origin===location.origin&&target.pathname==='/yuhisang.lo/universe/'){
        sessionStorage.setItem('gule-universe-return',JSON.stringify({url:location.href,y:scrollY,at:Date.now()}));
      }
    }catch(_){}
  });
  function restore(){
    try{
      const state=JSON.parse(sessionStorage.getItem('gule-universe-return')||'null');
      if(!state||state.url!==location.href||Date.now()-state.at>3600000)return;
      // Wait until the homepage content has finished its normal data rendering.
      let attempts=0;
      const check=function(){
        const status=document.getElementById('site-status');
        if(status&&!status.hidden&&attempts++<100){setTimeout(check,80);return;}
        requestAnimationFrame(function(){requestAnimationFrame(function(){
          scrollTo({top:Math.max(0,Number(state.y)||0),behavior:'instant'});
          sessionStorage.removeItem('gule-universe-return');
        });});
      };check();
    }catch(_){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restore,{once:true});
  else restore();
})();
