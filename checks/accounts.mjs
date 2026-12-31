import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright-core';
import {serve} from '../serve.mjs';

let browser,server,url;
before(async()=>{
 if(process.env.SKILLBRIDGE_URL)url=new URL(process.env.SKILLBRIDGE_URL).origin;
 else{
  assert.ok(process.env.DATABASE_URL,'Use a local test database or specify SKILLBRIDGE_URL.');
  server=serve(0);
  await once(server,'listening');
  url='http://127.0.0.1:'+server.address().port;
 }
 browser=await chromium.launch({channel:'chrome'});
});
after(async()=>{await browser?.close();server?.close()});

const credentials=()=>({username:'sbtest'+randomUUID().slice(0,13),password:randomUUID()});
async function api(page,action,fields={},origin=url){
 const r=await page.request.post(url+'/api/account',{
  data:{action,...fields},headers:{Origin:origin,'X-SkillBridge':'1'},timeout:30000
 });
 assert.match(r.headers()['cache-control']||'',/no-store/);
 const body=await r.json();
 return {status:r.status(),...body};
}
async function device(t,width){
 const p=await browser.newPage({viewport:{width,height:845},isMobile:width<600,hasTouch:width<600});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 t.after(async()=>{await p.close();assert.deepEqual(errors,[])});
 p.setDefaultTimeout(30000);
 await p.goto(url);
 return p;
}
async function saved(page){
 await page.locator('#sync-status').filter({hasText:/^Saved$/}).waitFor();
}
async function auth(page,mode,{username,password},move=false){
 await page.click('#account');
 if(mode==='register')await page.click('[data-mode=register]');
 await page.fill('#account-fields [name=username]',username);
 await page.fill('#account-fields [name=password]',password);
 if(mode==='register')await page.fill('[name=confirm]',password);
 if(move)await page.check('[name=move]');
 assert.ok(await page.evaluate(()=>document.querySelector('#account-dialog').scrollWidth<=document.querySelector('#account-dialog').clientWidth));
 const response=page.waitForResponse(r=>r.url().endsWith('/api/account')&&r.request().postDataJSON().action===mode);
 await page.click('#account-fields .primary');
 const r=await response;
 assert.equal(r.status(),200,r.ok()?undefined:'Account request failed with status '+r.status());
 await saved(page);
}
async function signOut(p){
 await p.click('#account');
 await p.click('#sign-out');
 await p.locator('#account').filter({hasText:'Sign in'}).waitFor();
}
async function setup(p){
 await p.click('[data-wizard]');
 await p.fill('[name=title]','Data Analyst');
 await p.click('#target-form .primary');
 await p.fill('[name=name]','Test learner');
 await p.selectOption('[name=degree]', 'Bachelor of Technology');
 await p.fill('[name=specialization]','Computing');
 await p.click('#short-profile-form .primary');
 await p.fill('[name=completed]','SQL');
 await p.click('#short-skills-form .primary');
 await p.click('[data-skip-resume]');
 await p.waitForSelector('.score');
}
async function remove(p,creds){
 const u=await api(p,'login',creds);
 if(u.status===200)assert.equal((await api(p,'delete',{id:u.id,password:creds.password})).status,200);
 else assert.equal(u.status,401);
}

test('Guest transfer, progress and evidence across devices, password change and deletion',async t=>{
 const phone=await device(t,360),desktop=await device(t,1280);
 const creds=credentials();
 let deleted=false;
 try{
  await setup(phone);
  await auth(phone,'register',creds,true);
  assert.equal(await phone.innerText('.score'),'1 / 4');
  await phone.click('[data-learn=Python]');
  await phone.click('[data-mark-lesson]');
  await phone.check('[data-review-check][value="0"]');
  await saved(phone);
  await auth(desktop,'login',creds);
  await desktop.click('[data-resume-skill=Python]');
  assert.equal(await desktop.innerText('#review-progress'),'1 of 3 checks marked');
  await desktop.click('[data-mark-practice]');
  await desktop.fill('[name=artifact]','Synthetic CSV cleaner');
  await desktop.click('#evidence-form .primary');
  await saved(desktop);
  await desktop.click('nav [data-tab=profile]');
  assert.equal(await desktop.inputValue('[name=name]'),'Test learner');
  await desktop.fill('[name=name]','Updated learner');
  await desktop.click('#profile-form .primary');
  await saved(desktop);
  await phone.reload();
  await saved(phone);
  await phone.click('nav [data-tab=match]');
  assert.equal(await phone.innerText('.score'),'2 / 4');
  assert.match(await phone.innerText('#view'),/Synthetic CSV cleaner/);
  await phone.click('nav [data-tab=profile]');
  assert.equal(await phone.inputValue('[name=name]'),'Updated learner');
  assert.doesNotMatch(await phone.evaluate(()=>JSON.stringify(localStorage)),/Test learner|Updated learner|CSV cleaner/);
  await signOut(phone);
  assert.equal(await phone.locator('#resume-plan').isVisible(),false);
  await auth(phone,'login',creds);
  await phone.click('#account');
  await phone.click('[data-mode=password]');
  const next=randomUUID();
  await phone.fill('#account-fields [name=password]',creds.password);
  await phone.fill('[name=newPassword]',next);
  await phone.fill('[name=confirm]',next);
  await phone.click('#account-fields .primary');
  await phone.locator('#account-message').filter({hasText:'Password changed'}).waitFor();
  const old=creds.password;
  creds.password=next;
  assert.equal((await api(desktop,'session')).status,401);
  assert.equal((await api(desktop,'login',{...creds,password:old})).status,401);
  assert.equal((await api(desktop,'login',creds)).status,200);
  await phone.click('[data-mode=delete]');
  await phone.fill('#account-fields [name=password]',next);
  await phone.click('#account-fields .primary');
  await phone.locator('#account').filter({hasText:'Sign in'}).waitFor();
  assert.equal((await api(desktop,'session')).status,401);
  assert.equal((await api(desktop,'login',creds)).status,401);
  deleted=true;
 }finally{if(!deleted)await remove(phone,creds)}
});

