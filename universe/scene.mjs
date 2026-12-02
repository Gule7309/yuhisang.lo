import * as T from './vendor/three.module.js';
import {clamp,radial,angle,slerp,navigationGraph,findPath,walkable,growth,seedRandom,canTransition} from './core.mjs';
import {v3,makeWorld,releaseWorld,ship,astronaut,attach,PAD,SPAWN,LANDMARKS} from './models.mjs';
import {AdaptiveResolution} from './performance.mjs';

const UP=new T.Vector3(0,1,0),ease=x=>x*x*(3-2*x);
export class UniverseScene {
  constructor(canvas,data,hooks={}) {
    this.canvas=canvas;this.data=data;this.hooks=hooks;this.state='orbit';this.elapsed=0;
    this.paused=false;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(38,1,.1,250);
    this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.24;
    this.renderer.shadowMap.enabled=false;
    this.scene.add(new T.HemisphereLight(0xdce8ff,0x967e60,2.5));
    this.sun=new T.DirectionalLight(0xffe4b9,3.6);this.sun.position.set(-8,18,14);
    this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);
    Object.assign(this.sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:55});
    this.sun.shadow.bias=-.001;this.sun.shadow.normalBias=.02;this.scene.add(this.sun);
    const fill=new T.DirectionalLight(0x8abaff,1.15);fill.position.set(12,3,-8);this.scene.add(fill);
    this.orbit=new T.Group();this.scene.add(this.orbit);
    this.world=null;this.orbits=[];this.selected=data.planets[0];
    this.ship=ship();this.scene.add(this.ship.group);this.ship.group.position.set(-3.3,-3.6,12);
    this.actor=astronaut();this.actor.group.visible=false;
    this.raycaster=new T.Raycaster();this.pointer=new T.Vector2();
    this.path=[];this.pendingLandmark=null;this.keys=new Set();this.frames=[];
    this.normal=[...SPAWN];this.moveDistance=0;this.quality='auto';this.lastTime=0;
    this.adaptive=new AdaptiveResolution();this.renderedFrames=0;
    this.drawStars();this.buildOrbit();this.resize();
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);
    this.abort=new AbortController();const signal=this.abort.signal;
    canvas.addEventListener('pointerdown',e=>{this.down={x:e.clientX,y:e.clientY,time:performance.now()};},{signal});
    canvas.addEventListener('pointerup',e=>{
      if(!this.down||Math.hypot(e.clientX-this.down.x,e.clientY-this.down.y)>9)return;
      this.pick(e);this.down=null;
    },{signal});
    canvas.addEventListener('keydown',e=>{
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D'].includes(e.key)){
        if(this.state!=='exploring'||this.paused)return;e.preventDefault();this.keys.add(e.key.toLowerCase());this.path=[];this.pendingLandmark=null;
      }
      if(e.key.toLowerCase()==='e'&&this.state==='exploring'&&!this.paused){
        const near=LANDMARKS.find(l=>angle(this.normal,l.entry)<.25);
        if(near)this.hooks.onLandmark?.(near.id);
      }
    },{signal});
    document.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()),{signal});
    canvas.addEventListener('blur',()=>this.keys.clear(),{signal});
    document.addEventListener('visibilitychange',()=>{
      this.lastTime=0;this.keys.clear();this.adaptive.resetWindow();
      if(!document.hidden)this.schedule();
    },{signal});
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();cancelAnimationFrame(this.raf);this.hooks.onError?.('context');
    },{signal});
    this.schedule();
  }
  drawStars(){
    const r=seedRandom(93),positions=[],colors=[];
    for(let i=0;i<310;i++){
      const p=v3(radial(Math.asin(r()*2-1)*180/Math.PI,r()*360)).multiplyScalar(65);
      positions.push(...p.toArray());const c=.45+r()*.4;colors.push(c,c+.04,1);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    this.stars=new T.Points(g,new T.PointsMaterial({size:.09,vertexColors:true,transparent:true,opacity:.8,depthWrite:false}));
    this.scene.add(this.stars);
  }
  buildOrbit(){
    this.orbits=this.data.planets.map(p=>{
      const w=makeWorld(p,1,false);w.root.userData.planet=p.slug;this.orbit.add(w.root);return {...w,planet:p};
    });
    this.layoutOrbit();
  }
  layoutOrbit(){
    const main=this.orbits.find(w=>w.planet.slug===this.selected.slug);let index=0;
    const related=this.data.relations.filter(e=>e.from===this.selected.slug||e.to===this.selected.slug)
      .map(e=>e.from===this.selected.slug?e.to:e.from);
    const peers=[...new Set([...related,...this.data.planets.map(p=>p.slug)])].filter(id=>id!==this.selected.slug).slice(0,2);
    const slots=[[-3.8,2.8,-4.5],[4.2,3.2,-3]];
    for(const w of this.orbits){
      w.root.visible=w===main||peers.includes(w.planet.slug);
      if(w===main){w.root.position.set(0,-.9,0);w.root.scale.setScalar(.55);}
      else if(w.root.visible){w.root.position.set(...slots[index%slots.length]);w.root.scale.setScalar(.20+((index++%3)*.018));}
    }
    // Curated relation curves are updated whenever selection changes.
    for(const child of [...this.orbit.children])if(child.userData.route){child.geometry.dispose();child.material.dispose();this.orbit.remove(child);}
    for(const e of this.data.relations){
      const a=this.orbits.find(w=>w.planet.slug===e.from),b=this.orbits.find(w=>w.planet.slug===e.to);
      if(!a||!b||!a.root.visible||!b.root.visible||![e.from,e.to].includes(this.selected.slug))continue;
      const mid=a.root.position.clone().lerp(b.root.position,.5);mid.z+=1;
      const line=new T.Line(new T.BufferGeometry().setFromPoints(new T.QuadraticBezierCurve3(a.root.position.clone(),mid,b.root.position.clone()).getPoints(32)),
        new T.LineDashedMaterial({color:0x9bbbec,transparent:true,opacity:.35,dashSize:.12,gapSize:.13}));
      line.computeLineDistances();line.userData.route=true;this.orbit.add(line);
    }
  }
  select(planet){if(this.state!=='orbit')return;this.selected=planet;this.layoutOrbit();this.hooks.onSelect?.(planet);}
  resize(){
    const rect=this.canvas.getBoundingClientRect();this.width=rect.width;this.height=rect.height;
    const cap=this.quality==='low'?.75:this.quality==='high'?1.7:this.adaptive.ratio;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,cap));
    this.renderer.setSize(rect.width,rect.height,false);
    this.camera.aspect=rect.width/rect.height;this.camera.updateProjectionMatrix();
  }
  setQuality(value){
    if(!['auto','low','high'].includes(value))return;
    this.quality=value;this.adaptive.resetWindow();this.renderer.shadowMap.enabled=value==='high';
    this.renderer.shadowMap.type=T.PCFShadowMap;this.resize();
  }
  setPaused(value){this.paused=value;this.keys.clear();this.touchMove=null;this.lastTime=0;this.adaptive.resetWindow();}
  transition(next){
    if(!canTransition(this.state,next))return false;
    this.state=next;this.elapsed=0;this.keys.clear();this.hooks.onState?.(next);return true;
  }
  travel(planet,visits=0) {
    if(this.state!=='orbit')return false;
    const startShip=this.ship.group.getWorldPosition(new T.Vector3());
    this.selected=planet;this.path=[];this.graph=null;this.pendingLandmark=null;this.experiment=false;this.experimentElapsed=0;
    if(this.world)releaseWorld(this.world);
    const links=this.data.relations.filter(e=>e.from===planet.slug||e.to===planet.slug).length;
    this.growth=growth(planet.content_units,links,visits);
    this.world=makeWorld({...planet,link_count:links},this.growth.scale,true);this.scene.add(this.world.root);
    this.world.root.quaternion.setFromUnitVectors(v3(SPAWN),new T.Vector3(.02,.78,.626).normalize());
    this.world.root.scale.setScalar(.55);this.world.root.position.y=-.9;this.orbit.visible=false;
    this.ship.group.rotation.set(0,0,0);this.ship.group.scale.setScalar(1);
    this.shipAnchor=attach(this.world.root,this.ship.group,PAD,this.world.radius);
    this.shipAnchor.updateWorldMatrix(true,false);
    this.approachStart=this.shipAnchor.worldToLocal(startShip.clone());
    this.ship.group.position.set(0,9,0);this.ship.ramp.visible=false;
    this.ship.legs.visible=true;this.ship.hatch.visible=true;
    this.actor.group.removeFromParent();this.actor.group.visible=false;
    attach(this.world.root,this.actor.group,SPAWN,this.world.radius+.025);
    this.actorAnchor=this.actor.group.parent;this.normal=[...SPAWN];
    this.actor.group.scale.setScalar(1.22);
    this.transition('approaching');
    return true;
  }
  disembark(){
    if(this.state!=='docked')return;
    this.ship.ramp.visible=true;this.ship.hatch.visible=false;
    this.actor.group.visible=true;
    const n=radial(27,-25);this.setNormal(n,false);
    this.transition('disembarking');
  }
  board(){
    if(this.state!=='exploring')return;
    this.path=[];this.pendingLandmark=null;this.boardStart=[...this.normal];
    this.transition('boarding');
  }
  launch(){if(this.state==='docked')this.transition('launching');}
  skip(){
    if(this.state==='approaching'){
      this.world.root.scale.setScalar(1);this.world.root.position.y=0;
      this.ship.group.position.set(0,0,0);this.ship.group.rotation.set(0,0,0);this.transition('docked');
    }
    else if(this.state==='disembarking'){this.setNormal(SPAWN);this.transition('exploring');}
    else if(this.state==='boarding'){this.actor.group.visible=false;this.ship.ramp.visible=false;this.ship.hatch.visible=true;this.transition('docked');}
    else if(this.state==='launching')this.backToOrbit();
  }
  backToOrbit(){
    if(this.state!=='orbit')this.transition('orbit');
    this.ship.group.removeFromParent();this.scene.add(this.ship.group);this.ship.group.scale.setScalar(1);
    this.actor.group.removeFromParent();this.actor.group.visible=false;
    if(this.world){releaseWorld(this.world);this.world=null;}
    this.graph=null;this.path=[];this.orbit.visible=true;this.selected=this.selected||this.data.planets[0];this.layoutOrbit();
    this.pathLine=null;
    this.hooks.onState?.('orbit');
  }
  returnToShip(){
    if(this.state!=='exploring')return;
    this.path=[];this.pendingLandmark=null;
    this.setNormal(radial(27,-22));this.hooks.onMessage?.('atShip');
  }
  walkTo(normal,landmark=null) {
    if(this.state!=='exploring'||this.paused)return false;
    this.graph??=navigationGraph(this.world.obstacles);
    const route=findPath(this.normal,normal,this.graph);
    if(!route){this.hooks.onMessage?.('blocked');return false;}
    this.path=route;this.pendingLandmark=landmark;this.keys.clear();this.showPath(route);return true;
  }
  visit(id){
    const l=LANDMARKS.find(l=>l.id===id);if(!l)return;
    if(angle(this.normal,l.entry)<.15)this.hooks.onLandmark?.(id);
    else this.walkTo(l.entry,id);
  }
  setNormal(n,rotate=true) {
    if(rotate){
      const q=new T.Quaternion().setFromUnitVectors(v3(this.normal),v3(n)).invert();
      this.world.root.quaternion.multiply(q).normalize();
    }
    this.normal=[...n];this.actorAnchor.position.copy(v3(n).multiplyScalar(this.world.radius+.028));
    this.actorAnchor.quaternion.setFromUnitVectors(UP,v3(n));
  }
  showPath(route){
    this.clearPath();
    if(!route.length)return;
    const pts=[];let prev=this.normal;
    for(const n of route){for(let i=0;i<10;i++)pts.push(v3(slerp(prev,n,i/10)).multiplyScalar(this.world.radius+.055));prev=n;}
    pts.push(v3(route.at(-1)).multiplyScalar(this.world.radius+.055));
    this.pathLine=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineDashedMaterial({color:0x6b94c5,dashSize:.12,gapSize:.12}));
    this.pathLine.computeLineDistances();this.world.root.add(this.pathLine);
  }
  clearPath(){
    if(this.pathLine){this.pathLine.removeFromParent();this.pathLine.geometry.dispose();this.pathLine.material.dispose();this.pathLine=null;}
  }
  pick(event){
    if(this.paused)return;
    this.canvas.focus({preventScroll:true});
    const rect=this.canvas.getBoundingClientRect();
    this.pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    this.raycaster.setFromCamera(this.pointer,this.camera);
    if(this.state==='orbit'){
      const hits=this.raycaster.intersectObjects(this.orbit.children,true);
      for(const hit of hits){let obj=hit.object;while(obj&&!obj.userData.planet)obj=obj.parent;
        if(obj){const p=this.data.planets.find(p=>p.slug===obj.userData.planet);this.select(p);break;}}
      return;
    }
    if(this.state!=='exploring')return;
    const hits=this.raycaster.intersectObject(this.world.root,true);
    for(const hit of hits){
      const o=hit.object;
      const id=o.userData.landmark||(o.userData.instanceLandmarks&&o.userData.instanceLandmarks[hit.instanceId]);
      if(id){this.visit(id);return;}
      if(o.userData.ground){const n=this.world.root.worldToLocal(hit.point.clone()).normalize();this.walkTo(n.toArray());return;}
    }
  }
  cameraPose(){
    const aspect=this.camera.aspect;
    const orbit=this.state==='orbit';
    const radius=orbit?5:this.world?.radius||5;
    const framing=orbit?1.4:this.overview?1.8:aspect>1.1?1.52:1.18;
    const distance=radius/(Math.sin(19*Math.PI/180)*Math.min(aspect,1.12))*framing;
    const direction=orbit?new T.Vector3(0,.12,1):new T.Vector3(.32,.48,.85).normalize();
    const look=new T.Vector3(0,orbit?.5:.1,0);
    const goal=direction.multiplyScalar(distance).add(look);
    // Landscape leaves room for the reading/selection sheet, portrait for the bottom controls.
    const shift=aspect>1.1?(orbit?3.4:3.1):0;
    goal.x-=shift;look.x-=shift;
    return {goal,look};
  }
  updateMovement(dt){
    if(this.state!=='exploring'||this.paused)return;
    let next=null;
    if(this.keys.size||this.touchMove){
      const h=this.touchMove?this.touchMove.x:((this.keys.has('d')||this.keys.has('arrowright')?1:0)-(this.keys.has('a')||this.keys.has('arrowleft')?1:0));
      const vert=this.touchMove?this.touchMove.y:((this.keys.has('w')||this.keys.has('arrowup')?1:0)-(this.keys.has('s')||this.keys.has('arrowdown')?1:0));
      if(h||vert){
        const n=v3(this.normal).applyQuaternion(this.world.root.quaternion);
        const right=new T.Vector3(1,0,0).applyQuaternion(this.camera.quaternion).projectOnPlane(n).normalize();
        const forward=n.clone().cross(right).normalize();
        const dir=right.multiplyScalar(h).add(forward.multiplyScalar(vert)).normalize().applyQuaternion(this.world.root.quaternion.clone().invert());
        const a=1.8*dt/this.world.radius;
        next=v3(this.normal).multiplyScalar(Math.cos(a)).addScaledVector(dir,Math.sin(a)).normalize().toArray();
        if(!walkable(next,this.world.obstacles))next=null;
      }
    }else if(this.path.length){
      const goal=this.path[0],d=angle(this.normal,goal),step=1.8*dt/this.world.radius;
      next=slerp(this.normal,goal,Math.min(1,step/Math.max(d,1e-8)));
      if(d<=step+.001)this.path.shift();
    }
    if(next){
      const old=this.normal;
      const d=angle(old,next);this.moveDistance+=d*this.world.radius;
      const direction=v3(next).sub(v3(old)).applyQuaternion(this.world.root.quaternion).normalize();
      this.setNormal(next);
      const forward=new T.Vector3(0,0,1).applyQuaternion(this.actorAnchor.getWorldQuaternion(new T.Quaternion()));
      const up=v3(next).applyQuaternion(this.world.root.quaternion);
      this.actor.group.rotation.y=Math.atan2(up.dot(forward.clone().cross(direction)),forward.dot(direction));
      const swing=Math.sin(this.moveDistance*9)*.45;
      this.actor.legs.forEach((l,i)=>l.rotation.x=swing*(i?-1:1));
      this.actor.arms.forEach((l,i)=>l.rotation.x=swing*(i?1:-1));
    } else {
      this.actor.legs.forEach(l=>l.rotation.x*=.7);this.actor.arms.forEach(l=>l.rotation.x*=.7);
    }
    if(!this.path.length&&this.pathLine){
      this.clearPath();const pending=this.pendingLandmark;this.pendingLandmark=null;
      if(pending)this.hooks.onLandmark?.(pending);
    }
  }
  setExperiment(value){
    this.experiment=Boolean(value);
    this.experimentElapsed=0;
    if(this.world?.yard)this.world.yard.ring.scale.setScalar(value?1.22:.72);
  }
  projected(n,height=0){
    if(!this.world)return null;
    this.world.root.updateMatrixWorld(true);
    const p=v3(n).multiplyScalar(this.world.radius+height).applyMatrix4(this.world.root.matrixWorld);
    const normal=v3(n).applyQuaternion(this.world.root.quaternion);
    if(normal.dot(this.camera.position.clone().sub(p).normalize())<.08)return null;
    p.project(this.camera);
    if(Math.abs(p.x)>1||Math.abs(p.y)>1||p.z>1)return null;
    return {x:(p.x+1)*this.width/2,y:(1-p.y)*this.height/2};
  }
  schedule(){if(this.disposed||document.hidden)return;cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(t=>this.tick(t));}
  tick(time){
    if(this.disposed||document.hidden)return;
    const raw=this.lastTime?(time-this.lastTime)/1000:1/60,dt=Math.min(.04,raw);this.lastTime=time;
    if(!this.paused)this.elapsed+=dt;
    const duration=this.reduced ? .1 : 4.2;
    if(this.state==='orbit'){
      for(const w of this.orbits)if(!this.reduced)w.root.rotation.y+=dt*.035;
      this.ship.group.position.set(-3.3,-3.6,12);
      this.ship.group.rotation.set(.18,-.6,-.2);this.ship.group.scale.setScalar(1.2);
      this.ship.ramp.visible=false;this.ship.legs.visible=false;
      for(const jet of this.ship.jets)jet.visible=true;
    }else if(!this.paused){
      const t=ease(clamp(this.elapsed/duration,0,1));
      if(this.state==='approaching'){
        const approach=ease(clamp(this.elapsed/duration/.7,0,1));
        this.world.root.scale.setScalar(.55+.45*approach);this.world.root.position.y=-.9*(1-approach);
        if(this.elapsed/duration<.7){
          const curve=new T.QuadraticBezierCurve3(this.approachStart,new T.Vector3(-2,5,3),new T.Vector3(0,1.5,0));
          this.ship.group.position.copy(curve.getPoint(approach));
        }else this.ship.group.position.set(0,1.5*(1-ease(clamp((this.elapsed/duration-.7)/.3,0,1))),0);
        this.ship.group.rotation.y=-.22*(1-t);
        for(const jet of this.ship.jets){jet.visible=true;jet.scale.y=.5+.12*Math.sin(time*.01);}
        if(t>=1){this.ship.group.position.y=0;this.transition('docked');}
      }else if(this.state==='disembarking'){
        const k=ease(clamp(this.elapsed/(this.reduced ? .1 : 1.5),0,1));
        this.setNormal(slerp(radial(27,-25),SPAWN,k));
        this.actor.legs[0].rotation.x=Math.sin(k*15)*.3;this.actor.legs[1].rotation.x=-Math.sin(k*15)*.3;
        if(k>=1)this.transition('exploring');
      }else if(this.state==='boarding'){
        const k=ease(clamp(this.elapsed/(this.reduced ? .1 : 1.5),0,1));
        this.setNormal(slerp(this.boardStart,radial(27,-25),k));
        if(k>=1){this.actor.group.visible=false;this.ship.ramp.visible=false;this.ship.hatch.visible=true;this.transition('docked');}
      }else if(this.state==='launching'){
        this.ship.group.position.y=t*10;for(const jet of this.ship.jets)jet.visible=true;
        this.world.root.scale.setScalar(1-.6*t);
        if(t>=1)this.backToOrbit();
      }else for(const jet of this.ship.jets)jet.visible=false;
    }
    if(this.world)this.ship.shadow.position.y=.035-this.ship.group.position.y;
    this.updateMovement(dt);
    if(this.world?.yard){
      this.experimentElapsed=(this.experimentElapsed||0)+dt;
      const goal=this.experiment?.42:-.45;
      this.world.yard.bot.position.x+=(goal-this.world.yard.bot.position.x)*Math.min(1,dt*3);
      const yard=this.world.yard,when=this.selected.slug==='when2ask';
      yard.missingOption.visible=when&&this.experiment;
      if(!when&&this.experiment){
        const u=ease(clamp(this.experimentElapsed/1.3,0,1));
        yard.papers.position.set(-.35+u,.08+.20*Math.sin(u*Math.PI),.63-.33*u);
      }else yard.papers.position.set(-.35,.08,.63);
    }
    const pose=this.cameraPose();const smoothing=this.lastPose?Math.min(1,dt*5):1;
    this.camera.position.lerp(pose.goal,smoothing);this.lastPose=true;
    this.look??=pose.look.clone();this.look.lerp(pose.look,smoothing);this.camera.lookAt(this.look);
    this.scene.updateMatrixWorld(true);
    this.renderer.render(this.scene,this.camera);
    this.renderedFrames++;
    this.hooks.onFrame?.(this);
    if(!this.paused){
      this.frames.push(raw*1000);if(this.frames.length>300)this.frames.shift();
      // Keep observing throughout travel and exploration, including severe slowdowns.
      if(this.quality==='auto'&&this.adaptive.observe(raw*1000))this.resize();
    }
    this.schedule();
  }
  diagnostics(){
    const frames=[...this.frames].sort((a,b)=>a-b),avg=frames.reduce((a,b)=>a+b,0)/(frames.length||1);
    return {state:this.state,planet:this.selected.slug,normal:this.normal,radius:this.world?.radius,
      cameraSettled:this.camera.position.distanceTo(this.cameraPose().goal)<.03,
      actorVisible:this.actor.group.visible,pathLength:this.path.length,experiment:Boolean(this.experiment),
      papersX:this.world?.yard.papers.position.x,missingCandidateVisible:this.world?.yard.missingOption.visible,
      worldQuaternion:this.world?.root.quaternion.toArray(),walkingDistance:this.moveDistance,
      frameSamples:frames.length,fps:avg?1000/avg:0,p95:frames[Math.floor(frames.length*.95)]||0,
      renderCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,
      geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,
      pixelRatio:this.renderer.getPixelRatio(),adaptiveLevel:this.adaptive.level,renderedFrames:this.renderedFrames,
      drawingBuffer:{width:this.renderer.domElement.width,height:this.renderer.domElement.height},webgl:true};
  }
  dispose(){
    this.disposed=true;cancelAnimationFrame(this.raf);this.observer.disconnect();this.abort.abort();this.clearPath();
    if(this.world)releaseWorld(this.world);
    for(const w of this.orbits)releaseWorld(w);
    this.renderer.dispose();
  }
}
