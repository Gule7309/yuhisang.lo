import * as T from './vendor/three.module.js';
import {seedRandom} from './core.mjs';
// One precomputed CSS sky and two 3D star layers. No per-frame nebula shader.
export function makeCosmos(scene,viewport){
 const r=seedRandom(90210),canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#030817';ctx.fillRect(0,0,2048,1024);
 ctx.globalCompositeOperation='screen';
 for(let i=0;i<230;i++){
  const x=r()*2048,y=450+160*Math.sin(x/320)+(r()-.5)*250,s=45+r()*160;
  const g=ctx.createRadialGradient(x,y,0,x,y,s);
  g.addColorStop(0,i%3===0?'rgba(77,44,124,0.075)':'rgba(31,90,125,0.075)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-s,y-s,s*2,s*2);
 }
 // Canvas gradient dithering can form a visible grid in these dark, layered
 // colors. Smooth the baked nebula and replace that pattern with fine grain.
 ctx.save();ctx.globalCompositeOperation='copy';ctx.filter='blur(1.5px)';ctx.drawImage(canvas,0,0);ctx.restore();
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
 for(let i=0;i<pixels.data.length;i+=4){const grain=(r()-.5)*1.5;for(let c=0;c<3;c++)pixels.data[i+c]+=grain;pixels.data[i+3]=255;}
 ctx.putImageData(pixels,0,0);
 for(let i=0;i<3500;i++){
  const x=r()*2048,y=r()*1024,alpha=.18+r()*.68,size=r()>.985?1.7:.3+r()*.7;
  ctx.fillStyle=`rgba(${r()>.5?'180,205,245':'241,212,183'},${alpha})`;ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
  if(size>1.5){ctx.fillStyle='rgba(140,180,235,.12)';ctx.fillRect(x-5,y-.35,10,.7);ctx.fillRect(x-.35,y-5,.7,10);}
 }
 // Keep the still sky outside the WebGL pass. The browser can composite it
 // without shading an extra fullscreen textured quad on every animation frame.
 const backdrop=document.createElement('div');backdrop.className='cosmos-sky';
 backdrop.setAttribute('aria-hidden','true');backdrop.style.backgroundImage=`url(${canvas.toDataURL('image/png')})`;
 viewport.before(backdrop);
 const layers=[];
 for(let l=0;l<2;l++){
  const points=[];for(let i=0;i<180;i++){
   const z=r()*2-1,a=r()*Math.PI*2,rad=40+l*30,c=Math.sqrt(1-z*z);points.push(c*Math.cos(a)*rad,z*rad,c*Math.sin(a)*rad);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const m=new T.PointsMaterial({color:l?0xc4dafa:0xffd8b1,size:l?.055:.085,transparent:true,opacity:.85,depthWrite:false});
  const stars=new T.Points(g,m);scene.add(stars);layers.push(stars);
 }
 return {
  dispose(){backdrop.remove();for(const s of layers){s.geometry.dispose();s.material.dispose();s.removeFromParent();}}
 };
}
