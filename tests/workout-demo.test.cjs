'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {initialState,transition}=require('../workout-demo.js');
test('checkpoint failure preserves durable revision and blocks stale completion',()=>{
  let s=transition(initialState(),'edit');
  s=transition(s,'save');assert.equal(s.saved,1);
  s=transition(s,'edit');s=transition(s,'fail');assert.equal(s.saved,1);assert.equal(s.revision,2);
  s=transition(s,'submit');assert.equal(s.event,'blocked');assert.equal(s.receipt,0);
  s=transition(s,'save');assert.equal(s.saved,2);
  s=transition(s,'submit');assert.equal(s.event,'awarded');assert.equal(s.receipt,1);
  s=transition(s,'submit');assert.equal(s.event,'duplicate');assert.equal(s.receipt,1);
  s=transition(s,'edit');s=transition(s,'save');s=transition(s,'submit');assert.equal(s.receipt,1);
  assert.deepEqual(transition(s,'reset'),initialState());
});
test('empty workout cannot create receipt',()=>{
  assert.equal(transition(initialState(),'submit').receipt,0);
});
