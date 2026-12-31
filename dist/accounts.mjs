const $=s=>document.querySelector(s);
const dialog=$('#account-dialog');
const button=$('#account');
const status=$('#sync-status');
const warning=$('#sync-warning');
const fields=$('#account-fields');
let user=null, pending=null, saving=null, error=null, busy=false;
let getGuest=()=>null, clearGuest=()=>{};
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('skillbridge-auth'):null;
const active=()=>{try{return /(?:^|; )(?:__Host-)?sb_active=1(?:;|$)/.test(document.cookie)}catch{return false}};
export const accountId=()=>user?.id;
export const planRevision=()=>user?.revision;
const sessionKey=id=>'skillbridge-active-journey:'+id;

async function request(action,params={}){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),20000);
 try{
  const response=await fetch('/api/account',{method:'POST',signal:controller.signal,
   credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-SkillBridge':'1'},
   body:JSON.stringify({action,...params})});
  const body=await response.json();
  if(!response.ok)throw Object.assign(new Error(body.error),{status:response.status});
  return body;
 }catch(e){
  if(e.status)throw e;
  throw new Error('Could not connect. Check your connection and try again.');
 }finally{clearTimeout(timeout)}
}

function showSync(){
 status.hidden=!user;
 status.textContent=error?'Save failed':saving||pending?'Saving…':'Saved';
 warning.hidden=!error;
 if(error){
  $('#sync-problem').textContent='Unsaved changes. '+error.message;
  $('#retry-save').hidden=[401,403,409].includes(error.status);
 }
}
async function drain(){
 while(pending){
  const plan=pending;
  const response=await request('save',{id:user.id,revision:user.revision,plan});
  user.revision=response.revision;
  document.dispatchEvent(new Event('plan-saved'));
  if(pending===plan)pending=null;
 }
}
function flush(){
 if(saving||!pending)return saving;
 error=null;
 saving=drain().catch(e=>{error=e}).finally(()=>{
  saving=null;
  showSync();
  if(pending&&!error)flush();
 });
 showSync();
 return saving;
}
export function savePlan(state){
 pending=JSON.parse(JSON.stringify(state));
 if(!error)flush();
 showSync();
}
$('#retry-save').onclick=flush;
$('#reload-plan').onclick=()=>{
 if(confirm('Discard unsaved changes on this device and reload the saved plan?')){
  pending=null;
  location.reload();
 }
};
window.addEventListener('beforeunload',event=>{
 if(pending){event.preventDefault();event.returnValue=''}
});
window.addEventListener('online',()=>{if(error&&!error.status)flush()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
// Refresh a read-only plan on return. Never interrupt a form or discard pending work.
function mayRefresh(){
 return user&&!busy&&!pending&&!saving&&!document.querySelector('dialog[open]')&&
  ['match','home'].includes(document.body.dataset.screen);
}
document.addEventListener('visibilitychange',async()=>{
 if(document.hidden||!mayRefresh())return;
 try{
  const latest=await request('session');
  if(mayRefresh()&&(latest.id!==user.id||latest.revision>user.revision))location.reload();
 }catch(e){if(e.status===401&&mayRefresh())location.reload()}
});
function changed(){
 channel?.postMessage('changed');
 location.reload();
}
if(channel)channel.onmessage=()=>{
 if(!pending){if(user)forgetTab(user.id);location.reload()}
 else{
  error=new Error('Sign-in changed in another tab. Reload to continue.');
  showSync();
 }
};
function forgetTab(id){
 try{
  sessionStorage.removeItem(sessionKey(id));
  for(const key of Object.keys(sessionStorage)){
   if(key.startsWith('["skillbridge-proof","'+id+'",'))sessionStorage.removeItem(key);
  }
 }catch{}
}

const secret=(name,label,kind='current-password')=>`<label>${label}
 <input type="password" name="${name}" autocomplete="${kind}" required minlength="12" maxlength="128"></label>`;
function screen(mode){
 const registering=mode==='register';
 const auth=registering||mode==='login';
 const deleting=mode==='delete';
 const titles={login:'Welcome back',register:'Create your account',account:'Your account',password:'Change password',delete:'Delete account'};
 $('#account-heading').textContent=titles[mode];
 $('#account-message').textContent='';
 let html;
 if(auth){
  html=`<p class="muted">${registering?'Save your profile, projects and progress across devices. Keep your password safe. There’s no email reset.':'Sign in to pick up your plan on any device.'}</p>
   <form data-account-form="${mode}">
   <label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="32"></label>
   ${secret('password',registering?'Password (12–128 characters)':'Password',registering?'new-password':'current-password')}
   ${registering?secret('confirm','Confirm password','new-password'):''}
   ${getGuest()?'<div class="chips"><label><input type="checkbox" name="move">Move my guest profile and plan to this account if it’s empty.</label><small>This removes the guest plan from this browser after saving. Résumé files and drafts stay on this device.</small></div>':''}
   <button class="primary">${registering?'Create account':'Sign in'}</button>
   </form>
   <button class="text-link" data-mode="${registering?'login':'register'}">${registering?'Already have an account? Sign in':'New to SkillBridge? Create account'}</button>`;
 }else if(mode==='account'){
  html=`<p>Signed in as <strong id="signed-in-name"></strong></p>
   <p class="muted">Profile, skills, saved evidence and progress sync across devices. Résumé files and unfinished drafts stay on this device.</p>
   <div class="actions"><button data-mode="password">Change password</button><button id="sign-out" class="primary">Sign out</button></div>
   <button class="text-link danger" data-mode="delete">Delete account</button>`;
 }else{
  html=`<p>${deleting?'This permanently deletes your account, profile and all saved progress.':'Other devices will be signed out.'}</p>
   <form data-account-form="${mode}">
   ${secret('password','Current password')}
   ${deleting?'':secret('newPassword','New password (12–128 characters)','new-password')+secret('confirm','Confirm new password','new-password')}
   <button class="primary">${deleting?'Permanently delete account':'Save new password'}</button></form>
   <button class="text-link" data-mode="account">Cancel</button>`;
 }
 fields.innerHTML=html;
 if($('#signed-in-name'))$('#signed-in-name').textContent=user.username;
 if(!dialog.open)dialog.showModal();
 fields.querySelector('input')?.focus();
}
function message(text){
 const box=$('#account-message');
 box.textContent=text;
 if(text&&dialog.open)box.scrollIntoView({block:'nearest'});
}
async function perform(action,data){
 if(busy)return;
 busy=true;
 fields.inert=true;
 message('Please wait…');
 try{
  if(user){
   await flush();
   if(pending)throw new Error('Your plan has unsaved changes. Close this window and check the save warning.');
   data.id=user.id;
  }
  if(data.confirm!==undefined&&data.confirm!==(data.newPassword??data.password))throw new Error('Passwords do not match.');
  delete data.confirm;
  const move=Boolean(data.move);
  delete data.move;
  if(move&&action==='register')data.plan=getGuest();
  const result=await request(action,data);
  if(action==='password'){
   screen('account');
   message('Password changed. Other devices have been signed out.');
   return;
  }
  if(action==='delete'||action==='logout'){
   forgetTab(user.id);
   if(action==='delete')await import('./journey.mjs').then(m=>m.removeResume(user.id)).catch(()=>{});
  }else{
   if(!active())throw new Error('Enable cookies and sign in again. Your guest plan is unchanged.');
   if(move){
    if(action==='login'&&result.plan){
     alert('This account already has a plan. Your guest plan is still available after signing out.');
    }else{
     if(action==='login')await request('save',{id:result.id,revision:result.revision,plan:getGuest()});
     clearGuest();
    }
   }
  }
  changed();
 }catch(e){
  if((action==='logout'||action==='delete')&&e.status===401){forgetTab(user.id);changed();return}
  if(active()&&!user){
   alert('Signed in, but your guest plan could not be moved. It remains available when you sign out.');
   changed();return;
  }
  message(e.message);
 }finally{busy=false;fields.inert=false}
}
button.onclick=()=>screen(user?'account':'login');
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
$('#account-close').onclick=()=>{if(!busy)dialog.close()};
dialog.onclose=()=>{fields.replaceChildren();message('')};
fields.addEventListener('click',e=>{
 if(e.target.dataset.mode)screen(e.target.dataset.mode);
 if(e.target.id==='sign-out')perform('logout',{});
});
fields.addEventListener('submit',e=>{
 e.preventDefault();
 perform(e.target.dataset.accountForm,Object.fromEntries(new FormData(e.target)));
});

export async function startAccount(guest,clear){
 getGuest=guest;
 clearGuest=clear;
 if(!active())return null;
 const main=$('main'), header=$('header');
 main.inert=header.inert=true;
 $('#intro').hidden=true;
 $('#toast').textContent='Opening your saved plan…';
 try{
  const result=await request('session');
  user={id:result.id,username:result.username,revision:result.revision};
  button.textContent='Account';
  button.title='Signed in as '+user.username;
  $('#privacy-note').textContent='Your profile and progress sync across devices.';
  $('#toast').textContent='';
  showSync();
  return result;
 }catch(e){
  if(e.status===401){$('#toast').textContent='Session expired. Sign in again to access your saved plan.';return null}
  $('#toast').textContent=e.message+' ';
  const retry=document.createElement('button');
  retry.textContent='Retry';
  retry.onclick=()=>location.reload();
  $('#toast').append(retry);
  main.inert=false;
  return false;
 }finally{
  if(!$('#toast button'))main.inert=header.inert=false;
 }
}
