import test from 'node:test';
import assert from 'node:assert/strict';
import { match, skills, safeUrl } from '../dist/model.mjs';
test('same skill aliases do not inflate the requirements or coverage', () => {
  const requirements = 'SQL, Structured Query Language, Git';
  assert.equal(skills(requirements).length, 2);
  assert.equal(match({requirements}, [{skill:'SQL', artifact:'Three queries'}, {skill:'Structured Query Language', artifact:'Same queries'}]).percent,50);
});
test('missing and negative evidence do not count', () => {
  assert.equal(match({requirements:'SQL, Git'}, [{skill:'SQL', artifact:'No SQL yet'}, {skill:'Git', artifact:''}]).covered,0);
});
test('recording proof updates coverage on a real-shaped role', () => {
  const role = {requirements:'Python, API design, Distributed systems, Service architecture, Testing, Software design'};
  const evidence = [{skill:'Python',artifact:'Data cleanup notebook'}];
  assert.equal(match(role,evidence).percent,17);
  assert.equal(match(role,[...evidence,{skill:'Testing',artifact:'Integration tests'}]).percent,33);
});
test('outbound destinations require clean HTTPS URLs', () => {
  assert.equal(safeUrl('javascript:alert(0)'),'');
  assert.equal(safeUrl('https://user:password@example.com'),'');
  assert.equal(safeUrl('https://example.com/'),'https://example.com/');
});
test('Shorthand skills map to matching role requirements without double counting',()=>{
 assert.deepEqual(skills('JS, JavaScript, ReactJS, React, NodeJS, Node.js'),['JavaScript','React','Node.js']);
});
