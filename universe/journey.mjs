/* Local exploration checkpoint. No network, account or visitor tracking. */
import {norm} from './core.mjs';
export const JOURNEY_KEY='gule-universe-journey-v1';
const vector=(v,size)=>Array.isArray(v)&&v.length===size&&v.every(x=>typeof x==='number'&&Number.isFinite(x))&&Math.hypot(...v)>.5&&Math.hypot(...v)<1.5;
export function readJourney(storage,planets){
  const empty={version:1,mode:'orbit',selected:null,positions:{}};
  try{
    const saved=JSON.parse(storage.getItem(JOURNEY_KEY));
    if(saved?.version!==1||!['orbit','surface'].includes(saved.mode))return empty;
    const known=new Set(planets.map(p=>p.slug));
    if(!known.has(saved.selected))return empty;
    const positions={};
    for(const slug of known){
      const p=saved.positions?.[slug];
      if(vector(p?.normal,3)&&vector(p?.quaternion,4)&&Number.isFinite(p.heading)){
        positions[slug]={normal:norm(p.normal),quaternion:norm(p.quaternion),heading:p.heading%(2*Math.PI)};
      }
    }
    return {version:1,mode:saved.mode,selected:saved.selected,positions};
  }catch{return empty;}
}
export function saveJourney(storage,journey){
  try{storage.setItem(JOURNEY_KEY,JSON.stringify(journey));return true;}catch{return false;}
}
