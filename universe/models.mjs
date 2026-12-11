import * as T from './vendor/three.module.js';
import {radial,seedRandom,angle,slerp} from './core.mjs';
import {themeFor,signature,flora} from './world-themes.mjs';

const UP=new T.Vector3(0,1,0);
export const v3 = n => new T.Vector3(...n);
const palette={cream:0xf1e8d8,blue:0x638ec4,dark:0x1d3b59,glass:0x487dab,
  sand:0xd6be95,grass:0x9ca867,gold:0xe1ba6c,trunk:0x997048};
const materials=new Map(),geometries=new Map();
export function mat(color,extra={}) {
  const key=String(color)+JSON.stringify(extra);
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness:.88,metalness:0,flatShading:true,...extra}));
  return materials.get(key);
}
function geo(key,make){if(!geometries.has(key))geometries.set(key,make());return geometries.get(key);}
function mesh(parent,geometry,material,x=0,y=0,z=0) {
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);m.castShadow=true;m.receiveShadow=true;return m;
}
function box(p,size,color,x=0,y=0,z=0) {
  // Tiny slats, palm leaves and panels do not need the hero models' bevel mesh.
  const thin=Math.min(...size)/Math.max(...size)<.18&&Math.max(...size)<1.25;
  const geometry=thin?geo('thinbox',()=>new T.BoxGeometry(1,1,1)):geo('bevelbox',()=>{const g=new T.BoxGeometry(1,1,1,2,2,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i),c=v.clone().clampScalar(-.42,.42);v.sub(c).normalize().multiplyScalar(.08).add(c);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;});
  const m=mesh(p,geometry,mat(color),x,y,z);m.scale.set(...size);return m;
}
function cyl(p,top,bottom,height,color,x=0,y=0,z=0,sides=8) {
  return mesh(p,geo(['cyl',top,bottom,height,sides].join(),()=>new T.CylinderGeometry(top,bottom,height,sides)),mat(color),x,y,z);
}
function ico(p,r,color,x=0,y=0,z=0,detail=0) {
  return mesh(p,geo('ico'+r+':'+detail,()=>new T.IcosahedronGeometry(r,detail)),mat(color),x,y,z);
}
function beam(p,a,b,width,color) {
  const av=v3(a),bv=v3(b),delta=bv.clone().sub(av);
  const m=cyl(p,width,width,1,color,0,0,0,5);m.scale.y=delta.length();
  m.position.copy(av.add(bv).multiplyScalar(.5));m.quaternion.setFromUnitVectors(UP,delta.normalize());return m;
}
let shadowTexture,shadowMaterial;
function blob(parent,size=1) {
  if(!shadowTexture) {
    const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');
    const g=ctx.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(34,36,35,.50)');
    g.addColorStop(.5,'rgba(34,36,35,.24)');g.addColorStop(1,'rgba(34,36,35,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);shadowTexture=new T.CanvasTexture(c);
    shadowMaterial=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    materials.set('__contactShadow',shadowMaterial);
  }
  const m=mesh(parent,geo('plane',()=>new T.PlaneGeometry(1,1)),
    shadowMaterial);
  m.rotation.x=-Math.PI/2;m.position.y=.025;m.scale.set(size,size,1);m.castShadow=false;return m;
}
export function attach(parent,obj,normal,radius,yaw=0) {
  const anchor=new T.Group();anchor.position.copy(v3(normal).multiplyScalar(radius));
  anchor.quaternion.setFromUnitVectors(UP,v3(normal));
  obj.rotation.y=yaw;anchor.add(obj);parent.add(anchor);return anchor;
}
function door(p,x,y,z) {
  box(p,[.48,.72,.08],palette.blue,x,y,z);
  box(p,[.34,.6,.10],0x273f4b,x,y-.04,z+.025);
  const glow=box(p,[.22,.45,.03],0xf4c578,x,y-.08,z+.09);glow.material=mat(0xf4c578,{emissive:0xb68038,emissiveIntensity:.35});
}
function windows(p) {
  for(const x of [-.91,.91])for(const z of [-.30,.33]) {
    const w=box(p,[.035,.25,.29],palette.glass,x,.82,z);w.material=mat(palette.glass,{metalness:.12,roughness:.5});
    box(p,[.055,.035,.32],palette.cream,x,.66,z);
  }
}
export function laboratory(accent=palette.blue,kind='research') {
  const p=new T.Group();blob(p,3.1);
  if(kind==='idea') {
    cyl(p,.68,.83,.65,palette.cream,0,.36,0,6);
    const roof=cyl(p,.03,.86,.7,accent,0,1,0,6);roof.rotation.y=Math.PI/6;
    door(p,0,.39,.68);box(p,[1.0,.10,.75],palette.sand,0,.08,.85);
    beam(p,[.7,0,-.4],[.7,1.4,-.4],.025,palette.cream);
    const flag=box(p,[.35,.19,.02],accent,.87,1.28,-.4);flag.rotation.y=.2;
    return p;
  }
  cyl(p,.75,.85,1.25,palette.cream,0,.68,0,8);
  cyl(p,.81,.81,.11,accent,0,1.28,0,8);
  cyl(p,.40,.72,.45,palette.glass,0,1.53,0,8);
  cyl(p,.19,.44,.12,palette.cream,0,1.80,0,8);
  for(const x of [-.97,.97]) {
    box(p,[.64,.86,.95],palette.cream,x,.44,-.06);
    box(p,[.72,.12,1.03],accent,x,.90,-.06);
    box(p,[.27,.35,.04],0xefc874,x,.47,.43);
  }
  windows(p);door(p,0,.47,.78);
  box(p,[.66,.09,.35],0xd2c4aa,0,.045,1.0);
  box(p,[.66,.07,.22],0xe6dbc8,0,.12,.86);
  const badge=box(p,[.33,.37,.05],accent,0,1.08,.79);
  const emblem=mesh(badge,new T.TorusGeometry(.075,.012,5,3),mat(palette.cream));
  emblem.position.z=.04;
  beam(p,[.5,1.62,-.13],[.5,2.22,-.13],.018,palette.cream);
  ico(p,.055,palette.gold,.5,2.25,-.13);
  if(kind==='project') {
    box(p,[.8,.04,.7],palette.dark,0,1.85,0).rotation.z=-.15;
    for(let i=-1;i<2;i++)box(p,[.02,.05,.65],accent,i*.23,1.89,0);
  }
  return p;
}
export function tower(accent=palette.blue) {
  const p=new T.Group();blob(p,1.5);
  box(p,[.75,.4,.65],palette.cream,0,.2,0);
  box(p,[.8,.10,.7],accent,0,.44,0);
  box(p,[.22,.26,.04],0xeac779,0,.23,.34);
  for(const x of [-.24,.24])beam(p,[x,.45,0],[x*.2,2.2,0],.045,palette.cream);
  for(let i=0;i<4;i++) {
    const y=.65+i*.35;beam(p,[-.22*(1-i*.15),y,0],[.19*(1-i*.15),y+.3,0],.023,accent);
    beam(p,[.22*(1-i*.15),y,0],[-.19*(1-i*.15),y+.3,0],.023,palette.cream);
  }
  const dish=new T.Group();dish.position.set(.18,1.72,.10);dish.rotation.set(.8,.3,-.3);p.add(dish);
  const bowl=mesh(dish,new T.SphereGeometry(.38,12,6,0,Math.PI*2,0,Math.PI*.42),mat(palette.cream,{side:T.DoubleSide}));
  beam(dish,[0,0,0],[0,.48,0],.018,accent);ico(dish,.04,accent,0,.5,0);
  ico(p,.05,palette.gold,0,2.23,0);
  return p;
}
export function robot() {
  const p=new T.Group();
  cyl(p,.16,.20,.29,palette.cream,0,.25,0,6);
  box(p,[.39,.28,.28],palette.cream,0,.55,0);
  box(p,[.31,.17,.02],palette.dark,0,.56,.15);
  for(const x of [-.085,.085]) {
    const eye=ico(p,.025,0xb6e5f0,x,.56,.172);eye.material=mat(0xb6e5f0,{emissive:0x62b4d0,emissiveIntensity:.7});
    box(p,[.1,.10,.16],palette.dark,x,.05,0);
    beam(p,[x*2,.33,0],[x*2.5,.2,.08],.035,palette.cream);
  }
  beam(p,[0,.7,0],[0,.85,0],.012,palette.blue);ico(p,.035,palette.gold,0,.87,0);
  batchStatic(p,new Set());return p;
}
export function courtyard(accent=palette.blue,kind='research') {
  const p=new T.Group();blob(p,2.7);
  const pad=cyl(p,1.1,1.1,.04,0xd1c7af,0,.015,0,12);
  const ring=mesh(p,new T.RingGeometry(.85,.88,40),mat(accent,{side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.045;
  const bot=robot();bot.position.set(-.45,.05,.15);p.add(bot);
  const papers=new T.Group();papers.position.set(-.35,.08,.63);p.add(papers);
  box(papers,[.25,.04,.33],0xece9dc,0,0,0);
  box(papers,[.25,.04,.33],0xf1ead4,.05,.05,-.01);
  const missingOption=box(p,[.3,.34,.3],0xb7a2d4,.1,.2,-.65);missingOption.visible=false;
  const drawer=box(p,[.34,.30,.40],accent,.65,.18,.3);
  box(drawer,[.5,.07,.1],palette.dark,0,0,.5);
  if(kind==='project'){for(let i=0;i<3;i++)box(p,[.18,.22+i*.16,.18],accent,.4+i*.22,.15+i*.08,-.4);}
  return {group:p,bot,ring,drawer,pad,papers,missingOption};
}
export function ship() {
  const p=new T.Group();const shadow=blob(p,2.6);
  const body=ico(p,.84,palette.cream,0,.56,0,1);body.scale.set(.8,.57,1.12);
  const cockpit=ico(p,.46,palette.blue,0,.85,.37,1);cockpit.scale.set(.9,.53,1.05);
  const glass=ico(p,.37,palette.glass,0,.91,.4,0);glass.scale.set(.93,.36,.92);
  const wings=[];
  for(const x of [-.7,.7]) {
    box(p,[.38,.16,.78],palette.blue,x,.38,-.16);
    const engine=cyl(p,.18,.18,.55,palette.cream,x,.33,-.48);
    box(p,[.15,.54,.38],palette.blue,x,.93,-.6).rotation.x=-.25;
    const jet=cyl(p,.12,.025,.6,0x85d2f3,x,-.12,-.48,8);
    jet.material=mat(0x85d2f3,{emissive:0x58bcf1,emissiveIntensity:2,transparent:true,opacity:.65});wings.push(jet);
  }
  const legs=new T.Group();p.add(legs);
  for(const x of [-.48,.48])for(const z of [-.55,.48]) {
    beam(legs,[x,.43,z],[x*1.5,.10,z],.05,palette.dark);
    box(legs,[.29,.09,.25],palette.dark,x*1.5,.06,z);
  }
  const hatch=box(p,[.05,.39,.34],palette.dark,.64,.57,.05);
  const ramp=box(p,[.55,.06,.38],palette.cream,.86,.23,.05);ramp.rotation.z=-.42;ramp.visible=false;
  for(let i=0;i<3;i++)box(ramp,[.025,.01,.36],palette.blue,-.17+i*.15,.04,0);
  // Panel seams, pressure collar, exhaust housings and navigation lights.
  for(const x of [-.7,.7]){
    for(let j=0;j<3;j++)box(p,[.30,.035,.045],palette.dark,x,.48,-.12+j*.13);
    const collar=cyl(p,.20,.20,.08,palette.dark,x,.1,-.48,12);
    for(let j=0;j<3;j++)box(p,[.045,.11,.07],palette.gold,x+(j-1)*.09,.44,-.78);
    ico(p,.045,x<0?0xe99379:0x8cddd1,x*1.18,.50,.14,1);
  }
  beam(p,[-.25,.93,.52],[.25,.93,.52],.018,palette.cream);
  beam(p,[0,.93,.13],[0,1.04,.48],.016,palette.cream);
  box(p,[.27,.025,.38],palette.blue,0,1,-.12);
  for(const x of [-.25,.25])box(p,[.09,.035,.25],palette.gold,x,.91,-.3);
  box(p,[.025,.27,.3],palette.gold,.67,.57,.05);
  const dynamic=new Set();for(const group of [legs,hatch,ramp,shadow,...wings])group.traverse(o=>dynamic.add(o));
  batchStatic(p,dynamic);
  return {group:p,legs,hatch,ramp,jets:wings,shadow};
}
export function astronaut() {
  const p=new T.Group();const shadow=blob(p,.85);
  const torso=box(p,[.27,.31,.19],palette.cream,0,.38,0);
  box(p,[.23,.24,.12],palette.blue,0,.4,-.16);
  box(p,[.06,.08,.02],palette.gold,.05,.4,.105);
  const helmet=ico(p,.22,palette.cream,0,.72,0,1);helmet.scale.set(1,1,.95);
  const visor=ico(p,.16,palette.dark,0,.73,.11,1);visor.scale.set(1,.75,.56);
  box(p,[.07,.022,.01],0xc8dced,-.055,.78,.2).rotation.z=.2;
  const legs=[],arms=[];
  for(const x of [-.085,.085]) {
    const leg=new T.Group();leg.position.set(x,.23,0);p.add(leg);
    box(leg,[.10,.19,.11],palette.cream,0,-.08,0);box(leg,[.12,.07,.17],palette.dark,0,-.17,.025);legs.push(leg);
    const arm=new T.Group();arm.position.set(x*2.2,.5,0);p.add(arm);
    box(arm,[.095,.23,.11],palette.cream,0,-.10,0);ico(arm,.059,palette.blue,0,-.22,.01);arms.push(arm);
  }
  cyl(p,.14,.14,.04,palette.dark,0,.57,0,12);
  for(const x of [-.21,.21]){const ear=cyl(p,.075,.075,.06,palette.blue,x,.72,0,12);ear.rotation.z=Math.PI/2;}
  for(const x of [-.07,.07]){cyl(p,.055,.055,.23,palette.cream,x,.42,-.23,8);box(p,[.04,.20,.015],palette.gold,x,.39,.11);}
  box(p,[.15,.10,.03],palette.blue,0,.42,.12);
  for(let i=0;i<3;i++)box(p,[.025,.02,.01],0x9ce1d8,-.045+i*.045,.44,.145);
  const dynamic=new Set();for(const group of [shadow,...legs,...arms])group.traverse(o=>dynamic.add(o));
  batchStatic(p,dynamic);
  return {group:p,legs,arms,shadow};
}
export const LANDMARKS=[
  {id:'station',normal:radial(60,7),entry:radial(43,7),radius:.23},
  {id:'experiment',normal:radial(22,32),entry:radial(12,20),radius:.17},
  {id:'tower',normal:radial(36,72),entry:radial(28,62),radius:.13}
];
export const PAD=radial(28,-32),SPAWN=radial(27,-17);

const kit={box,cyl,ico,beam,mesh,geo,mat,blob};
export function makeWorld(planet,scale=1,detail=true) {
  const root=new T.Group(),radius=5.0*scale,random=seedRandom(planet.seed);
  const theme=themeFor(planet);
  root.userData.theme=theme.name;
  const g=new T.IcosahedronGeometry(radius,detail?6:3);
  const colors=[];
  const pos=g.getAttribute('position');
  const sand=new T.Color(theme.ground),cream=new T.Color(theme.ground).lerp(new T.Color(0xffffff),.13),green=new T.Color(theme.land);
  for(let i=0;i<pos.count;i+=3) {
    const n=new T.Vector3().fromBufferAttribute(pos,i).normalize();
    const phase=(planet.seed%19)*.27;
    const greenPatch=Math.sin(n.x*5+n.z*3+phase)+Math.cos(n.y*6-n.x*2)+.2*Math.sin(n.z*21);
    const blend=T.MathUtils.smoothstep(greenPatch,.5,1.15);
    const color=sand.clone().lerp(cream,random()*.35).lerp(green,blend);
    color.multiplyScalar(.98+random()*.04);
    for(let k=0;k<3;k++)colors.push(color.r,color.g,color.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const body=mesh(root,g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));
  body.userData.ground=true;body.castShadow=false;
  if(theme.ring){
    const rings=new T.Group();rings.rotation.set(.35,0,.28);root.add(rings);
    for(let i=0;i<2;i++){const r=mesh(rings,geo('planetRing:'+radius+':'+i,()=>new T.RingGeometry(radius*1.25+i*.25,radius*1.25+.12+i*.25,72)),mat(theme.accent,{side:T.DoubleSide,transparent:true,opacity:.23,depthWrite:false}));r.rotation.x=Math.PI/2;r.castShadow=false;}
  }
  if(!detail) {
    const lab=signature(kit,theme);lab.scale.setScalar(1.05);
    attach(root,lab,LANDMARKS[0].normal,radius);
    const batches=batchStatic(root,new Set([body]));
    return {root,body,radius,landmarks:[],obstacles:[],disposable:[g,body.material,...batches]};
  }
  const lab=signature(kit,theme),comm=tower(theme.accent),yard=courtyard(theme.accent,planet.kind);
  const structures=[lab,yard.group,comm];
  LANDMARKS.forEach((l,i)=>{
    const anchor=attach(root,structures[i],l.normal,radius,-.15);
    structures[i].traverse(o=>{if(o.isMesh)o.userData.landmark=l.id;});
  });
  const pad=new T.Group();const deck=cyl(pad,.93,.98,.05,0xc6bda7,0,.025,0,16);
  const padRing=mesh(pad,new T.RingGeometry(.70,.74,48),mat(planet.accent,{side:T.DoubleSide}));
  padRing.rotation.x=-Math.PI/2;padRing.position.y=.057;
  box(pad,[.4,.013,.075],palette.cream,0,.06,0);
  box(pad,[.075,.013,.4],palette.cream,0,.06,0);
  attach(root,pad,PAD,radius);
  const obstacles=[...LANDMARKS.map(l=>({normal:l.normal,radius:l.radius})),{normal:PAD,radius:.10}];
  // A seed creates a stable landscape. Keep the arrival zone and landmark approaches open.
  const free=n=>[...LANDMARKS.map(l=>({normal:l.normal,radius:l.radius+.18})),
    {normal:PAD,radius:.35},{normal:SPAWN,radius:.18}].every(o=>angle(n,o.normal)>o.radius);
  const treeCount=theme.plant==='crystal'?42:66;
  for(let i=0;i<treeCount;i++) {
    const n=radial(Math.asin(random()*2-1)*180/Math.PI,random()*360);
    if(!free(n))continue;
    const size=.75+random()*.65,tree=flora(kit,theme,size);
    blob(tree,1.1);attach(root,tree,n,radius,random()*6);
    obstacles.push({normal:n,radius:.09*size});
    // Small companion shrubs/pebbles make each grove an authored cluster.
    const companion=flora(kit,theme,size*.38);companion.position.set(.42,0,.24);tree.add(companion);

  }
  for(let i=0;i<28;i++) {
    const n=radial(Math.asin(random()*2-1)*180/Math.PI,random()*360);if(!free(n))continue;
    const rock=ico(new T.Group(),.29,theme.rock);
    const s=.7+random()*.5;rock.scale.set(s,s*.7,s*1.3);attach(root,rock,n,radius-.04,random()*6);
    obstacles.push({normal:n,radius:.035});
  }
  for(let i=0;i<100;i++){
    const n=radial(Math.asin(random()*2-1)*180/Math.PI,random()*360);if(!free(n))continue;
    const tuft=new T.Group();
    for(let j=0;j<3;j++){const leaf=mesh(tuft,geo('leaf',()=>new T.ConeGeometry(.045,.23,3)),mat(theme.land),j*.045,.10,0);leaf.rotation.z=(j-1)*.3;}
    attach(root,tuft,n,radius,random()*6);
  }
  // A visible field station and geological cluster, outside every landing/entry zone.
  for(const [lat,lon] of [[-6,-20],[-18,38],[10,-65]]){
    const n=radial(lat,lon);if(!free(n))continue;
    const prop=new T.Group();blob(prop,1.6);
    if(['radar','gate','hangar'].includes(theme.form)){
      for(const x of [-.35,.35]){
        box(prop,[.13,.6,.13],theme.rock,x,.3,0);
        const panel=box(prop,[.56,.07,.75],0x263b56,x,.64,0);panel.rotation.x=.35;
        for(let j=0;j<3;j++)box(panel,[.49,.02,.018],theme.accent,0,.045,-.25+j*.25);
      }
      box(prop,[.4,.28,.3],theme.accent,0,.15,.65);
    }else if(['scope','orrery'].includes(theme.form)){
      for(let j=0;j<5;j++){const crystal=cyl(prop,0,.17,.5+j*.13,theme.flora,(j-2)*.17,.3+j*.05,Math.sin(j)*.2,5);crystal.rotation.z=(j-2)*.15;}
    }else if(theme.form==='city'){
      box(prop,[.9,.12,.7],theme.rock,0,.08,0);box(prop,[.6,.65,.45],palette.cream,0,.4,0);box(prop,[.75,.10,.6],theme.accent,0,.78,0);
      box(prop,[.16,.32,.03],palette.dark,0,.35,.24);
    }else{
      for(let j=0;j<4;j++)box(prop,[.75,.055,.12],0x94765f,0,.4,-.23+j*.15);
      for(const x of [-.28,.28])box(prop,[.07,.4,.5],theme.rock,x,.2,0);
      const shrub=flora(kit,theme,.6);shrub.position.set(.6,0,-.2);prop.add(shrub);
    }
    attach(root,prop,n,radius);obstacles.push({normal:n,radius:.13});
  }
  // Additional content/relations develop the landscape without unbounded objects.
  for(let i=0;i<Math.min(3,Math.floor((planet.content_units||1)/4));i++){
    const n=radial(-18-i*16,115+i*52),pod=new T.Group();
    cyl(pod,.28,.34,.4,palette.cream,0,.22,0,6);
    cyl(pod,.05,.35,.24,planet.accent,0,.55,0,6);
    box(pod,[.16,.18,.03],palette.glass,0,.27,.29);
    attach(root,pod,n,radius);obstacles.push({normal:n,radius:.08});
  }
  for(let i=0;i<Math.min(3,planet.link_count||0);i++){
    const antenna=new T.Group(),n=radial(-25,30+i*65);
    beam(antenna,[0,0,0],[0,.65,0],.02,palette.cream);
    ico(antenna,.08,planet.accent,0,.7,0);attach(root,antenna,n,radius);
  }
  // Separated paving stones follow the real surface; their tiny height is decorative.
  for(const end of [LANDMARKS[0].entry,LANDMARKS[1].entry])for(let i=1;i<13;i++){
    const n=slerp(SPAWN,end,i/13),tile=new T.Group();
    box(tile,[.20,.035,.14],i%3===0?theme.accent:0xc8c4b8,0,.025,0);
    attach(root,tile,n,radius);
  }
  const path=new T.Group();root.add(path);
  const dynamic=new Set([body,path]);yard.group.traverse(o=>dynamic.add(o));
  const batches=batchStatic(root,dynamic);
  return {root,body,radius,landmarks:LANDMARKS,obstacles,lab,yard,pad,
    disposable:[g,body.material,...batches]};
}
function batchStatic(root,exclude){
  root.updateMatrixWorld(true);
  const groups=new Map(),inverse=root.matrixWorld.clone().invert();
  root.traverse(o=>{
    if(!o.isMesh||exclude.has(o)||!geometriesHas(o.geometry))return;
    const key=o.material.uuid;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({object:o,matrix:inverse.clone().multiply(o.matrixWorld)});
  });
  const batches=[];
  for(const items of groups.values()){
    if(items.length<2)continue;
    const first=items[0].object;
    // Bake fixed miniature parts into one mesh per material, across geometry types.
    // This preserves their shape while avoiding dozens of tiny GPU submissions.
    const positions=[],normals=[],uvs=[],indices=[],faces=[];
    for(const {object,matrix} of items){
      const g=object.geometry.clone().applyMatrix4(matrix),offset=positions.length/3;
      positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);
      if(g.attributes.uv)uvs.push(...g.attributes.uv.array);
      else for(let i=0;i<g.attributes.position.count;i++)uvs.push(0,0);
      const count=g.index?g.index.count:g.attributes.position.count;
      for(let i=0;i<count;i++)indices.push(offset+(g.index?g.index.getX(i):i));
      for(let i=0;i<count/3;i++)faces.push(object.userData.landmark||null);
      g.dispose();object.removeFromParent();
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeBoundingSphere();
    const batch=new T.Mesh(g,first.material);batch.userData.landmarkFaces=faces;
    batch.castShadow=items.some(i=>i.object.castShadow);batch.receiveShadow=true;
    root.add(batch);batches.push(batch);
  }
  // Batching leaves empty transform groups behind. Remove those and freeze local
  // transforms of fixed scenery; parent/world rotations still propagate normally.
  const empty=[];root.traverse(o=>{if(o!==root&&o.isGroup&&!exclude.has(o))empty.push(o);});
  for(const o of empty.reverse())if(!o.children.length)o.removeFromParent();
  root.traverse(o=>{if(o!==root&&!exclude.has(o)){o.updateMatrix();o.matrixAutoUpdate=false;}});
  return batches;
}
export function releaseWorld(world) {
  const owned=new Set(world.disposable);
  world.root.traverse(o=>{
    if(o.geometry&&!geometriesHas(o.geometry))owned.add(o.geometry);
    if(o.material&&!Array.from(materials.values()).includes(o.material))owned.add(o.material);
  });
  for(const o of owned)o.dispose?.();
  world.root.removeFromParent();
}
function geometriesHas(g){return Array.from(geometries.values()).includes(g);}
