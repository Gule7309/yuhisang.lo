import * as T from './vendor/three.module.js';
// Each identity has a different silhouette as well as its own landscape palette.
export const WORLD_THEMES={
 home:{name:'Harbor garden',form:'home',ground:0xb8d1bc,land:0x568c75,rock:0x638578,accent:0xe9b37b,flora:0xe6a1b3,plant:'tree'},
 'authority-aware-agents':{name:'Permission citadel',form:'gate',ground:0x708d9a,land:0x3e676c,rock:0x405467,accent:0xeca85d,flora:0x9cc3b0,plant:'pine'},
 when2ask:{name:'Question observatory',form:'scope',ground:0xabb7d6,land:0x6a80b2,rock:0x6875a1,accent:0xa6ddea,flora:0xa7bce8,plant:'crystal',ring:true},
 'trading-radar':{name:'Signal desert',form:'radar',ground:0xc49670,land:0xa56449,rock:0x6b5046,accent:0x75c7bb,flora:0xcda76e,plant:'cactus'},
 'vr-dementia':{name:'Memory garden',form:'garden',ground:0x93b8a2,land:0x538773,rock:0x658982,accent:0xedd0a0,flora:0xe3a1b3,plant:'tree'},
 pixelfit:{name:'Design atelier',form:'atelier',ground:0xcfa6a4,land:0xa96872,rock:0x8a737e,accent:0xf2bb83,flora:0xc79ebf,plant:'tree'},
 tavi:{name:'Travel outpost',form:'hangar',ground:0xadc6b6,land:0x5e929b,rock:0x5d797d,accent:0xebaa62,flora:0x92b48a,plant:'palm'},
 gptl:{name:'Atlas city',form:'city',ground:0xb5c4b2,land:0x769c92,rock:0x6c7d74,accent:0x80b6c8,flora:0x8fa878,plant:'tree'},
 'idea-asking-before-acting':{name:'Threshold grove',form:'arch',ground:0xc8bca3,land:0x8c9c73,rock:0x877f6b,accent:0xe8ba70,flora:0xb9af69,plant:'pine'},
 'idea-missing-hypothesis':{name:'Unfinished constellation',form:'orrery',ground:0x8a80ac,land:0x54547f,rock:0x57506d,accent:0xc9a1e8,flora:0x9e83c3,plant:'crystal',ring:true}
};
export const themeFor=p=>WORLD_THEMES[p.slug]||WORLD_THEMES.home;
export function signature(k,t){
 const {box,cyl,ico,beam,mesh,geo,mat,blob}=k,p=new T.Group(),a=t.accent,white=0xe3ddd2,dark=0x233746;
 const ring=(r,tube,x,y,z,rx=0)=>{const m=mesh(p,geo('hoop:'+r+':'+tube,()=>new T.TorusGeometry(r,tube,6,32)),mat(a),x,y,z);m.rotation.x=rx;return m;};
 const pane=(x,y,z,w=.28,h=.32)=>{box(p,[w+.08,h+.08,.08],dark,x,y,z);const m=box(p,[w,h,.03],0xffd59a,x,y,z+.05);m.material=mat(0xffd59a,{emissive:0xd79c51,emissiveIntensity:.25});};
 const steps=()=>{for(let i=0;i<3;i++)box(p,[.7,.08,.2],white,0,.05+i*.075,.98-i*.16);};
 const wall=(x,z,w=.9,h=.8)=>{
  box(p,[w,h,.8],white,x,h/2+.12,z);box(p,[w+.12,.13,.92],a,x,h+.19,z);
  box(p,[w+.05,.11,.86],t.rock,x,.18,z);pane(x,h*.6+.12,z+.43);
  for(const side of [-1,1])box(p,[.055,h-.08,.05],a,x+side*(w/2-.05),h/2+.17,z+.42);
  for(let j=0;j<3;j++)box(p,[.20,.035,.025],dark,x,h+.16,z+.48+j*.012);
 };
 blob(p,3.5);cyl(p,1.14,1.22,.16,t.rock,0,.03,0,12);steps();
 // A layered plinth, edging and small lanterns anchor the miniature buildings.
 cyl(p,1.13,1.15,.045,white,0,.13,0,12);
 for(const x of [-.82,.82]){
  box(p,[.22,.07,.42],a,x,.18,.66);
  for(let j=0;j<3;j++)box(p,[.14,.035,.06],white,x,.23,.54+j*.12);
 }
 switch(t.form){
 case 'gate':
  wall(-.7,0,.65,1.15);wall(.7,0,.65,1.15);
  box(p,[1.45,.23,.75],a,0,1.52,0);box(p,[.12,1.03,.12],a,0,.65,.15);
  box(p,[.94,.12,.10],a,0,.77,.15);for(const x of [-.47,.47])box(p,[.09,1.03,.10],a,x,.65,.15);
  for(const x of [-.7,.7]){box(p,[.38,.08,.4],dark,x,1.48,0);ico(p,.09,a,x,1.6,0);}
  box(p,[.52,.28,.08],dark,0,1.53,.43);box(p,[.18,.15,.03],white,0,1.53,.48);break;
 case 'scope':{
  cyl(p,.72,.92,.85,white,0,.5,0,12);cyl(p,.82,.85,.14,a,0,.99,0,12);
  const dome=mesh(p,geo('dome',()=>new T.SphereGeometry(.82,16,8,0,Math.PI*2,0,Math.PI/2)),mat(t.rock),0,1.05,0);
  ring(.85,.035,0,1.05,0,Math.PI/2);beam(p,[0,1.2,0],[.55,1.9,.45],.22,white);beam(p,[.53,1.88,.44],[.7,2.08,.58],.27,a);
  pane(0,.55,.87,.38,.45);ring(.38,.025,-1,1.1,0,.5);
  for(const x of [-.62,.62]){box(p,[.25,.32,.35],t.rock,x,.35,.53);box(p,[.31,.06,.40],a,x,.54,.53);}
  for(let i=0;i<5;i++)box(p,[.08,.045,.08],a,0,1.06+i*.13,.8-i*.06);
  break;}
 case 'radar':{
  wall(0,.1,1.4,.55);for(const x of [-.6,.6])beam(p,[x,.8,0],[0,1.75,0],.055,a);
  const dish=new T.Group();dish.position.set(0,1.5,0);dish.rotation.z=-.5;p.add(dish);
  mesh(dish,geo('dish',()=>new T.SphereGeometry(.85,20,8,0,Math.PI*2,0,Math.PI*.42)),mat(white,{side:T.DoubleSide}));
  for(let i=0;i<8;i++){const q=i*Math.PI/4;beam(dish,[0,.92,0],[Math.cos(q)*.8,.2,Math.sin(q)*.8],.018,a);}
  ico(dish,.1,a,0,.96,0);
  box(p,[.4,.42,.45],t.rock,.82,.34,.38);for(let i=0;i<4;i++)box(p,[.27,.035,.03],a,.82,.24+i*.075,.62);
  break;}
 case 'garden':
  for(const x of [-.75,.75])for(const z of [-.55,.55])cyl(p,.055,.075,1.4,white,x,.8,z);
  for(let i=0;i<6;i++)box(p,[1.85,.09,.13],a,0,1.57,-.65+i*.26);
  for(const x of [-.65,.65]){box(p,[.22,.14,1.1],white,x,.48,0);box(p,[.10,.46,1.1],a,x,.68,0);}
  for(let i=0;i<7;i++)ico(p,.18,t.flora,-.9+i*.3,1.67,-.63);break;
 case 'atelier':
  wall(-.45,0,.86,1.1);wall(.5,0,.86,.73);
  for(let i=0;i<5;i++)box(p,[.19,.11,.63],i%2?a:white,-.9+i*.46,.93,.72).rotation.x=.18;
  box(p,[.65,.65,.09],dark,-.45,.76,.46);
  for(let i=0;i<9;i++)box(p,[.16,.16,.04],[a,0x91bfb6,0xc6a0d4][i%3],-.66+(i%3)*.21,.55+Math.floor(i/3)*.21,.52);
  for(let i=0;i<3;i++)cyl(p,.14,.14,.2,[a,0x91bfb6,0xc6a0d4][i],.43+i*.21,.25,.82);break;
 case 'hangar':
  for(const x of [-.87,.87])box(p,[.18,1.2,1.5],white,x,.7,0);
  box(p,[1.9,.2,1.7],a,0,1.36,0);box(p,[1.55,.9,.1],dark,0,.67,-.68);
  for(let i=0;i<5;i++)box(p,[.09,.025,.4],a,-.55+i*.28,.13,.4);
  beam(p,[1,0,-.4],[1,1.9,-.4],.035,white);box(p,[.55,.22,.18],a,1.23,1.8,-.4).rotation.z=.2;
  for(let i=0;i<4;i++)box(p,[1.58,.045,.035],a,0,.35+i*.2,-.60);
  for(const x of [-.8,.8])box(p,[.12,.12,.14],dark,x,1.22,.78);
  box(p,[.36,.32,.4],t.rock,-.52,.31,.2);box(p,[.40,.05,.44],a,-.52,.49,.2);break;
 case 'city':
  [[-.65,-.2,.53,1.7],[0,0,.58,.95],[.65,-.2,.5,1.3]].forEach(([x,z,w,h])=>{
   box(p,[w,h,.65],white,x,h/2+.16,z);box(p,[w+.06,.09,.72],a,x,h+.2,z);
   for(let j=0;j<Math.floor(h/.3);j++)for(const dx of [-.13,.13])pane(x+dx,.4+j*.3,z+.34,.12,.15);
  });box(p,[1.6,.04,.34],dark,0,.15,.83);for(let i=0;i<5;i++)box(p,[.1,.02,.28],white,-.55+i*.27,.18,.83);break;
 case 'arch':
  for(const x of [-.65,.65]){box(p,[.3,1.45,.4],white,x,.85,0);ico(p,.17,a,x,1.65,0);}
  box(p,[1.6,.23,.48],a,0,1.55,0);box(p,[.65,.18,.12],dark,0,1.55,.3);
  for(let i=0;i<3;i++)ico(p,.045,a,-.2+i*.2,1.55,.39);
  box(p,[.22,.55,.24],dark,-.92,.42,.6);box(p,[.28,.06,.31],a,-.92,.73,.6).rotation.x=.25;break;
 case 'orrery':
  cyl(p,.14,.28,1,white,0,.6,0);ico(p,.28,a,0,1.5,0,1);
  ring(.85,.035,0,1.5,0,.65);const hoop=ring(1.02,.03,0,1.5,0,-.45);hoop.rotation.y=.9;
  ico(p,.16,white,.8,1.82,0,1);ico(p,.12,t.rock,-.65,1.02,.3,1);break;
 default:
  wall(0,0,1.3,.95);const roof=cyl(p,0,1.12,.67,a,0,1.48,0,4);roof.rotation.y=Math.PI/4;
  box(p,[.23,.65,.27],t.rock,.47,1.5,-.25);pane(0,.59,.45,.35,.56);
  box(p,[.77,.10,.57],a,0,.98,.68);for(const x of [-.34,.34])cyl(p,.035,.045,.82,white,x,.54,.87);
  for(let i=0;i<4;i++)box(p,[.12,.03,.18],white,-.23+i*.15,1.045,.68);
  for(const x of [-.9,.9]){box(p,[.35,.3,.35],a,x,.25,.5);ico(p,.32,t.flora,x,.64,.5,1);}
 }
 // Utility details give each landmark a human scale.
 for(const x of [-1,1]){box(p,[.16,.2,.16],dark,x,.17,.73);cyl(p,.035,.035,.36,white,x,.45,.73);ico(p,.075,a,x,.67,.73,1);}
 return p;
}
export function flora(k,t,s=1){
 const {box,cyl,ico,beam}=k,p=new T.Group();
 if(t.plant==='crystal'){
  for(let i=0;i<3;i++){const c=cyl(p,0,.15,.75+i*.2,t.flora,(i-1)*.18,.4+i*.06,0,5);c.rotation.z=(i-1)*.25;}
 }else if(t.plant==='cactus'){
  cyl(p,.12,.15,.9,t.flora,0,.46,0,7);for(const x of [-.25,.25]){beam(p,[0,.4,0],[x,.4,0],.07,t.flora);cyl(p,.07,.08,.35,t.flora,x,.55,0,6);}
 }else if(t.plant==='pine'){
  cyl(p,.05,.09,.8,0x705b4b,0,.4,0,6);for(let i=0;i<3;i++)cyl(p,0,.42-i*.08,.6,t.flora,0,.55+i*.24,0,7);
 }else if(t.plant==='palm'){
  beam(p,[0,0,0],[.15,1,0],.07,0x927159);
  for(let i=0;i<6;i++){const l=box(p,[.18,.07,.8],t.flora,.15,1,0);l.rotation.y=i*Math.PI/3;l.rotation.z=.25;}
 }else{
  beam(p,[0,0,0],[0,.8,0],.075,0x7e6553);beam(p,[0,.4,0],[.3,.75,0],.045,0x7e6553);
  ico(p,.4,t.flora,0,.95,0,1);ico(p,.31,t.flora,.28,.8,.1,1);ico(p,.28,t.flora,-.24,.75,-.1,1);
 }
 p.scale.setScalar(s);return p;
}
