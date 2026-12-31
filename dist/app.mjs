import {accountId,startAccount,savePlan,planRevision} from './accounts.mjs';
import {icon,printFor,popular,dialogs,fieldOf,fields} from './guide.mjs';
import {clean,normalize,skills,match,safeUrl} from './model.mjs';
import {rolePresets,degreeOptions,resourceFor,practiceFor,requirementsFor} from './resources.mjs';
import {steps,roadmap,checkResume,loadResume,storeResume,removeResume} from './journey.mjs';
import {suggestSkills,compareResume} from './job-compare.mjs';
import {readResume} from './resume-reader.mjs';
const starter={profile:{name:'',education:'',degree:'',otherDegree:'',specialization:'',github:'',projects:'',certifications:'',completedSkills:''},evidence:[],roles:[],courses:[],role:'',practice:[],reviews:{},milestones:{}};
const key='skillbridge-v2';let state=JSON.parse(JSON.stringify(starter));
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved){
  state={...state,...saved,profile:{...state.profile,...saved.profile}};
  for(const list of ['roles','evidence','courses','practice']){
   state[list]=Array.isArray(state[list])?state[list].filter(Boolean):[];
  }
  for(const key of ['milestones','reviews']){
   if(!state[key]||typeof state[key]!=='object')state[key]={};
  }
 }
 else{
  const old=JSON.parse(localStorage.getItem('skillbridge-v1'));
  if(old){
   const sampleProof=['Data cleanup notebook with reproducible input and output.','Joins and aggregation in a retail metrics project.','Feature branches and reviewed commits in a team project.','Trained and compared two classifiers on a fixed train split.'];
   if(old.profile?.name&&old.profile.name!=='Ananya Rao'){state.profile={...state.profile,...old.profile};if(old.profile.education==='B.Tech · Artificial Intelligence & Machine Learning')state.profile.education='';if(old.profile.projects==='Retail search relevance lab; product query dashboard')state.profile.projects=''}
   state.evidence=(old.evidence??[]).filter(x=>!sampleProof.includes(x.artifact));
   state.roles=(old.roles??[]).filter(x=>!['ml','data'].includes(x.id));
   state.courses=(old.courses??[]).filter(x=>!['eval','viz'].includes(x.id));
   if(state.roles.some(r=>r.id===old.role))state.role=old.role;
   localStorage.setItem(key,JSON.stringify(state));
  }
 }
}catch{}
let tab='home';let chosenSkill='';let apply=false;let draftRole=null;let savedResume=null;let requirementsDraft='';let roleDraft='';let wizardData=null;let fileLoading=true;let fileBusy=false;let resumeReturn=null;
const $=s=>document.querySelector(s);
const guestFlow='skillbridge-active-journey';
const flowKey=()=>accountId()?guestFlow+':'+accountId():guestFlow;
const flowStore=()=>accountId()?sessionStorage:localStorage;
function restoreFlow(){
 try{
  const v=JSON.parse(flowStore().getItem(flowKey()));
  if(!v||!steps.some(([t])=>t===v.tab))return;
  if(v.tab!=='choose'&&!v.draftRole&&!state.roles.length)return;
  if(accountId()&&!v.draftRole&&v.revision!==planRevision())return;
  tab=v.tab;
  draftRole=v.draftRole;
  roleDraft=v.roleDraft||'';
  requirementsDraft=v.requirementsDraft??(draftRole?.requirements||requirementsFor(roleDraft));
  wizardData=v.wizardData;
  chosenSkill=v.chosenSkill||'';
 }catch{}
}
function rememberFlow(){
 try{
  flowStore().setItem(flowKey(),JSON.stringify({tab,draftRole,roleDraft,requirementsDraft,wizardData,chosenSkill,revision:planRevision()}));
 }catch{}
}
document.addEventListener('plan-saved',rememberFlow);

const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const role=()=>state.roles.find(r=>r.id===state.role)??state.roles[0];
function persist(message){
 if(accountId()){
  savePlan(state);
  $('#toast').textContent=message;
  return;
 }
 try{localStorage.setItem(key,JSON.stringify(state));$('#toast').textContent=message}catch{$('#toast').textContent=message+' Browser storage is unavailable; changes last only until reload.'}}
function navigate(t){
 if(tab==='jobCompare'&&t!=='jobCompare')jobCompare=emptyComparison();
 if(tab==='resume'&&t!=='resume')resumeReturn=null;
 tab=t;apply=false;render();
 window.scrollTo(0,0);
 if(t!=='home')$('#view h2')?.focus({preventScroll:true});
}
function launchWizard(title='',requirements=requirementsFor(title)){draftRole=null;requirementsDraft=requirements;roleDraft=title;wizardData=null;chosenSkill='';navigate('choose')}
const ext=(url,label)=>safeUrl(url)?'<a href="'+E(safeUrl(url))+'" target="_blank" rel="noopener noreferrer">'+E(label)+'</a>':'';
const input=(name,label,value='',required=false,type='text')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+E(value)+'" '+(required?'required ':'')+'maxlength="300"></label>';
const area=(name,label,v='',required=false)=>'<label>'+label+'<textarea name="'+name+'" '+(required?'required ':'')+'maxlength="1500">'+E(v)+'</textarea></label>';
const card=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
const select=(name,label,values,current,placeholder)=>'<label>'+label+'<select name="'+name+'" '+(tab==='onboard'?'required':'')+'><option value="">'+E(placeholder)+'</option>'+values.map(v=>'<option '+(current===v?'selected ':'')+'value="'+E(v)+'">'+E(v)+'</option>').join('')+'</select></label>';
const compare=r=>{
 const stated=new Set(skills(state.profile.completedSkills).map(normalize));
 const m=match(r,state.evidence);
 const rows=m.rows.map(x=>({...x,stated:stated.has(normalize(x.skill))}));
 const have=rows.filter(x=>x.proof||x.stated).length;
 return {...m,rows,have,score:m.total?Math.round(have*100/m.total):0};
};


