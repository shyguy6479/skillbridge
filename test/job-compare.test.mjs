import test from 'node:test';
import assert from 'node:assert/strict';
import {compareResume,suggestSkills} from '../dist/job-compare.mjs';

test('matches exact skills, groups aliases, and ignores negation',()=>{

assert.deepEqual(suggestSkills('JavaScript and C++ required.\nPython is not required.').map(x=>x.skill),['JavaScript','C++']);
assert.deepEqual(compareResume('No experience with Java or AWS; built in Python.\nInterested in Kubernetes.', 'Java, AWS, Python, Kubernetes').matches.map(x=>x.skill),['Python']);
assert.deepEqual(compareResume('Used Amazon Web Services and PostgreSQL.','AWS, Amazon Web Services, SQL, PostgreSQL').matches.map(x=>x.skill),['AWS','PostgreSQL']);
assert.equal(compareResume('Built a user-interview plan.','user-interview plan').matches[0].excerpt,'Built a user-interview plan.');
assert.equal(compareResume('Used C++, C# and .NET.','C++, C#, .NET').total,3);

});


test('matches across varied whitespace and handles Unicode boundaries and overlapping phrases',()=>{
 const skills='Java, SQL, C++, C#, user research, data data, R&D';
 const found=compareResume('JavaScript, éSQL, C+++ and C#.\nUser\t research, xdata data data. R&D',skills);
 assert.deepEqual(found.matches.map(x=>x.skill),['C#','user research','data data','R&D']);
 assert.equal(compareResume('𐐀SQL SQLβ', 'SQL').matches.length,0);
 assert.equal(compareResume('Not familiar with SQL. Built a report in SQL.', 'SQL').matches.length,1);
 assert.equal(suggestSkills('No Java required.\nUsed Java and Git.')[0].excerpt,'Used Java and Git.');
});