test('Independent accounts, session enforcement, invalid plans, stale writes and logout',async t=>{
 const a=await device(t,1200), b=await device(t,390);
 const one=credentials(),two=credentials();
 try{
  assert.equal((await api(a,'session')).status,401);
  assert.equal((await api(a,'register',one,'https://example.org')).status,403);
  assert.equal((await api(a,'register',{...one,password:'short'})).status,400);
  const first=await api(a,'register',one);
  assert.equal(first.status,200);
  assert.equal((await api(b,'register',one)).status,409);
  const second=await api(b,'register',two);
  assert.equal(second.status,200);
  const session=(await a.context().cookies()).find(c=>c.name.endsWith('sb_session'));
  assert.ok(session?.httpOnly);
  if(url.startsWith('https:'))assert.ok(session.secure);
  assert.equal((await api(a,'save',{id:first.id,revision:0,plan:{}})).status,400);
  const update={id:first.id,revision:0,plan:{role:'',profile:{name:'Private example'},roles:[],evidence:[],courses:[],reviews:{},milestones:{},practice:[]}};
  assert.equal((await api(b,'save',update)).status,403);
  assert.equal((await api(a,'save',update)).revision,1);
  assert.equal((await api(a,'save',update)).status,409);
  assert.equal((await api(b,'session',{id:first.id})).plan,null);
  assert.equal((await api(a,'session')).plan.profile.name,'Private example');
  assert.equal((await api(a,'logout',{id:first.id})).status,200);
  assert.equal((await api(a,'session')).status,401);
 }finally{
  await remove(a,one);
  await remove(b,two);
 }
});

test('New signed-in plan handles a connection failure, retry and conflicting devices',async t=>{
 const p=await device(t,320),other=await device(t,1280);
 const user=credentials();
 try{
  await auth(p,'register',user);
  await p.route('**/api/account',route=>route.abort());
  await setup(p);
  await p.waitForSelector('#sync-warning');
  await p.unroute('**/api/account');
  await p.click('#retry-save');
  await saved(p);
  await auth(other,'login',user);
  assert.equal(await other.innerText('.score'),'1 / 4');
  for(const [page,name] of [[other,'First device'],[p,'Second device']]){
   await page.click('nav [data-tab=profile]');
   await page.fill('[name=name]',name);
   await page.click('#profile-form .primary');
   if(page===other)await saved(other);
  }
  await p.locator('#sync-warning').filter({hasText:'Another device'}).waitFor();
  assert.equal((await api(other,'session')).plan.profile.name,'First device');
  p.once('dialog',dialog=>dialog.accept());
  await p.click('#reload-plan');
  await saved(p);
  await p.click('nav [data-tab=profile]');
  assert.equal(await p.inputValue('[name=name]'),'First device');
 }finally{await remove(other,user)}
});

test('Saved résumé files stay on the original device and are separated by account',async t=>{
 const p=await device(t,375), fresh=await device(t,1200);
 const creds=credentials();
 async function manage(page){
  if(await page.isVisible('#toggle'))await page.click('#toggle');
  await page.click('nav:visible [data-tab=jobCompare]');
  await page.click('[data-manage-from-job]');
  await page.waitForSelector('#resume-form');
 }
 try{
  await auth(p,'register',creds);
  await manage(p);
  await p.setInputFiles('[name=resume]',{name:'private-sample.txt',mimeType:'text/plain',buffer:Buffer.from('Local file content. SQL')});
  await p.click('#resume-form .primary');
  await p.waitForSelector('[data-manage-from-job]');
  await saved(p);
  await p.click('[data-manage-from-job]');
  await p.waitForSelector('[data-get-resume]');
  assert.doesNotMatch(JSON.stringify((await api(p,'session')).plan),/private-sample|Local file content/);
  await auth(fresh,'login',creds);
  await manage(fresh);
  assert.equal(await fresh.locator('[data-get-resume]').count(),0);
  await signOut(p);
  await manage(p);
  assert.equal(await p.locator('[data-get-resume]').count(),0);
  await auth(p,'login',creds);
  await manage(p);
  await p.click('[data-delete-resume]');
  await p.locator('[data-get-resume]').waitFor({state:'detached'});
 }finally{await remove(fresh,creds)}
});