const needs=r=>r?compare(r).rows.filter(x=>!x.proof&&!x.stated).map(x=>x.skill):[];
function nextStage(r,skill){
 const progress=state.milestones[r.id];
 const reached=type=>Array.isArray(progress?.[type])&&progress[type].some(x=>normalize(x)===normalize(skill));
 return reached('practice')?'proof':reached('learning')?'practice':'learning';
}
function currentGap(r){
 const gaps=needs(r);
 if(!gaps.length)return '';
 return gaps.find(x=>normalize(x)===normalize(chosenSkill))||
  gaps.find(x=>normalize(x)===normalize(state.milestones[r.id]?.lastSkill))||
  gaps.find(x=>nextStage(r,x)!=='learning')||gaps[0];
}
function proofSkill(r){
 if(!r)return '';
 return compare(r).rows.find(x=>!x.proof&&normalize(x.skill)===normalize(chosenSkill))?.skill||currentGap(r);
}
const proofKey=()=>JSON.stringify(['skillbridge-proof',...(accountId()?[accountId()]:[]),role().id,normalize(proofSkill(role()))]);
function getDraft(){
 try{return JSON.parse(sessionStorage.getItem(proofKey()))||{}}catch{return {}}
}
function saveDraft(f){
 const status=$('#draft-status');
 try{
  sessionStorage.setItem(proofKey(),JSON.stringify({artifact:f.elements.artifact.value,url:f.elements.url.value}));
  status.textContent='Draft saved in this tab. Save evidence to update your plan.';
 }catch{status.textContent='Draft storage unavailable. Save evidence before leaving.'}
}
function markMilestone(type){
 const r=role(),skill=currentGap(r);if(!r||!skill)return false;
 const progress=state.milestones[r.id]??{learning:[],practice:[]};
 progress[type]=[...new Set([...(progress[type]??[]),normalize(skill)])];
 progress.lastSkill=skill;chosenSkill=skill;state.milestones[r.id]=progress;
 persist(type==='learning'?'Lesson marked reviewed.':'Practice marked complete.');
 return true;
}
function flowBox(current){
 const r=role();const setup=current==='choose'||Boolean(draftRole);
 const done=[];
 if(setup){
  if(draftRole&&current!=='choose')done.push('choose');
  if(wizardData?.profileDone)done.push('onboard');
  if(wizardData?.skillsDone)done.push('skills');
 }else if(r){
  done.push('choose','match');
  if(state.profile.name&&state.profile.degree&&state.profile.specialization)done.push('onboard');
  if(r.skillsSaved||skills(state.profile.completedSkills).length)done.push('skills');
  const gap=current==='proof'?proofSkill(r):currentGap(r);
  if(gap){
   const stage=nextStage(r,gap);
   if(stage!=='learning')done.push('learning');
   if(stage==='proof')done.push('practice');
  }else{
   if(state.milestones[r.id]?.learning?.length)done.push('learning');
   if(state.milestones[r.id]?.practice?.length)done.push('practice');
   if(compare(r).covered>0)done.push('proof');
  }
 }
 if(savedResume&&current!=='choose')done.push('resume');
 const skipped=[];
 if(wizardData?.skillsDone&&!skills(wizardData.completed).length||!setup&&r?.skillsSaved&&!skills(state.profile.completedSkills).length)skipped.push('skills');
 if(!setup&&state.resumeSkipped&&!savedResume)skipped.push('resume');
 const index=steps.findIndex(([key])=>key===current);
 if(current==='resume'&&!setup)return '';
 const trail=roadmap(current,done.filter(key=>!skipped.includes(key)),skipped);
 const active=trail.slice(index<4?0:4,index<4?4:8);
 const item=x=>`<li data-state="${x.status}" ${x.status==='current'?'aria-current="step"':''}>
  <span class="step">${x.status==='complete'?icon('check'):x.status==='skipped'?'–':active.indexOf(x)+1}</span>
  <span>${x.label}</span></li>`;
 return `<section class="trail" aria-label="Your roadmap"><ol>${active.map(item).join('')}</ol>
 <details><summary>Full roadmap</summary><ol>${trail.map(x=>`<li><span>${x.label}</span><span>${x.status}</span></li>`).join('')}</ol></details></section>`;
}

