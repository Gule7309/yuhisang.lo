'use strict';
// Fixed mock session/day. Pure transitions model checkpoint and daily receipt semantics.
function initialState() { return {revision:0,saved:0,receipt:0,event:'ready'}; }
function transition(state, action) {
  switch(action) {
    case 'reset': return initialState();
    case 'edit': return {...state,revision:state.revision+1,event:'edited'};
    case 'fail': return {...state,event:'failed'};
    case 'save': return {...state,saved:state.revision,event:'saved_event'};
    case 'submit':
      if(state.revision===0 || state.saved!==state.revision) return {...state,event:'blocked'};
      if(state.receipt===1) return {...state,event:'duplicate'};
      return {...state,receipt:1,event:'awarded'};
    default: return state;
  }
}
function mountDemo(root) {
  const controls=root.querySelector('[data-demo-controls]');
  const status=root.querySelector('[data-demo-status]');
  const values=Object.fromEntries([...root.querySelectorAll('[data-value]')].map(el=>[el.dataset.value,el]));
  const messages=Object.fromEntries([...root.querySelectorAll('[data-message]')].map(el=>[el.dataset.message,el.textContent]));
  if(!controls || !status || !values.revision || !values.saved || !values.receipt) return;
  let state=initialState();
  function render() {
    for(const key of ['revision','saved','receipt']) values[key].textContent=String(state[key]);
    status.textContent=messages[state.event] || '';
  }
  root.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>{
    state=transition(state,button.dataset.action);render();
  }));
  render();controls.hidden=false;
}
if(typeof document!=='undefined') document.querySelectorAll('[data-workout-demo]').forEach(mountDemo);
if(typeof module!=='undefined') module.exports={initialState,transition,mountDemo};
