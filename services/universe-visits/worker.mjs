/* Optional Cloudflare Worker + D1. No credentials or visitor data in the site. */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const taipeiDay=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
async function digest(secret,value){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const bytes=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
async function smallJSON(request){
  if(!request.body)throw Error('empty');
  const reader=request.body.getReader();const chunks=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
    if(size>512){await reader.cancel();throw Error('large');}chunks.push(value);}
  const buffer=new Uint8Array(size);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}
  return JSON.parse(new TextDecoder().decode(buffer));
}
export async function handle(request,env){
  const origin=request.headers.get('Origin');
  const allowed=env.ALLOWED_ORIGIN||'https://gule7309.github.io';
  const headers={'Content-Type':'application/json; charset=utf-8','Vary':'Origin',
    'Access-Control-Allow-Origin':allowed,'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers':'Content-Type','X-Content-Type-Options':'nosniff'};
  const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{...headers,...extra}});
  if(origin&&origin!==allowed)return json({error:'Origin not allowed'},403);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  const path=new URL(request.url).pathname;
  const planets=(env.ALLOWED_PLANETS||'').split(',').filter(x=>/^[a-z0-9-]+$/.test(x));
  if(!env.DB||!planets.length)return json({error:'Statistics not configured'},503);
  try{
    if(path==='/snapshot'&&request.method==='GET'){
      const {results}=await env.DB.prepare('SELECT planet, total FROM planet_totals').all();
      const visits=Object.fromEntries(planets.map(p=>[p,0]));
      for(const row of results)if(planets.includes(row.planet))visits[row.planet]=Math.max(0,Number(row.total)||0);
      return json({visits,generated_at:new Date().toISOString()},200,
        {'Cache-Control':'public, max-age=60'});
    }
    if(path!=='/visit')return json({error:'Not found'},404);
    if(request.method!=='POST')return json({error:'Method not allowed'},405,{Allow:'POST'});
    if(!env.HASH_SECRET||env.HASH_SECRET.length<32||!env.VISIT_LIMITER)return json({error:'Statistics not configured'},503);
    if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return json({error:'Expected JSON'},415);
    const body=await smallJSON(request).catch(()=>null);
    if(!body||!planets.includes(body.planet)||!UUID.test(body.anonymous_id||''))return json({error:'Invalid visit'},400);
    const day=taipeiDay();
    // Only an HMAC of an IP is sent to the rate limiter; no raw address enters D1.
    const rateKey=await digest(env.HASH_SECRET,day+':rate:'+(request.headers.get('CF-Connecting-IP')||body.anonymous_id));
    const limit=await env.VISIT_LIMITER.limit({key:rateKey});
    if(!limit.success)return json({error:'Rate limited'},429,{'Retry-After':'60'});
    if(request.cf?.botManagement?.score<10)return json({accepted:false});
    const visitor=await digest(env.HASH_SECRET,day+':'+body.planet+':'+body.anonymous_id);
    // The unique key and SQL trigger make deduplication + totals a single atomic write.
    await env.DB.prepare('INSERT INTO visits_daily(day, planet, visitor_hash) VALUES (?1, ?2, ?3) ON CONFLICT DO NOTHING')
      .bind(day,body.planet,visitor).run();
    return json({accepted:true},202,{'Cache-Control':'no-store'});
  }catch{return json({error:'Statistics temporarily unavailable'},503,{'Cache-Control':'no-store'});}
}
export default {
  fetch:handle,
  async scheduled(_event,env){
    const before=new Date(Date.now()-35*86400000);
    await env.DB.prepare('DELETE FROM visits_daily WHERE day < ?1').bind(taipeiDay(before)).run();
  }
};