function careerButton(title){
 const list=skills(requirementsFor(title));
 const preview=list.slice(0,2).map(x=>x.replace(' fundamentals',''));
 return `<button class="career" data-wizard="${E(title)}">
   <span class="row">${printFor(title)}${icon('up')}</span>
   <strong>${E(title)}</strong>
   <span class="summary">${E(preview.join(' · '))} <span>+${list.length-2} more</span></span>
 </button>`;
}
function renderHome(){
 return `<section class="paths"><div class="row"><h2>Popular career paths</h2>
  <button class="text-link" data-tab="explore">View all careers ${icon('arrow')}</button></div>
  <div class="careers">${popular.map(careerButton).join('')}</div></section>`;
}
function renderRole(){
 const choices=rolePresets.map(([title])=>'<option value="'+E(title)+'"></option>').join('');
 const form='<form id="target-form"><label>Target role<input name="title" list="roles" value="'+E(roleDraft)+'" placeholder="Choose a role or type your own" required maxlength="140"></label><datalist id="roles">'+choices+'</datalist>'
  +'<label>Required skills<small>Edit the suggestions or add your own, separated by commas or new lines.</small><textarea name="requirements" required maxlength="1500">'+E(requirementsDraft)+'</textarea></label>'
  +'<div class="actions"><button class="primary">Continue '+icon('arrow')+'</button><button type="button" data-tab="home">Back</button></div></form>';
 return '<div class="wizard">'+card('What’s your target role?',form)+'</div>';
}
const initialWizard=()=>({name:state.profile.name,degree:state.profile.degree,otherDegree:state.profile.otherDegree,specialization:state.profile.specialization,completed:state.profile.completedSkills});
function readStep(id){
 const form=$(id);if(!form)return;
 wizardData={...(wizardData??initialWizard()),...Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,clean(v)]))};
}
function renderWizardProfile(){
 if(!draftRole)return renderRole();
 const p=wizardData??initialWizard();
 const field=(n,label,example)=>'<label>'+label+'<input name="'+n+'" value="'+E(p[n])+'" placeholder="'+E(example)+'" maxlength="140" required></label>';
 return '<div class="wizard">'+card('Build your profile','<p class="muted">Target role: '+E(draftRole.title)+'</p><form id="short-profile-form">'+field('name','Full name','e.g. Alex Patel')+select('degree','Education',degreeOptions,p.degree,'Select your qualification')+'<div data-custom-degree '+(p.degree==='Other'?'':'hidden')+'><label>Other qualification<input name="otherDegree" value="'+E(p.otherDegree)+'" '+(p.degree==='Other'?'required':'')+' placeholder="Enter the full qualification name" maxlength="140"></label></div>'+field('specialization','Field of study','e.g. Computer Science and Engineering')+'<div class="actions"><button class="primary">Continue '+icon('arrow')+'</button><button type="button" data-back-target>Back</button></div></form>')+'</div>';
}
function renderSkills(){
 if(!draftRole)return renderRole();
 const p=wizardData??initialWizard();
 return '<div class="wizard">'+card('Which skills do you know?','<p class="muted">Choose from the skills for your role or type your own. You can skip this step.</p><form id="short-skills-form"><div class="actions choices">'+skills(draftRole.requirements).map(x=>'<button type="button" data-skill="'+E(x)+'" aria-pressed="'+skills(p.completed).some(s=>normalize(s)===normalize(x))+'">'+E(x)+'</button>').join('')+'</div><label>My skills<small>Separate skills with commas or new lines.</small><textarea name="completed" placeholder="e.g. Linux, Networking, Git" maxlength="1500">'+E(p.completed)+'</textarea></label><div class="actions"><button class="primary">Continue '+icon('arrow')+'</button><button type="button" data-back-profile>Back</button></div></form>')+'</div>';
}
function renderResume(){
 if(fileLoading)return '<div class="wizard">'+card('Upload your résumé','<p role="status">Checking for a saved file…</p>')+'</div>';
 return '<div class="wizard">'+card('Upload your résumé','<p class="muted">PDF, DOCX, or TXT up to 10 MB. Your file stays in this browser. You can use the file to find skills for your plan or compare a job.</p>'+(savedResume?'<div class="card"><strong>Saved on this device</strong><p>'+E(savedResume.name)+' · '+Math.max(1,Math.ceil(savedResume.size/1024))+' KB</p><div class="actions"><button data-get-resume>Download saved file</button><button data-delete-resume>Remove file</button></div></div>':'')+'<form id="resume-form"><label>Résumé file<input name="resume" type="file" accept=".pdf,.docx,.txt"></label><div class="actions"><button class="primary">'+(savedResume?'Save and continue':'Upload and continue')+'</button><button type="button" data-skip-resume>'+(savedResume?'Continue with saved résumé':'Continue without résumé')+'</button><button type="button" '+(draftRole?'data-back-skills':'data-leave-resume')+'>Back</button></div></form>')+'</div>';
}
function finishSetup(){
 if(draftRole){
  const p=wizardData??initialWizard();const id=draftRole.id||uniqueId();
  const next={...draftRole,id,skillsSaved:true,requirements:skills(draftRole.requirements||requirementsFor(draftRole.title)).join(', ')};
  state.roles=state.roles.some(r=>r.id===id)?state.roles.map(r=>r.id===id?next:r):[...state.roles,next];
  state.profile={...state.profile,name:p.name,degree:p.degree,otherDegree:p.otherDegree,specialization:p.specialization,education:p.degree,completedSkills:skills(p.completed).join(', ')};
  state.role=id;draftRole=null;wizardData=null;chosenSkill='';
 }
 persist(savedResume?'Résumé saved in this browser.':role()&&!resumeReturn?'Your skill plan is ready.':'You can add a résumé later.');
 leaveResume();
}
function leaveResume(){
 if(resumeReturn){
  const {job,requirements,generated}=resumeReturn;
  Object.assign(jobCompare,{job,requirements,generated});
  navigate('jobCompare');return;
 }
 navigate(role()?'match':'home');
}
function downloadStored(file){
 const u=URL.createObjectURL(file);const a=document.createElement('a');a.href=u;a.download=file.name||'resume';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}

