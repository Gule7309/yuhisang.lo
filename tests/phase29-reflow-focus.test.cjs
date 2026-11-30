'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
test('focus indicators use legible deep-blue outlines',()=>{
 for(const file of ['style.css','project-pages.css','admin/review.css','admin/publish.html']){
  assert.match(read(file),/outline:\s*3px solid #245f91/,file);
 }
});
test('publishing page supports keyboard skip navigation to main content',()=>{
 const html=read('admin/publish.html');
 assert.match(html,/<a class="skip" href="#main-content">跳至主要內容<\/a>/);
 assert.match(html,/<main id="main-content">/);
 assert.match(html,/\.skip:focus-visible\{/);
});
test('accessibility audit checks 320px reflow and reduced motion',()=>{
 const source=read('scripts/audit_accessibility.cjs');
 assert.match(source,/\[320,390,1280\]/);
 assert.match(source,/setViewportSize\(\{width:320,height:700\}\)/);
 assert.match(source,/reducedMotion:'reduce'/);
 assert.match(source,/skip\.outlineWidth>=2/);
});
