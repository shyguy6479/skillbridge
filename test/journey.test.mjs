import test from 'node:test';
import assert from 'node:assert/strict';
import {checkResume,resumeLimit,roadmap} from '../dist/journey.mjs';
test('roadmap gives current state precedence and represents skips separately',()=>{
 const r=roadmap('skills',['choose','onboard','skills'],['resume']);
 assert.deepEqual(r.slice(0,5).map(x=>x.status),['complete','complete','current','skipped','upcoming']);
 assert.equal(r.filter(x=>x.status==='current').length,1);
});
test('accepts supported data and rejects disguised PDF or invalid ZIP',async()=>{
 assert.equal(await checkResume(new File(['%PDF-1.4\n'],'sample.pdf')),null);
 assert.equal(await checkResume(new File(['Résumé text'],'sample.txt')),null);
 assert.match(await checkResume(new File(['<script>'],'sample.pdf')),/valid/);
 assert.match(await checkResume(new File([new Uint8Array([80,75,3,4])],'sample.docx')),/valid/);
});
test('rejects empty, unsupported and oversized files',async()=>{
 assert.match(await checkResume(new File([],'empty.txt')),/non-empty/);
 assert.match(await checkResume(new File(['text'],'file.html')),/valid/);
 assert.match(await checkResume({name:'big.pdf',size:resumeLimit+1}),/10 MB/);
});