async function findResumeSkills(button){
 const file=savedResume, r=role(), out=$('#skill-suggestions');
 button.disabled=true;
 out.textContent='Checking your résumé for skills in this role…';
 const parsed=await readResume(file);
 if(!button.isConnected)return;
 button.disabled=false;
 if(!parsed.text){out.textContent=parsed.reason;return}
 const gaps=needs(r), {matches,total}=compareResume(parsed.text,gaps);
 const note=parsed.truncated||total<gaps.length?' Only part of the file or list was checked.':'';
 if(!matches.length){out.textContent='No additional skills found for this role.'+note;return}
 out.innerHTML='<form id="review-skills-form" class="card">'+
  '<h3>Which of these skills do you know?</h3><p>Your résumé mentions these skills. Add the ones you choose to your profile as self-reported skills across all roles.'+note+'</p>'+
  '<div class="chips">'+matches.map(x=>'<label><input type="checkbox" name="confirmed" value="'+E(x.skill)+'">'+E(x.skill)+'</label>').join('')+'</div>'+
  '<button class="primary">Add selected skills</button></form>';
}
function renderMatch(){
 const r=role();if(!r)return renderRole();
 const m=compare(r);
 const emptyPlan=requirementsFor(r.title)?'Review the suggested skills in Edit requirements to start your plan.':'Use Edit requirements to enter the skills for this role.';
 const focus=currentGap(r);
 const stage=nextStage(r,focus);
 const actionLabel={learning:'Start learning',practice:'Resume practice',proof:'Add proof'}[stage];
 const rows=m.rows.map(x=>{
  const pending=nextStage(r,x.skill);
  const status=x.proof?'Evidence added':x.stated?'Self-reported':
   pending==='proof'?'Practice done':pending==='practice'?'Lesson done':'To improve';
  const action=x.stated?`<button data-proof="${E(x.skill)}">Add proof</button>`:`<button data-learn="${E(x.skill)}">See resources</button>`;
  return `<li><div class="row">
    <div><strong>${E(x.skill)}</strong><small class="${x.proof||x.stated?'good':'gap'}">${status}</small></div>
    ${x.proof?ext(x.proof.url,'View artifact'):action}</div>
    ${x.proof?`<p class="muted">${E(x.proof.artifact)}</p>`:''}</li>`;
 }).join('');
 const sorted=state.roles.map(item=>({item,summary:compare(item)})).sort((a,b)=>b.summary.score-a.summary.score);
 const roleDeck=sorted.map(({item,summary})=>`
  <button class="card" data-role="${E(item.id)}" aria-pressed="${item.id===r.id}">
   <span class="row"><span>${E(item.title)}</span><span class="good">${summary.total?summary.score+'%':'Not scored'}</span></span>
   <small>${E([item.company,item.location].filter(Boolean).join(' · ')||'Personal target')}</small>
  </button>`).join('');
 const href=safeUrl(r.url);
 const preview=href?`<p class="notice"><strong>Eligibility not verified.</strong> ${E(r.eligibility||'Check eligibility on the employer page.')}</p>
 <div class="actions"><button class="primary" data-review>Review application</button></div>
 ${apply?`<div class="card" id="application-preview"><h3>Application preview</h3>
  <p>${E(state.profile.name||'Your profile')} · ${E(r.title)}</p><p>Nothing has been sent.</p>
  ${ext(href,'Confirm and open the application page')}</div>`:''}`:'';
 const coverage=m.total?`
  <div class="row progress-label"><div class="score">${m.have} / ${m.total}</div>
   <div>Skills covered<small>${m.covered} with evidence</small></div>
   <span>${m.total-m.have} to work on</span></div>
  <progress aria-label="Role skill coverage" max="${m.total}" value="${m.have}"></progress>
  ${focus?`<div class="card next-lesson"><div class="eyebrow">${stage==='learning'?'Learn next':'Pick up where you left off'}</div><h3>${E(focus)}</h3>
  <button class="primary" data-resume-skill="${E(focus)}">${actionLabel} ${icon('arrow')}</button></div>`:
  '<p class="card good">All required skills covered. You can add proof for any self-reported skill below.</p>'}
  <div id="resume-skills" ${savedResume&&focus?'':'hidden'}>
   <button data-find-skills>Find skills in my saved résumé</button>
   <div id="skill-suggestions" aria-live="polite"></div>
  </div>
  <ul class="requirements">${rows}</ul>`:`<p class="notice">${emptyPlan}</p>`;
 return `<div class="grid">
  <section class="panel"><div class="row role-heading"><div><h2>${E(r.title)}</h2>
   <p class="muted">${E([r.company,r.location].filter(Boolean).join(' · ')||'Personal career target')}</p></div>
   ${printFor(r.title)}</div>
   ${coverage}<div class="actions"><button data-tab="profile">Edit skills</button>
   <button data-edit-requirements="${E(r.id)}">Edit requirements</button></div>${preview}
  </section>
  <aside class="panel"><h2>Your roles</h2><div class="deck">${roleDeck}</div>
   <button class="text-link" data-new-target>+ Add a target role</button>
   <div class="tools">
    <button data-tab="resume">Manage résumé ${icon('arrow')}</button>
    <button data-tab="jobCompare">Compare a job ${icon('arrow')}</button>
    <button data-tab="builder">Add a job or course ${icon('arrow')}</button>
   </div>
   <p class="mini-note">Percentages show your skill coverage based on your checklist and evidence.</p>
  </aside></div>`;
}
function renderProfile(){
 const p=state.profile;
 const field=(n,label,place,type='text')=>'<label>'+label+'<input name="'+n+'" type="'+type+'" value="'+E(p[n])+'" placeholder="'+E(place)+'" maxlength="300"></label>';
 const evidence=state.evidence.map((x,i)=>'<div class="card"><div class="row"><strong>'+E(x.skill)+'</strong><button type="button" data-remove="'+i+'" aria-label="Remove '+E(x.skill)+' evidence">Remove</button></div><p>'+E(x.artifact)+'</p>'+ext(x.url,'View artifact')+'</div>').join('');
 return '<div class="grid">'+card('Your profile','<p class="muted">'+(accountId()?'Your saved profile is available on all your devices.':'Changes are saved in this browser.')+'</p><form id="profile-form">'+field('name','Full name','e.g. Alex Patel')+select('degree','Education',degreeOptions,p.degree,'Select a qualification')+'<div data-custom-degree '+(p.degree==='Other'?'':'hidden')+'>'+field('otherDegree','Other qualification','Enter the full qualification name')+'</div>'+field('specialization','Field of study','e.g. Computer Science and Engineering')+field('github','GitHub or portfolio URL','e.g. https://github.com/your-name','url')+area('completedSkills','Completed skills',p.completedSkills)+area('projects','Projects',p.projects)+area('certifications','Certifications',p.certifications)+'<button class="primary">Save profile</button></form>')+'<div class="deck">'+card('Your résumé','<p id="saved-file" class="muted">'+(savedResume?'Saved on this browser: '+E(savedResume.name):'No file saved yet.')+'</p><button data-tab="resume">Manage résumé</button> <button data-tab="jobCompare">Compare a job</button>')+card('Skill evidence','<p class="muted">Add a project, notebook or other artifact to support your skills.</p><div class="deck">'+evidence+'</div>'+evidenceForm(''))+'</div></div>';
}
function evidenceForm(prefill){
 const proof=tab==='proof',draft=proof?getDraft():{};
 return '<form id="evidence-form" class="section">'+
  (proof?'<h3>'+E(prefill)+'</h3><input name="skill" type="hidden" value="'+E(prefill)+'">':'<h3>Add proof of a skill</h3>'+input('skill','Skill',prefill,true))+
  area('artifact','What did you build or demonstrate?',draft.artifact,true)+
  input('url','Artifact link (optional)',draft.url,false,'url')+
  (proof?'<p class="mini-note" id="draft-status">'+(draft.artifact||draft.url?'Draft restored. Save evidence to update your plan.':'Drafts stay in this tab until you save or close it.')+'</p>':'')+
  '<button class="primary">Save evidence</button></form>';
}
function renderLearning(){
 const r=role();
 if(!r)return card('Your learning plan','<p class="muted">Add a target role and some skills to see what to work on.</p><button class="primary" data-wizard>Set your target role</button>');
 const gaps=compare(r).rows.filter(x=>!x.proof&&!x.stated).map(x=>x.skill);
 const focus=currentGap(r);
 const resource=resourceFor(focus);
 const relevant=c=>normalize(c.skill)===normalize(focus);
 const saved=state.courses.slice().sort((a,b)=>Number(relevant(b))-Number(relevant(a)))
  .map(c=>'<article class="card"><div class="eyebrow">'+E(c.skill)+'</div><h3>'+E(c.title)+'</h3><p>'+E(c.teacher)+' · '+(Number(c.price)?'₹'+E(c.price):'Free')+'</p><p>'+E(c.task)+'</p>'+ext(c.url,'Open course')+'</article>').join('');
 const library=saved?card('Saved resources','<div class="deck">'+saved+'</div>'):'';
 const yt=focus?'https://www.youtube.com/results?search_query='+encodeURIComponent(focus+' beginner tutorial'):'';
 let focusContent=focus?'<h3>'+E(focus)+'</h3>':(compare(r).total?'<p class="good">No remaining gaps against your current list.</p>':'<p class="notice">Add requirements in My skill plan to start learning.</p>');
 if(resource)focusContent+='<div class="card"><p class="eyebrow">Curated starting point</p><h3>'+E(resource.title)+'</h3><p>'+E(resource.task)+'</p><div class="actions">'+ext(resource.url,'Open learning website')+ext(resource.video,resource.videoLabel)+'</div></div>';
 else if(focus)focusContent+='<div class="card"><p>No curated course for this skill yet. These links search for resources; they are not endorsements.</p><div class="actions">'+ext(yt,'Search YouTube')+ext('https://www.coursera.org/search?query='+encodeURIComponent(focus),'Browse course results')+'</div><p class="muted">Practice: '+E(practiceFor(focus))+'</p></div>';
 if(focus)focusContent+='<div class="actions"><button class="primary" data-mark-lesson>Finish lesson &amp; start practice</button></div>';
 return '<div class="grid">'+card('Learn the next skill','<p class="muted">Target role: '+E(r.title)+'</p><div class="actions">'+gaps.map(x=>'<button data-focus="'+E(x)+'" aria-pressed="'+(x===focus)+'">'+E(x)+'</button>').join('')+'</div>'+focusContent)+'<div class="deck">'+library+card('What comes next?','<p class="muted">Use the resource, try the practice task, then save a result you can show.</p><button data-tab="match">Back to skill plan</button>')+'</div></div>';
}
function renderPractice(){
 if(!role())return renderRole();
 const focus=currentGap(role());
 if(!focus)return renderLearning();
 const tag=role().id+'|'+normalize(focus);
 const checks=['My artifact demonstrates the chosen skill.','My notes explain how to reproduce it.','I documented a result and one limitation.'];
 const checked=state.reviews[tag]??[];
 const examples={'cloud fundamentals':'A short diagram naming compute, storage, and networking, plus who secures each layer.','identity and access management':'An access matrix with roles as rows, resources as columns, and only the permissions each role needs.','networking':'A diagram that traces a page load from DNS resolution to the HTTPS response.','sql':'A two-table query, its result, and a note explaining which records a join includes.'};
 const example=examples[normalize(focus)]||'A small working artifact, a short note explaining how to reproduce it, and one result or limitation.';
 return '<div class="wizard">'+card('Practice: '+E(focus),'<p>'+E(practiceFor(focus))+'</p><div class="card"><h3>What good looks like</h3><p>'+E(example)+'</p></div><h3 class="section">Self-check</h3><p class="muted">These are your checks, not an automatic grade.</p><p class="good" id="review-progress" aria-live="polite">'+checked.length+' of 3 checks marked</p><div class="chips">'+checks.map((c,i)=>'<label><input type="checkbox" data-review-check="'+E(tag)+'" value="'+i+'" '+(checked.includes(i)?'checked':'')+'> '+E(c)+'</label>').join('')+'</div><div class="actions"><button class="primary" data-mark-practice>Finish practice &amp; add proof</button><button data-tab="learning">Back to lesson</button></div>')+'</div>';
}
function renderProof(){
 const focus=proofSkill(role());if(!focus)return renderMatch();
 const back=needs(role()).includes(focus)?'<button type="button" data-tab="practice">Back to practice</button>':'<button type="button" data-tab="match">Back to skill plan</button>';
 return '<div class="wizard">'+card('Save your proof','<p class="muted">Describe what you made and optionally link to it. A lesson click alone doesn’t close a gap.</p>'+evidenceForm(focus)+back)+'</div>';
}
function renderRequirements(){
 const r=role();if(!r)return renderRole();
 return '<div class="wizard">'+card('Role requirements','<p class="muted">Review these suggested skills, or replace them with the skills from a real job description.</p><form id="requirements-form">'+area('requirements','Required skills',r.requirements||requirementsFor(r.title),true)+'<div class="actions"><button class="primary">Save requirements</button><button type="button" data-tab="match">Back</button></div></form>')+'</div>';
}
function renderBuilder(){
 return '<div class="grid">'+card('Add a role','<p class="muted">Enter a job description and list the required skills to use for transparent matching. '+(accountId()?'Listings are saved to your account.':'Listings stay in this browser.')+'</p><form id="role-form">'+input('title','Job title','',true)+input('company','Company','',true)+input('location','Location or work mode','',true)+area('description','Job description (optional)')+area('requirements','Required skills (one per line or comma separated)','',true)+area('eligibility','Eligibility notes (separate from skill coverage)')+input('url','Employer application URL (optional)','',false,'url')+'<button class="primary">Save role</button></form>')+card('Add a learning resource','<p class="muted">List a free or priced course. This preview doesn’t accept payments or publish to other users.</p><form id="course-form">'+input('title','Course title','',true)+input('teacher','Educator or publisher','',true)+input('skill','Skill taught','',true)+input('url','Course URL','',true,'url')+'<label>Price in ₹ (0 for free)<input name="price" type="number" min="0" max="100000" step="1" value="0" required></label>'+area('task','Practice task','',true)+'<button class="primary">Save resource</button></form>')+'</div>';
}

