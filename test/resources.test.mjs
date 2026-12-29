import test from 'node:test';
import assert from 'node:assert/strict';
import {rolePresets,degreeOptions,resourceFor,requirementsFor} from '../dist/resources.mjs';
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
test('education qualification choices are full names',()=>{
 assert.ok(degreeOptions.includes('Bachelor of Technology'));
 assert.ok(degreeOptions.includes('Master of Computer Applications'));
 assert.ok(degreeOptions.includes('Other'));
});
test('Role suggestions handle title variants and leave unrecognized roles editable',()=>{
 for(const [title,requirements] of rolePresets)assert.equal(requirementsFor(title),requirements);
 for(const title of ['data analyst','ML Engineer','cloud engineer intern','Cyber Security','Front-End Developer','Full Stack Engineer','Software Developer']){
  assert.ok(skills(requirementsFor(title)).length>=3,title);
 }
 assert.equal(requirementsFor('Unlisted role'),'');
});
