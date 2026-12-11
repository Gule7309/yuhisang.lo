/* Pure spherical navigation and growth logic. No DOM, renderer or network. */
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
export const norm = v => { const l=Math.hypot(...v)||1; return v.map(x=>x/l); };
export const angle = (a,b) => Math.acos(clamp(dot(a,b),-1,1));
export const radial = (lat,lon) => {
  const a=lat*Math.PI/180,b=lon*Math.PI/180;
  return [Math.cos(a)*Math.sin(b), Math.sin(a), Math.cos(a)*Math.cos(b)];
};
export function slerp(a,b,t) {
  const d=angle(a,b);
  if(d<1e-7)return [...a];
  if(Math.PI-d<1e-5) {
    const axis=norm(Math.abs(a[0])<.8 ? [0,-a[2],a[1]] : [-a[1],a[0],0]);
    return norm(a.map((v,i)=>v*Math.cos(Math.PI*t)+axis[i]*Math.sin(Math.PI*t)));
  }
  const s=Math.sin(d);
  return norm(a.map((v,i)=>(v*Math.sin((1-t)*d)+b[i]*Math.sin(t*d))/s));
}
export function seedRandom(seed) {
  let a=seed>>>0;
  return ()=>{a+=0x6D2B79F5; let t=Math.imul(a^(a>>>15),1|a);
    t^=t+Math.imul(t^(t>>>7),61|t); return ((t^(t>>>14))>>>0)/4294967296;};
}
export function growth(content=0,links=0,visits=0) {
  const c=clamp(Number(content)||0,0,12)/12;
  const l=clamp(Number(links)||0,0,6)/6;
  const v=Math.log1p(clamp(Number(visits)||0,0,1000))/Math.log(1001);
  const amount=.20*c+.08*l+.04*v;
  return {scale:1+amount,stage:Math.min(3,Math.floor((amount+1e-9)/.08)),amount};
}
export const walkable = (n,obstacles=[]) => obstacles.every(o=>angle(n,o.normal)>o.radius);
export function segmentClear(a,b,obstacles) {
  const steps=Math.max(2,Math.ceil(angle(a,b)/.025));
  for(let i=0;i<=steps;i++)if(!walkable(slerp(a,b,i/steps),obstacles))return false;
  return true;
}
export function navigationGraph(obstacles=[]) {
  const nodes=[],adj=[],rows=18,cols=36;
  for(let r=0;r<=rows;r++)for(let c=0;c<cols;c++) {
    const n=radial(-85+r*170/rows,c*360/cols);
    nodes.push(n); adj.push([]);
  }
  for(let r=0;r<=rows;r++)for(let c=0;c<cols;c++) {
    const i=r*cols+c;
    if(!walkable(nodes[i],obstacles))continue;
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++) {
      if(!dr&&!dc)continue;
      const rr=r+dr;if(rr<0||rr>rows)continue;
      const j=rr*cols+(c+dc+cols)%cols;
      if(segmentClear(nodes[i],nodes[j],obstacles))adj[i].push(j);
    }
  }
  return {nodes,adj,obstacles};
}
export function findPath(start,end,graph) {
  if(!walkable(end,graph.obstacles))return null;
  if(segmentClear(start,end,graph.obstacles))return [end];
  const {nodes,adj,obstacles}=graph;
  const connect=(point)=>nodes.map((n,i)=>({i,d:angle(point,n)}))
    .filter(x=>x.d<.55&&adj[x.i].length&&segmentClear(point,nodes[x.i],obstacles))
    .sort((a,b)=>a.d-b.d).slice(0,6);
  const starts=connect(start),ends=connect(end);
  if(!starts.length||!ends.length)return null;
  const goals=new Set(ends.map(x=>x.i)),open=new Set(),dist=new Map(),prev=new Map();
  for(const x of starts){open.add(x.i);dist.set(x.i,x.d);}
  while(open.size) {
    let current=-1,best=Infinity;
    for(const i of open){const score=dist.get(i)+angle(nodes[i],end);if(score<best){current=i;best=score;}}
    if(goals.has(current)) {
      const route=[end];let id=current;
      while(id!==undefined){route.unshift(nodes[id]);id=prev.get(id);}
      // Remove unnecessary graph vertices without cutting through obstacles.
      const smooth=[];let from=start,idx=0;
      while(idx<route.length){let next=route.length-1;while(next>idx&&!segmentClear(from,route[next],obstacles))next--;
        smooth.push(route[next]);from=route[next];idx=next+1;}
      return smooth;
    }
    open.delete(current);
    for(const j of adj[current]) {
      const d=dist.get(current)+angle(nodes[current],nodes[j]);
      if(d<(dist.get(j)??Infinity)){dist.set(j,d);prev.set(j,current);open.add(j);}
    }
  }
  return null;
}
export const TRANSITIONS = {
  orbit:['cruising','exploring'],cruising:['approaching','orbit'],approaching:['docked','orbit'],docked:['disembarking','launching','orbit'],
  disembarking:['exploring','orbit'],exploring:['boarding','orbit'],boarding:['docked','orbit'],
  launching:['orbit']
};
export function canTransition(from,to){return (TRANSITIONS[from]||[]).includes(to);}
export function planetFromHash(hash,planets) {
  const id=new URLSearchParams(String(hash).replace(/^#/, '')).get('planet');
  return planets.find(p=>p.slug===id)||null;
}