const emptyComparison=()=>({job:'',text:'',requirements:'',generated:'',suggestions:[],result:null,fileStatus:''});
let jobCompare=emptyComparison();
function suggestFromJob(){
 jobCompare.suggestions=suggestSkills(jobCompare.job);
 jobCompare.generated=jobCompare.suggestions.map(x=>x.skill).join('\n');
 return jobCompare.generated;
}
function readJobForm(){const f=$('#job-compare-form');if(!f)return;jobCompare.job=f.elements.job.value;jobCompare.text=f.elements.resumeText.value;jobCompare.requirements=f.elements.requirements.value}
function resetImported(){jobCompare.text='';jobCompare.result=null;jobCompare.fileStatus=''}
async function readForComparison(file){
 const form=$('#job-compare-form'), status=$('#resume-read-status');
 const controls=form.querySelectorAll('#compare-file,[data-read-resume],.primary');
 const disabled=Array.from(controls,el=>el.disabled);
 controls.forEach(el=>el.disabled=true);
 status.textContent='Reading the file in this browser…';
 const parsed=await readResume(file);
 // Clearing the form or leaving the screen cancels pending results.
 if(!form.isConnected)return;
 controls.forEach((el,i)=>el.disabled=disabled[i]);
 $('#compare-file').value='';
 const field=form.elements.resumeText;
 if(!parsed.text)jobCompare.fileStatus=parsed.reason||'No readable text found. Paste your résumé text instead.';
 else if(clean(field.value))jobCompare.fileStatus='Clear the résumé text first to replace it with this file.';
 else{
  field.value=parsed.text;
  field.dispatchEvent(new Event('input',{bubbles:true}));
  jobCompare.fileStatus=parsed.truncated?'Partial text loaded. Review it, then compare.':'Text loaded. Review it, then compare.';
 }
 status.textContent=jobCompare.fileStatus;
 readJobForm();
}
function renderJobCompare(){
 const d=jobCompare;const picked=d.result;
 const notes=d.suggestions.length?'<details id="suggestion-sources"><summary>See where the suggestions came from</summary><ul class="requirements">'+d.suggestions.map(x=>'<li><strong>'+E(x.skill)+'</strong><p class="muted">'+E(x.excerpt)+'</p></li>').join('')+'</ul></details>':'';
 const fileLabel=savedResume?'Read saved résumé: '+savedResume.name:'No saved résumé available';
 const snippets=picked?'<section class="panel" id="comparison-results" tabindex="-1" aria-live="polite"><h2>Comparison results</h2><p><strong>'+picked.matches.length+' of '+picked.total+'</strong> reviewed requirements were mentioned in the résumé text.</p><p class="muted">A mention is not independent verification. A missing mention is not proof that you lack the skill.</p><h3>Found in the résumé</h3>'+(picked.matches.length?'<ul class="requirements">'+picked.matches.map(x=>'<li><strong>'+E(x.skill)+'</strong><blockquote>'+E(x.excerpt)+'</blockquote></li>').join('')+'</ul>':'<p class="muted">No reviewed skills were found in the text you provided.</p>')+'<h3>Not found in the résumé</h3>'+(picked.gaps.length?'<ul class="requirements">'+picked.gaps.map(x=>{const a=resourceFor(x.skill);return '<li><strong>'+E(x.skill)+'</strong><p>'+E(practiceFor(x.skill))+'</p>'+(a?ext(a.url,'Open a learning resource'):'')+'</li>'}).join('')+'</ul>':'<p class="muted">All reviewed requirements had a résumé mention.</p>')+'</section>':'';
 return `<div class="compare-shell">
  <section class="panel"><h2>Compare a job</h2>
  <p class="muted">Find out which skills a job asks for and where they appear in your résumé.</p>
  <form id="job-compare-form">
   <div>
    <label>1. Job description<textarea name="job" required maxlength="24000" rows="6" placeholder="Paste the job description and requirements">${E(d.job)}</textarea></label>
    <button type="button" data-suggest-job>Suggest skills from the job</button>
    <label>2. Requirements to compare<small>Leave blank to detect skills from the job, or enter your own list.</small><textarea name="requirements" maxlength="3500" rows="3" placeholder="For example, Python, SQL, Git">${E(d.requirements)}</textarea></label>
    ${notes}
   </div>
   <div>
    <label>3. Read a résumé once<small>PDF, DOCX or TXT up to 10 MB. This file won’t be saved.</small>
     <input type="file" accept=".pdf,.docx,.txt" id="compare-file"></label>
    <label>Or paste résumé text<textarea name="resumeText" required maxlength="80000" rows="6" placeholder="Paste your résumé or review the text from your file">${E(d.text)}</textarea></label>
    <div class="actions">
     <button type="button" data-read-resume ${!savedResume?'disabled hidden':''}>${E(fileLabel)}</button>
     <button type="button" data-manage-from-job>Manage résumé</button>
    </div>
    <p id="resume-read-status" role="status" class="mini-note">${E(d.fileStatus)}</p>
    <p class="privacy">${icon('lock')} Comparison text stays in this browser and clears when you leave.</p>
   </div>
   <div class="actions"><button class="primary">Compare résumé ${icon('arrow')}</button>
   <button type="button" data-clear-job>Clear comparison</button></div>
  </form></section>${snippets}
  ${picked?`<section class="panel plan-from-job"><h3>Turn this comparison into a skill plan</h3>
   <p>Start with ${picked.total} skill${picked.total===1?'':'s'} from this list, gaps first. Only the skill names carry over. You choose which you know.</p>
   <button class="primary" data-plan-from-job>Build a plan from these skills ${icon('arrow')}</button></section>`:''}</div>`;
}
function renderExplore(){
 const groups=Object.entries(fields).map(([field,label])=>{
  const roles=rolePresets.filter(([title])=>fieldOf(title)===field);
  const choices=roles.map(([title,list])=>`<button data-wizard="${E(title)}">
    <span><strong>${E(title)}</strong><small>${E(skills(list).join(' · '))}</small></span>${icon('arrow')}</button>`).join('');
  return `<section class="field"><div>${printFor(roles[0][0])}<h3>${label}</h3></div><div>${choices}</div></section>`;
 });
 return `<section class="directory">
  <div class="row"><h2>Explore careers</h2><button data-wizard>Enter a different role ${icon('arrow')}</button></div>
  <p class="muted">Pick a role to review the skills and tailor your plan.</p>
  ${groups.join('')}</section>`;
}

