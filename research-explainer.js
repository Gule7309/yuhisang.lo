'use strict';
// An educational decision table, not an empirical or production agent policy.
function illustrativeDecision(intent, authority, impact) {
  if (!['unclear','clear'].includes(intent) || !['unknown','granted','denied'].includes(authority) || !['low','high'].includes(impact)) return 'abstain';
  if (authority === 'denied') return 'abstain';
  if (intent === 'unclear') return 'clarify';
  if (authority === 'unknown' || impact === 'high') return 'confirm';
  return 'execute';
}
function mountExplainer(root) {
  const inputs = Object.fromEntries([...root.querySelectorAll('[data-input]')].map(el => [el.dataset.input, el]));
  const cards = [...root.querySelectorAll('[data-decision]')];
  if (!inputs.intent || !inputs.authority || !inputs.impact || cards.length !== 4) return;
  const controls = root.querySelector('[data-explainer-controls]');
  const reset = root.querySelector('[data-reset]');
  const heading = root.querySelector('[data-explainer-heading]');
  const fallback = root.querySelector('[data-fallback-heading]');
  if (!controls || !reset || !heading || !fallback) return;
  function render() {
    const result = illustrativeDecision(inputs.intent.value, inputs.authority.value, inputs.impact.value);
    for (const card of cards) card.hidden = card.dataset.decision !== result;
  }
  for (const field of Object.values(inputs)) field.addEventListener('change', render);
  reset.addEventListener('click', () => {
    inputs.intent.value = 'unclear'; inputs.authority.value = 'unknown'; inputs.impact.value = 'low'; render();
  });
  render();
  fallback.hidden = true; heading.hidden = false; controls.hidden = false;
}
if (typeof document !== 'undefined') document.querySelectorAll('[data-research-explainer]').forEach(mountExplainer);
if (typeof module !== 'undefined') module.exports = {illustrativeDecision, mountExplainer};
