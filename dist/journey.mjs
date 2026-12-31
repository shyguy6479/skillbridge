export const steps=[
 ['choose','Role'],['onboard','Profile'],['skills','Skills'],['resume','Résumé'],['match','Skill plan'],['learning','Learn'],['practice','Practice'],['proof','Add proof']
];
export const resumeLimit=10*1024*1024;
export async function checkResume(file){
 if(!file||!file.size)return 'Choose a non-empty résumé file.';
 if(file.size>resumeLimit)return 'Choose a file under 10 MB.';
 const ext=(file.name??'').split('.').pop().toLowerCase();
 const bytes=new Uint8Array(await file.slice(0,4096).arrayBuffer());
 const starts=(...values)=>values.every((v,i)=>bytes[i]===v);
 if(ext==='pdf'&&starts(37,80,68,70,45))return null;
 if(ext==='docx'&&starts(80,75,3,4)){
  // Verify a Word package without unpacking or executing document content.
  const tail=new Uint8Array(await file.slice(Math.max(0,file.size-67000)).arrayBuffer());
  const view=new DataView(tail.buffer,tail.byteOffset,tail.byteLength);
  for(let i=tail.length-22;i>=0;i--){
   if(view.getUint32(i,true)!==0x06054b50||i+22+view.getUint16(i+20,true)!==tail.length)continue;
   const offset=view.getUint32(i+16,true),size=view.getUint32(i+12,true);
   if(size>2*1024*1024||offset+size>file.size)break;
   const directory=new TextDecoder().decode(await file.slice(offset,offset+size).arrayBuffer());
   if(directory.includes('word/document.xml')&&directory.includes('[Content_Types].xml'))return null;
   break;
  }
 }
 if(ext==='txt'&&!bytes.includes(0)){try{new TextDecoder('utf-8',{fatal:true}).decode(bytes,{stream:true});return null}catch{}}
 return 'Choose a valid PDF, DOCX, or UTF-8 TXT résumé.';
}
export function roadmap(current,done=[],skip=[]){
 return steps.map(([key,label])=>({key,label,status:key===current?'current':done.includes(key)?'complete':skip.includes(key)?'skipped':'upcoming'}));
}
function withResume(mode,operation){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('skillbridge-private-files',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('documents');
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(new Error('Storage is busy'));
  req.onsuccess=()=>{
   const db=req.result;let value;
   const tx=db.transaction('documents',mode);
   const q=operation(tx.objectStore('documents'));
   q.onsuccess=()=>{value=q.result};
   tx.oncomplete=()=>{db.close();resolve(value)};
   tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||q.error)};
  };
 });
}
const resumeKey=id=>id?'resume:'+id:'resume';
export const loadResume=id=>withResume('readonly',x=>x.get(resumeKey(id)));
export const storeResume=(file,id)=>withResume('readwrite',x=>x.put(file,resumeKey(id)));
export const removeResume=id=>withResume('readwrite',x=>x.delete(resumeKey(id)));
