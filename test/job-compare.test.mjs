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

