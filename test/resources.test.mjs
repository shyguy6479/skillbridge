import test from 'node:test';
import assert from 'node:assert/strict';
import {rolePresets,degreeOptions,resumeTypes,resourceFor} from '../dist/resources.mjs';
import {skills,safeUrl} from '../dist/model.mjs';
test('role suggestions include multiple disciplines and actual requirements',()=>{
  assert.ok(rolePresets.some(([title])=>title.includes('Cloud')));
  assert.ok(rolePresets.some(([title])=>title.includes('Cybersecurity')));
  assert.ok(rolePresets.every(([,r])=>skills(r).length>=3));
});
test('curated resources have HTTPS website and YouTube destinations',()=>{
  for(const skill of ['Cloud fundamentals','Networking','Cybersecurity fundamentals','Python','SQL','Model evaluation']){
   const r=resourceFor(skill);
   assert.ok(safeUrl(r.url));
   assert.equal(new URL(r.video).hostname,'www.youtube.com');
   assert.ok(r.task);
  }
  assert.equal(resourceFor('invented unsupported skill'),null);
});
test('qualification and résumé lists are full-name choices',()=>{
 assert.ok(degreeOptions.includes('Bachelor of Technology'));
 assert.ok(degreeOptions.includes('Master of Computer Applications'));
 assert.ok(degreeOptions.includes('Other'));
 assert.equal(resumeTypes.length,3);
});
