/* Progressive enhancement: all public timeline records remain readable without JS. */
(()=>{
"use strict";
const controls=document.querySelector("[data-journey-controls]");
const cards=[...document.querySelectorAll("[data-journey-item]")];
if(!controls||!cards.length)return;
const buttons=[...controls.querySelectorAll("[data-journey-filter]")];
const count=document.querySelector("[data-journey-count]");
const empty=document.querySelector("[data-journey-empty]");
const valid=new Set(["all","notes","milestones"]);
function filter(category){
 const selected=valid.has(category)?category:"all";
 let shown=0;
 for(const card of cards){
  const visible=selected==="all"||card.dataset.journeyType===selected;
  card.hidden=!visible;
  if(visible)shown++;
 }
 for(const button of buttons)button.setAttribute("aria-pressed",
  String(button.dataset.journeyFilter===selected));
 if(count)count.textContent=shown+" "+(count.dataset.label||"entries");
 if(empty)empty.hidden=shown>0;
}
for(const button of buttons)button.addEventListener("click",()=>{
 filter(button.dataset.journeyFilter);
});
controls.hidden=false;
filter("all");
})();
