/* Optional shared statistics. Disabled endpoints never invent visitor counts. */
export class SharedVisits {
  constructor(endpoint,onUpdate){
    this.endpoint=String(endpoint||'').replace(/\/$/,'');this.onUpdate=onUpdate;
    this.snapshot=null;this.sent=new Set();this.active=null;this.visibleTime=0;
    this.last=performance.now();
  }
  async load(){
    if(!this.endpoint)return null;
    try{
      const r=await fetch(this.endpoint+'/snapshot',{signal:AbortSignal.timeout(5000)});
      if(!r.ok)throw Error('Snapshot unavailable');
      const data=await r.json();
      if(!data||typeof data.visits!=='object'||Array.isArray(data.visits))throw Error('Invalid snapshot');
      this.snapshot=Object.fromEntries(Object.entries(data.visits).filter(([k,v])=>/^[a-z0-9-]+$/.test(k)&&Number.isSafeInteger(v)&&v>=0));
      this.onUpdate?.(this.snapshot);return this.snapshot;
    }catch{return null;}
  }
  start(slug){this.active=slug;this.visibleTime=0;this.last=performance.now();}
  tick(){
    const now=performance.now(),dt=Math.min(1,(now-this.last)/1000);this.last=now;
    if(this.active&&!document.hidden){this.visibleTime+=dt;if(this.visibleTime>=15)this.record();}
  }
  async record(){
    const slug=this.active;if(!slug||!this.endpoint||this.sent.has(slug)||document.hidden)return;
    let id;
    try{
      id=localStorage.getItem('gule-universe-anonymous');
      if(!/^[a-f0-9-]{36}$/.test(id||'')){id=crypto.randomUUID();localStorage.setItem('gule-universe-anonymous',id);}
    }catch{return;}
    this.sent.add(slug);
    try{
      const r=await fetch(this.endpoint+'/visit',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({planet:slug,anonymous_id:id}),signal:AbortSignal.timeout(5000)});
      if(!r.ok)throw Error('Visit not accepted');
      // A current scene keeps its original snapshot. The next visit can use the updated count.
    }catch{this.sent.delete(slug);}
  }
}