const menu=$('#toggle');
function setMenu(open){
 menu.setAttribute('aria-expanded',String(open));
 $('#links').classList.toggle('open',open);
}
document.addEventListener('keydown',e=>{
 if(!$('dialog[open]')&&e.key==='Escape'&&$('.trail details[open]')){$('.trail details').open=false;$('.trail summary').focus()}
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus()}
});
function render(){
 rememberFlow();
 setMenu(false);
 const home=tab==='home';
 const setup=tab==='choose'||Boolean(draftRole);
 const member=Boolean(role())&&!setup;
 document.body.dataset.screen=tab;
 $('#intro').hidden=!home;
 $('#intro [data-wizard]').hidden=Boolean(role());
 $('#resume-plan').hidden=!role();
 $('#member-nav').hidden=!member;
 $('#public-nav').hidden=member||setup;
 $('#links').hidden=setup;
 menu.hidden=setup||member;
 $('.account-controls').hidden=setup;
 $('#exit').hidden=!setup;
 $('#journey').innerHTML=steps.some(([id])=>id===tab)?flowBox(tab):'';
 for(const button of document.querySelectorAll('[data-tab]'))button.setAttribute('aria-current',button.dataset.tab===tab?'page':'false');
 $('#view').innerHTML=({home:renderHome,choose:renderRole,onboard:renderWizardProfile,skills:renderSkills,resume:renderResume,match:renderMatch,profile:renderProfile,learning:renderLearning,practice:renderPractice,proof:renderProof,requirements:renderRequirements,builder:renderBuilder,jobCompare:renderJobCompare,explore:renderExplore})[tab]();
 const h=$('#view h2');if(h)h.tabIndex=-1;
 document.title=home?'SkillBridge · Career planner':(h?.textContent||'Career planner')+' · SkillBridge';
}
function uniqueId(){return globalThis.crypto?.randomUUID?.()??String(Date.now())+Math.random().toString(36).slice(2)}
document.addEventListener('click',async e=>{
 if(!e.target.closest('header'))setMenu(false);
 const expanded=$('.trail details[open]');
 if(expanded&&!expanded.contains(e.target))expanded.open=false;
 const b=e.target.closest('button');if(!b||fileBusy)return;const d=b.dataset;
 $('#toast').textContent='';
 if(b===menu){setMenu(menu.getAttribute('aria-expanded')!=='true');return}
 setMenu(false);
 if(d.modal){
  $('#modal-content').innerHTML=dialogs[d.modal];$('dialog').showModal();return;
 }
 if(b.closest('#modal-content'))$('dialog').close();
 if(d.skill){
  const field=$('[name=completed]'),list=skills(field.value);
  const filtered=list.filter(s=>normalize(s)!==normalize(d.skill));
  if(filtered.length===list.length)filtered.push(d.skill);
  field.value=filtered.join(', ');field.dispatchEvent(new Event('input',{bubbles:true}));return;
 }
 if(d.planFromJob!==undefined&&jobCompare.result){
  const requirements=[...jobCompare.result.gaps,...jobCompare.result.matches].map(x=>x.skill);
  launchWizard('',requirements.join(', '));return;
 }
 if(d.suggestJob!==undefined){
  readJobForm();
  if(!clean(jobCompare.job)){$('#toast').textContent='Paste a job description first.';return}
  const keep=clean(jobCompare.requirements)&&jobCompare.requirements!==jobCompare.generated;
  suggestFromJob();
  if(!keep)jobCompare.requirements=jobCompare.generated;
  jobCompare.result=null;render();
  $('#toast').textContent=!jobCompare.generated?'No supported suggestions found. Enter the requirements you want to compare.':
   keep?'Your edited requirements were kept. Open the suggestions below to review them.':'Review the suggested requirements before comparing.';
  if(keep&&jobCompare.generated)$('#suggestion-sources').open=true;
  $('#job-compare-form [name=requirements]').focus();return;
 }
 if(d.manageFromJob!==undefined){readJobForm();resumeReturn={job:jobCompare.job,requirements:jobCompare.requirements,generated:jobCompare.generated};navigate('resume');return}
 if(d.leaveResume!==undefined){leaveResume();return}
 if(d.clearJob!==undefined){jobCompare=emptyComparison();render();return}
 if(d.readResume!==undefined&&savedResume){await readForComparison(savedResume);return}
 if(d.findSkills!==undefined&&savedResume){await findResumeSkills(b);return}
 if(d.markLesson!==undefined){if(markMilestone('learning'))navigate('practice');return}
 if(d.markPractice!==undefined){if(markMilestone('practice'))navigate('proof');return}
 
 if(d.tab){if(d.tab===tab)return;if(d.tab==='home'){draftRole=null;wizardData=null;resumeReturn=null}navigate(d.tab)}
 if(d.wizard!==undefined||d.newTarget!==undefined)launchWizard(d.wizard);
 if(d.backTarget!==undefined){readStep('#short-profile-form');roleDraft=draftRole.title;wizardData.profileDone=false;wizardData.skillsDone=false;navigate('choose')}
 if(d.backProfile!==undefined){readStep('#short-skills-form');wizardData.skillsDone=false;navigate('onboard')}
 if(d.backSkills!==undefined){if(wizardData)wizardData.skillsDone=false;navigate('skills')}
 if(d.editRequirements!==undefined)navigate('requirements');
 if(d.skipResume!==undefined&&!fileLoading){state.resumeSkipped=!savedResume;finishSetup()}
 if(d.getResume!==undefined&&savedResume)downloadStored(savedResume);
 if(d.deleteResume!==undefined&&!fileLoading){fileBusy=true;b.disabled=true;try{await removeResume(accountId());savedResume=null;state.resumeSkipped=false;resetImported();persist('Résumé removed from this browser.');render()}catch{$('#toast').textContent='Could not remove the file. Try again.'}finally{fileBusy=false;b.disabled=false}}
 if(d.role){state.role=d.role;chosenSkill='';apply=false;persist('Role selected.');render()}
 if(d.proof){chosenSkill=d.proof;navigate('proof');return}
 if(d.resumeSkill){chosenSkill=d.resumeSkill;navigate(nextStage(role(),chosenSkill));return}
 if(d.learn){chosenSkill=d.learn;navigate('learning')}
 if(d.focus){chosenSkill=d.focus;render()}
 if(d.practice){state.practice=[...new Set([...state.practice,d.practice])];persist('Practice recorded. Add proof when you’re ready.');render()}
 if(d.review!==undefined){apply=!apply;render();if(apply)$('#application-preview')?.scrollIntoView({block:'nearest'})}
 if(d.remove!==undefined){state.evidence.splice(Number(d.remove),1);persist('Evidence removed.');render()}
});
document.addEventListener('input',e=>{const f=e.target.closest('form');if(!f)return;
 if(tab==='proof'&&f.id==='evidence-form')saveDraft(f);
 if(f.id==='target-form'){
  const field=f.elements.requirements;
  if(e.target.name==='title'){
   if(!clean(field.value)||field.value===requirementsFor(roleDraft))field.value=requirementsFor(e.target.value);
   roleDraft=e.target.value;
  }
  requirementsDraft=field.value;rememberFlow();
 }
 if(f.id==='short-skills-form'){
  const values=skills(e.target.value).map(normalize);
  for(const choice of f.querySelectorAll('[data-skill]'))choice.setAttribute('aria-pressed',String(values.includes(normalize(choice.dataset.skill))));
 }
 if(f.id==='short-profile-form'||f.id==='short-skills-form'){readStep('#'+f.id);if(f.id==='short-profile-form')wizardData.profileDone=false;else wizardData.skillsDone=false;rememberFlow()}if(f.id==='job-compare-form'){
  if(e.target.id==='compare-file')return;
  $('#toast').textContent='';
  jobCompare.result=null;$('#comparison-results')?.remove();$('.plan-from-job')?.remove();
  if(e.target.name==='job'){
   jobCompare.suggestions=[];$('#suggestion-sources')?.remove();
   if(f.elements.requirements.value===jobCompare.generated)f.elements.requirements.value='';
  }
  if(e.target.name==='resumeText'){jobCompare.fileStatus='';$('#resume-read-status').textContent=''}
 }
});
document.addEventListener('change',e=>{
 if(e.target.id==='compare-file'&&e.target.files.length)readForComparison(e.target.files[0]);
 if(e.target.matches('select[name=degree]')){
  const custom=e.target.value==='Other';
  $('[data-custom-degree]').hidden=!custom;
  e.target.form.elements.otherDegree.required=custom;
 }
 if(e.target.matches('[data-review-check]')){
  const tag=e.target.dataset.reviewCheck;
  const values=[...document.querySelectorAll('[data-review-check]:checked')].map(x=>Number(x.value));
  state.reviews[tag]=values;persist('Practice self-check saved.');
  $('#review-progress').textContent=values.length+' of 3 checks marked';
 }
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['review-skills-form','profile-form','evidence-form','role-form','course-form','target-form','short-profile-form','short-skills-form','resume-form','requirements-form','job-compare-form'].includes(f.id))return;e.preventDefault();
 if(fileBusy)return;
 const data=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==='string'?clean(v):v]));
 for(const el of f.querySelectorAll('[required]'))if(!data[el.name]){el.focus();$('#toast').textContent='Fill in '+el.labels[0].textContent.trim()+'.';return}
 for(const k of ['url','github'])if(data[k]&&!safeUrl(data[k])){$('#toast').textContent='Use a valid HTTPS link.';return}
 if(f.id==='review-skills-form'){
  const selected=new FormData(f).getAll('confirmed');
  if(!selected.length){$('#toast').textContent='Choose at least one skill to add.';f.querySelector('input').focus();return}
  const completed=skills([state.profile.completedSkills,...selected].join(', ')).join(', ');
  if(completed.length>1500){$('#toast').textContent='Edit your profile to shorten the skills list first.';return}
  state.profile.completedSkills=completed;
  persist('Selected skills added to your profile.');navigate('match');return;
 }
 if(f.id==='job-compare-form'){
  readJobForm();
  if(!clean(jobCompare.requirements))jobCompare.requirements=suggestFromJob();
  const r=compareResume(jobCompare.text,jobCompare.requirements);
  if(!r.total){
   const field=f.elements.requirements;
   $('#toast').textContent='No skills detected. Add at least one skill to compare.';
   field.setCustomValidity($('#toast').textContent);
   field.reportValidity();field.setCustomValidity('');return;
  }
  jobCompare.result=r;render();$('#toast').textContent='Comparison ready.';$('#comparison-results').focus();return;
 }
 if(f.id==='target-form'){
  if(!skills(data.requirements).length){f.elements.requirements.focus();$('#toast').textContent='Enter at least one required skill.';return}
  requirementsDraft=data.requirements;
  draftRole={title:data.title,requirements:requirementsDraft};
  roleDraft=data.title;wizardData??=initialWizard();navigate('onboard');return;
 }
 if(f.id==='short-profile-form'){
  readStep('#short-profile-form');
  if(!wizardData.degree||(wizardData.degree==='Other'&&!wizardData.otherDegree)){f.elements[wizardData.degree?'otherDegree':'degree'].focus();$('#toast').textContent='Choose or enter your education.';return}
  wizardData.profileDone=true;navigate('skills');return;
 }
 if(f.id==='short-skills-form'){readStep('#short-skills-form');wizardData.skillsDone=true;navigate('resume');return}
 if(f.id==='resume-form'){
  if(fileLoading)return;
  const file=f.elements.resume.files[0];const button=f.querySelector('.primary');
  if(!file&&savedResume){finishSetup();return}
  try{
   button.disabled=true;fileBusy=true;
   const problem=await checkResume(file);
   if(problem){$('#toast').textContent=problem;return}
   await storeResume(file,accountId());savedResume=file;resetImported();state.resumeSkipped=false;finishSetup();
  }catch{$('#toast').textContent='Could not save the file in this browser. Try a different file or continue without it.'}
  finally{fileBusy=false;button.disabled=false}
  return;
 }
 if(f.id==='requirements-form'){
  if(!skills(data.requirements).length){$('#toast').textContent='Enter at least one required skill.';return}
  const r=role();if(!r)return;r.requirements=skills(data.requirements).join(', ');persist('Role requirements updated.');navigate('match');return}

 if(f.id==='profile-form'){if(data.degree==='Other'&&!data.otherDegree){$('#toast').textContent='Enter your qualification or choose a listed option.';return}state.profile={...state.profile,...data,education:data.degree||state.profile.education};persist(accountId()?'Profile updated.':'Profile saved on this browser.')}
 if(f.id==='evidence-form'){if(/^(?:no|not|none|n\/a)\b/i.test(data.artifact)){$('#toast').textContent='Describe positive evidence, not a missing skill.';return}if(tab==='proof'){try{sessionStorage.removeItem(proofKey())}catch{}}
 state.evidence=state.evidence.filter(p=>normalize(p.skill)!==normalize(data.skill));state.evidence.push(data);chosenSkill='';persist('Evidence saved. Role coverage recalculated.');navigate('match');return}
 if(f.id==='role-form'){if(!skills(data.requirements).length){$('#toast').textContent='Add at least one required skill.';return}const id=uniqueId();state.roles.push({...data,id});state.role=id;draftRole=null;chosenSkill='';persist(accountId()?'Role added.':'Role saved in this browser.');navigate('match');return}
 if(f.id==='course-form'){state.courses.push({...data,id:uniqueId(),price:Number(data.price)});chosenSkill=needs(role()).find(s=>normalize(s)===normalize(data.skill))||chosenSkill;persist(accountId()?'Learning resource added.':'Learning resource saved in this browser.');navigate('learning');return}
 render();
});
async function start(){
 const result=await startAccount(
  ()=>state.roles.length||state.evidence.length||state.courses.length||state.profile.name?state:null,
  ()=>{
   try{
    localStorage.removeItem(guestFlow);
    localStorage.setItem(key,JSON.stringify(starter));
   }catch{}
  }
 );
 if(result===false)return;
 if(result){
  state={...starter,...result.plan,profile:{...starter.profile,...result.plan?.profile}};
  if(role())tab='match';
 }
 restoreFlow();
 render();
 loadResume(accountId()).then(file=>{savedResume=file??null}).catch(()=>{}).finally(()=>{fileLoading=false;if(tab==='resume')render();
 else if(tab==='profile'||tab==='jobCompare'){
  const button=$('[data-read-resume]');
  if(button&&savedResume){button.disabled=false;button.hidden=false;button.textContent='Read saved résumé: '+savedResume.name}
  const summary=$('#saved-file');
  if(summary)summary.textContent=savedResume?'Saved on this browser: '+savedResume.name:'No file saved yet.';
 }else if(steps.some(([id])=>id===tab)){
  $('#journey').innerHTML=flowBox(tab);
  if(savedResume&&$('#resume-skills')&&currentGap(role()))$('#resume-skills').hidden=false;
 }
});
}
start();
