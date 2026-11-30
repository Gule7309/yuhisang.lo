'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {illustrativeDecision} = require('../research-explainer.js');
test('all 12 hypothetical decision combinations, revocation takes priority', () => {
  for (const intent of ['unclear','clear']) for (const authority of ['unknown','granted','denied']) for (const impact of ['low','high']) {
    const expected = authority === 'denied' ? 'abstain' : intent === 'unclear' ? 'clarify' : authority === 'unknown' || impact === 'high' ? 'confirm' : 'execute';
    assert.equal(illustrativeDecision(intent,authority,impact), expected);
  }
  assert.equal(illustrativeDecision('clear','invalid','low'),'abstain');
});
