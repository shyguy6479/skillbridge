import test from 'node:test';
import assert from 'node:assert/strict';
import {readResume} from '../dist/resume-reader.mjs';

test('TXT locally cleans and preserves plain résumé evidence',async()=>{
 const r=await readResume(new File(['Skills\r\nTypeScript  Node.js\tSQL'],'profile.txt'));
 assert.deepEqual(r,{text:'Skills\nTypeScript Node.js SQL',format:'txt',truncated:false,reason:''});
});
test('falsely named and empty files fail with a manual fallback',async()=>{
 for(const file of [new File(['<script>'],'resume.pdf'), new File(['\n\t'],'resume.txt'), new File(['a'],'resume.exe')]){
  const r=await readResume(file);
  assert.equal(r.text,'');
  assert.notEqual(r.reason,'');
 }
});
test('oversized plain résumé extraction is bounded before comparison',async()=>{
 const r=await readResume(new File(['X'.repeat(100_000)],'profile.txt'));
 assert.equal(r.text.length,80_000);
 assert.equal(r.truncated,true);
});

