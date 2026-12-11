const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const worker=import('../services/universe-visits/worker.mjs');
function fixture(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(fs.readFileSync(path.join(__dirname,'../services/universe-visits/migrations/0001_visits.sql'),'utf8'));
 const env={ALLOWED_ORIGIN:'https://gule7309.github.io',ALLOWED_PLANETS:'home,when2ask',
  HASH_SECRET:'fixture-only-secret-with-thirty-two-characters',VISIT_LIMITER:{limit:async()=>({success:true})},
  DB:{prepare(query){
    let params=[];return {bind(...args){params=args;return this;},
     async run(){return sql.prepare(query).run(...params);},
     async all(){return {results:sql.prepare(query).all(...params)};}
    };
  }}};
 return {env,sql};
}
const id='01234567-89ab-cdef-0123-456789abcdef';
function request(body={planet:'when2ask',anonymous_id:id},origin='https://gule7309.github.io'){
 return new Request('https://visits.example/visit',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(body)});
}
test('shared visits are atomic, deduplicated, and never store raw identifiers',async()=>{
 const {handle}=await worker,{env,sql}=fixture();
 try{
  assert.equal((await handle(request(),env)).status,202);
  assert.equal((await handle(request(),env)).status,202);
  assert.equal(sql.prepare('SELECT total FROM planet_totals').get().total,1);
  const row=sql.prepare('SELECT * FROM visits_daily').get();
  assert.equal(row.visitor_hash.length,64);assert.notEqual(row.visitor_hash,id);
  assert.equal(JSON.stringify(row).includes('192.0.2.1'),false);
  const snapshot=await handle(new Request('https://visits.example/snapshot'),env);
  assert.deepEqual((await snapshot.json()).visits,{home:0,when2ask:1});
 }finally{sql.close();}
});
test('statistics reject unknown worlds, other origins, oversized bodies and rate excess',async()=>{
 const {handle}=await worker,{env,sql}=fixture();
 try{
  assert.equal((await handle(request({planet:'hidden',anonymous_id:id}),env)).status,400);
  assert.equal((await handle(request(undefined,'https://elsewhere.example'),env)).status,403);
  assert.equal((await handle(request({planet:'when2ask',anonymous_id:id,padding:'x'.repeat(600)}),env)).status,400);
  env.VISIT_LIMITER.limit=async()=>({success:false});
  assert.equal((await handle(request(),env)).status,429);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM visits_daily').get().n,0);
 }finally{sql.close();}
});
test('Taipei day handles UTC evening boundaries',async()=>{
 const {taipeiDay}=await worker;
 assert.equal(taipeiDay(new Date('2026-11-30T15:59:00Z')),'2026-11-30');
 assert.equal(taipeiDay(new Date('2026-11-30T16:01:00Z')),'2026-12-01');
});
