import {clean,normalize,skills,match,safeUrl} from './model.mjs';
import {rolePresets,degreeOptions,resourceFor} from './resources.mjs';
import {steps,roadmap,checkResume,loadResume,storeResume,removeResume} from './journey.mjs';
const starter={profile:{name:'',education:'',degree:'',otherDegree:'',specialization:'',github:'',projects:'',certifications:'',completedSkills:''},evidence:[],roles:[],courses:[],role:'',practice:[],reviews:{}};
const key='skillbridge-v2';let state=structuredClone(starter);
try{
 const saved=JSON.parse(localStorage.getItem(key));
 if(saved)state={...state,...saved,profile:{...state.profile,...saved.profile}};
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
let tab='home';let chosenSkill='';let apply=false;let draftRole=null;let savedResume=null;let roleDraft='';let wizardData=null;
const $=s=>document.querySelector(s);
const flowKey='skillbridge-active-journey';
try{const v=JSON.parse(localStorage.getItem(flowKey));if(v&&steps.some(([t])=>t===v.tab)&&(v.draftRole||state.roles.length)){tab=v.tab;draftRole=v.draftRole;roleDraft=v.roleDraft||'';wizardData=v.wizardData;chosenSkill=v.chosenSkill||''}}catch{}
function rememberFlow(){try{localStorage.setItem(flowKey,JSON.stringify({tab,draftRole,roleDraft,wizardData,chosenSkill}))}catch{}}

const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const role=()=>state.roles.find(r=>r.id===state.role)??state.roles[0];
function persist(message){try{localStorage.setItem(key,JSON.stringify(state));$('#toast').textContent=message}catch{$('#toast').textContent=message+' Browser storage is unavailable; changes last only until reload.'}}
function navigate(t){tab=t;apply=false;render();if(t!=='home')$('#view h2')?.focus()}
function launchWizard(){draftRole=null;roleDraft='';wizardData=null;navigate('choose')}
const ext=(url,label)=>safeUrl(url)?'<a href="'+E(safeUrl(url))+'" target="_blank" rel="noopener noreferrer">'+E(label)+'</a>':'';
const input=(name,label,value='',required=false,type='text')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+E(value)+'" '+(required?'required ':'')+'maxlength="300"></label>';
const area=(name,label,v='',required=false)=>'<label>'+label+'<textarea name="'+name+'" '+(required?'required ':'')+'maxlength="1500">'+E(v)+'</textarea></label>';
const card=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
const getPreset=title=>{
 const key=normalize(title);
 const exact=rolePresets.find(([name])=>normalize(name)===key);
 if(exact)return exact[1];
 if(/^(?:cloud computing|cloud engineering|cloud engineer)(?: intern)?$/.test(key))return rolePresets[0][1];
 if(/^(?:cybersecurity|cyber security|cyber security analyst)(?: intern)?$/.test(key))return rolePresets[2][1];
 return '';
};
const select=(name,label,values,current,placeholder)=>'<label>'+label+'<select name="'+name+'"><option value="">'+E(placeholder)+'</option>'+values.map(v=>'<option '+(current===v?'selected ':'')+'value="'+E(v)+'">'+E(v)+'</option>').join('')+'</select></label>';
const compare=r=>{
 const stated=new Set(skills(state.profile.completedSkills).map(normalize));
 const m=match(r,state.evidence);
 const rows=m.rows.map(x=>({...x,stated:stated.has(normalize(x.skill))}));
 const have=rows.filter(x=>x.proof||x.stated).length;
 return {...m,rows,have,score:m.total?Math.round(have*100/m.total):0};
};


const nextText={choose:'Enter the role you’re aiming for.',onboard:'Add your name, education, and field of study.',skills:'Add the skills you can already use.',resume:'Choose a résumé file or continue without one.',match:'Open the first skill you want to improve.',learning:'Use a resource and start the practice task.',practice:'Compare your work with the example and add proof.',proof:'Save an artifact, then return to your plan.'};
function flowBox(current){
 const r=role();const start=Boolean(r)&&!draftRole;
 const done=[...(start?['choose','onboard','skills']:['choose','onboard','skills'].slice(0,Math.max(0,steps.findIndex(([t])=>t===current))))];
 if(savedResume)done.push('resume');
 if(r&&['learning','practice','proof'].includes(current))done.push('match');
 if(['practice','proof'].includes(current))done.push('learning');
 if(current==='proof')done.push('practice');
 if(start&&current==='match'&&compare(r).covered>0)done.push('proof');
 const next=current==='match'&&r?(!compare(r).total?'Add requirements for this role.':!compare(r).rows.some(x=>!x.proof&&!x.stated)?'Add proof to the skills you already know, or choose another role.':nextText[current]):nextText[current];
 const complete=steps.filter(([key])=>done.includes(key)).map(([,label])=>label);
 return '<section class="flowbox" aria-label="Your journey"><div class="eyebrow">Your journey</div><ol>'+roadmap(current,done,state.resumeSkipped&&!savedResume?['resume']:[]).map(x=>'<li data-state="'+x.status+'" '+(x.status==='current'?'aria-current="step"':'')+'><strong>'+x.label+'</strong><span>'+({current:'You are here',complete:'Complete',skipped:'Skipped',upcoming:'Upcoming'})[x.status]+'</span></li>').join('')+'</ol><p><strong>Completed:</strong> '+(complete.length?complete.join(' · '):'No stages yet')+'</p><p><strong>Next action:</strong> '+next+'</p></section>';
}
function renderHome(){
 return '<div class="landing-points"><section class="panel"><div class="eyebrow">Discover</div><h2>Set your target</h2><p class="muted">Enter your role, then add your profile and skills.</p></section><section class="panel"><div class="eyebrow">Learn</div><h2>Know what to do next</h2><p class="muted">Follow a skill path with learning resources and a practical task.</p></section><section class="panel"><div class="eyebrow">Prove</div><h2>Show your work</h2><p class="muted">Save a résumé on this device and record proof from your work.</p></section></div>';
}
function renderRole(){
 return '<div class="wizard">'+card('What role are you aiming for?','<form id="target-form"><label>Target role<input name="title" value="'+E(roleDraft)+'" placeholder="e.g. Cloud Computing Engineer" required maxlength="140"></label><div class="actions"><button class="primary">Next</button><button type="button" data-tab="home">Back</button></div></form>')+'</div>';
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
 return '<div class="wizard">'+card('Build your profile','<p class="muted">Target role: '+E(draftRole.title)+'</p><form id="short-profile-form">'+field('name','Full name','e.g. Alex Patel')+select('degree','Education',degreeOptions,p.degree,'Select your qualification')+'<div data-custom-degree '+(p.degree==='Other'?'':'hidden')+'><label>Other qualification<input name="otherDegree" value="'+E(p.otherDegree)+'" placeholder="Enter the full qualification name" maxlength="140"></label></div>'+field('specialization','Field of study','e.g. Computer Science and Engineering')+'<div class="actions"><button class="primary">Next</button><button type="button" data-back-target>Back</button></div></form>')+'</div>';
}
function renderSkills(){
 if(!draftRole)return renderRole();
 const p=wizardData??initialWizard();
 return '<div class="wizard">'+card('Which skills can you already use?','<p class="muted">Use commas or put one skill on each line. You can add more later.</p><form id="short-skills-form"><label>My skills<textarea name="completed" placeholder="e.g. Linux, Networking, Git" maxlength="1500">'+E(p.completed)+'</textarea></label><div class="actions"><button class="primary">Next</button><button type="button" data-back-profile>Back</button></div></form>')+'</div>';
}
function renderResume(){
 return '<div class="wizard">'+card('Upload your résumé','<p class="muted">Choose a PDF, DOCX, or TXT file up to 10 MB. The file stays on this browser. SkillBridge does not extract skills from it or submit it to employers.</p>'+(savedResume?'<div class="card"><strong>Saved on this device</strong><p>'+E(savedResume.name)+' · '+Math.max(1,Math.ceil(savedResume.size/1024))+' KB</p><div class="actions"><button data-get-resume>Download saved file</button><button data-delete-resume>Remove file</button></div></div>':'')+'<form id="resume-form"><label>Résumé file<input name="resume" type="file" accept=".pdf,.docx,.txt"></label><div class="actions"><button class="primary">'+(savedResume?'Save and continue':'Upload and continue')+'</button><button type="button" data-skip-resume>'+(savedResume?'Continue with saved résumé':'Continue without résumé')+'</button><button type="button" '+(draftRole?'data-back-skills':'data-tab="match"')+'>Back</button></div></form>')+'</div>';
}
function finishSetup(){
 if(draftRole){
  const p=wizardData??initialWizard();const id=draftRole.id||uniqueId();
  const next={...draftRole,id,requirements:skills(draftRole.requirements).join(', ')};
  state.roles=state.roles.some(r=>r.id===id)?state.roles.map(r=>r.id===id?next:r):[...state.roles,next];
  state.profile={...state.profile,name:p.name,degree:p.degree,otherDegree:p.otherDegree,specialization:p.specialization,education:p.degree,completedSkills:skills(p.completed).join(', ')};
  state.role=id;draftRole=null;wizardData=null;
 }
 persist(savedResume?'Résumé saved in this browser.':'Your skill plan is ready.');
 navigate('match');
}
function downloadStored(file){
 const u=URL.createObjectURL(file);const a=document.createElement('a');a.href=u;a.download=file.name||'resume';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}

function renderMatch(){
 const r=role();if(!r)return renderRole();
 const m=compare(r);const first=m.rows.find(x=>!x.proof&&!x.stated);
 const rows=m.rows.map(x=>'<li><div class="row"><strong>'+E(x.skill)+'</strong><span class="'+(x.proof||x.stated?'good':'gap')+'">'+(x.proof?'Evidence added':x.stated?'Self-reported':'To improve')+'</span></div>'+(x.proof?'<div class="muted">'+E(x.proof.artifact)+' '+ext(x.proof.url,'View artifact')+'</div>':x.stated?'':'<button data-learn="'+E(x.skill)+'">See resources</button>')+'</li>').join('');
 const roleDeck=state.roles.slice().sort((a,b)=>compare(b).score-compare(a).score).map(j=>'<button class="card '+(j.id===r.id?'selected':'')+'" data-role="'+E(j.id)+'" aria-pressed="'+(j.id===r.id)+'"><span class="row"><span>'+E(j.title)+'</span><span class="good">'+(compare(j).total?compare(j).score+'%':'Not scored')+'</span></span><small class="muted">'+E([j.company,j.location].filter(Boolean).join(' · ')||'Personal target')+'</small></button>').join('');
 const href=safeUrl(r.url);
 return '<div class="grid">'+card(E(r.title),'<p class="muted">'+E([r.company,r.location].filter(Boolean).join(' · ')||'Personal career target')+'</p>'+(m.total?'<div class="row"><div><div class="eyebrow">Skills you can use</div><div class="score">'+m.have+' / '+m.total+'</div></div><strong>'+(m.total-m.have)+' to work on</strong></div><progress aria-label="Role skill coverage" max="'+m.total+'" value="'+m.have+'"></progress><p class="muted">'+m.covered+' with evidence. Coverage is based on your checklist, not hiring odds.</p>'+(first?'<div class="card"><div class="eyebrow">Start here</div><h3>'+E(first.skill)+'</h3><button class="primary" data-learn="'+E(first.skill)+'">Start learning</button></div>':'')+'<ul class="requirements">'+rows+'</ul>':'<p class="notice">No suggested requirements for this title yet. Add the skills from a job description to build your plan.</p>')+'<div class="actions"><button data-tab="profile">Edit skills</button><button data-edit-requirements="'+E(r.id)+'">Edit requirements</button></div>'+(href?'<p class="notice"><strong>Eligibility not verified.</strong> '+E(r.eligibility||'Check eligibility on the employer page.')+'</p><div class="actions"><button class="primary" data-review>Review application</button></div>':'')+(apply&&href?'<div class="card"><h3>Application preview</h3><p>'+E(state.profile.name||'Your profile')+' · '+E(r.title)+'</p><p class="muted">Nothing has been sent.</p>'+ext(href,'Confirm and open the application page')+'</div>':''))+card('Your target roles','<p class="muted">Switch between roles or add a new one.</p><div class="deck">'+roleDeck+'</div><div class="actions"><button data-new-target>Add a target role</button><button data-tab="resume">Manage résumé</button><button data-tab="builder">Add a real job listing</button></div>')+'</div>';
}
function renderProfile(){
 const p=state.profile;
 const field=(n,label,place,type='text')=>'<label>'+label+'<input name="'+n+'" type="'+type+'" value="'+E(p[n])+'" placeholder="'+E(place)+'" maxlength="300"></label>';
 const evidence=state.evidence.map((x,i)=>'<div class="card"><div class="row"><strong>'+E(x.skill)+'</strong><button type="button" data-remove="'+i+'" aria-label="Remove '+E(x.skill)+' evidence">Remove</button></div><p>'+E(x.artifact)+'</p>'+ext(x.url,'View artifact')+'</div>').join('');
 return '<div class="grid">'+card('Your profile','<p class="muted">Examples are placeholders, not saved answers. Your edits stay on this browser.</p><form id="profile-form">'+field('name','Full name','e.g. Alex Patel')+select('degree','Education',degreeOptions,p.degree,'Select a qualification')+'<div data-custom-degree '+(p.degree==='Other'?'':'hidden')+'>'+field('otherDegree','Other qualification','Enter the full qualification name')+'</div>'+field('specialization','Field of study','e.g. Computer Science and Engineering')+field('github','GitHub or portfolio URL','e.g. https://github.com/your-name','url')+area('completedSkills','Completed skills',p.completedSkills)+area('projects','Projects',p.projects)+area('certifications','Certifications',p.certifications)+'<button class="primary">Save profile</button></form>')+'<div class="deck">'+card('Your résumé','<p class="muted">'+(savedResume?'Saved on this browser: '+E(savedResume.name):'No file saved yet.')+'</p><button data-tab="resume">Manage résumé</button>')+card('Skill evidence','<p class="muted">Add a project, notebook or other artifact to support your skills.</p><div class="deck">'+evidence+'</div>'+evidenceForm(''))+'</div></div>';
}
function evidenceForm(prefill){return '<form id="evidence-form" class="section"><h3>Add proof of a skill</h3>'+input('skill','Skill',prefill,true)+area('artifact','What did you build or demonstrate?', '',true)+input('url','Artifact link (optional)', '',false,'url')+'<button class="primary">Save evidence</button></form>'}
function renderLearning(){
 const r=role();
 if(!r)return card('Your learning plan','<p class="muted">Add a target role and some skills to see what to work on.</p><button class="primary" data-wizard>Set your target role</button>');
 const gaps=compare(r).rows.filter(x=>!x.proof&&!x.stated).map(x=>x.skill);
 const focus=gaps.includes(chosenSkill)?chosenSkill:(gaps[0]||'');
 const resource=resourceFor(focus);
 const custom=state.courses.filter(c=>normalize(c.skill)===normalize(focus));
 const yt=focus?'https://www.youtube.com/results?search_query='+encodeURIComponent(focus+' beginner tutorial'):'';
 let focusContent=focus?'<h3>'+E(focus)+'</h3>':(compare(r).total?'<p class="good">No remaining gaps against your current list.</p>':'<p class="notice">Add role requirements on the Match tab to build your plan.</p>');
 if(resource)focusContent+='<div class="card"><p class="eyebrow">Curated starting point</p><h3>'+E(resource.title)+'</h3><p>'+E(resource.task)+'</p><div class="actions">'+ext(resource.url,'Open learning website')+ext(resource.video,resource.videoLabel)+'</div></div>';
 else if(focus)focusContent+='<div class="card"><p>No curated course for this skill yet. These links search for resources; they are not endorsements.</p><div class="actions">'+ext(yt,'Search YouTube')+ext('https://www.coursera.org/search?query='+encodeURIComponent(focus),'Browse course results')+'</div><p class="muted">Practice: create a small project using this skill and document how you verified the result.</p></div>';
 if(focus)focusContent+='<div class="actions"><button class="primary" data-tab="practice">Start practice</button></div>';
 return '<div class="grid">'+card('Learn the next skill','<p class="muted">Target role: '+E(r.title)+'</p><div class="actions">'+gaps.map(x=>'<button data-focus="'+E(x)+'" aria-pressed="'+(x===focus)+'">'+E(x)+'</button>').join('')+'</div>'+focusContent)+card('What comes next?','<p class="muted">Use the resource, try the practice task, then save a result you can show.</p><button data-tab="match">Back to skill plan</button>')+'</div>';
}
function renderPractice(){
 if(!role())return renderRole();
 const focus=chosenSkill||compare(role()).rows.find(x=>!x.proof&&!x.stated)?.skill||'';
 if(!focus)return renderLearning();
 const resource=resourceFor(focus);
 const tag=role().id+'|'+normalize(focus);
 const checks=['My artifact demonstrates the chosen skill.','My notes explain how to reproduce it.','I documented a result and one limitation.'];
 const checked=state.reviews[tag]??[];
 const examples={'cloud fundamentals':'A short diagram naming compute, storage, and networking, plus who secures each layer.','identity and access management':'An access matrix with roles as rows, resources as columns, and only the permissions each role needs.','networking':'A diagram that traces a page load from DNS resolution to the HTTPS response.','sql':'A two-table query, its result, and a note explaining which records a join includes.'};
 const example=examples[normalize(focus)]||'A small working artifact, a short note explaining how to reproduce it, and one result or limitation.';
 return '<div class="wizard">'+card('Practice: '+E(focus),'<p>'+E(resource?.task||'Create a small project using this skill and document the result.')+'</p><div class="card"><h3>What good looks like</h3><p>'+E(example)+'</p></div><h3 class="section">Self-check</h3><p class="muted">These are your checks, not an automatic grade.</p><p class="good" id="review-progress" aria-live="polite">'+checked.length+' of 3 checks marked</p><div class="chips">'+checks.map((c,i)=>'<label><input type="checkbox" data-review-check="'+E(tag)+'" value="'+i+'" '+(checked.includes(i)?'checked':'')+'> '+E(c)+'</label>').join('')+'</div><div class="actions"><button class="primary" data-tab="proof">Add proof</button><button data-tab="learning">Back to lesson</button></div>')+'</div>';
}
function renderProof(){
 const focus=chosenSkill||(role()?compare(role()).rows.find(x=>!x.proof&&!x.stated)?.skill:'')||'';
 return '<div class="wizard">'+card('Save your proof','<p class="muted">Describe what you made and optionally link to it. A lesson click alone doesn’t close a gap.</p>'+evidenceForm(focus)+'<button type="button" data-tab="practice">Back to practice</button>')+'</div>';
}
function renderRequirements(){
 const r=role();if(!r)return renderRole();
 return '<div class="wizard">'+card('Role requirements','<p class="muted">Review these suggested skills, or replace them with the skills from a real job description.</p><form id="requirements-form">'+area('requirements','Required skills',r.requirements)+'<div class="actions"><button class="primary">Save requirements</button><button type="button" data-tab="match">Back</button></div></form>')+'</div>';
}
function renderBuilder(){
 return '<div class="grid">'+card('Add a role','<p class="muted">Enter a job description and list the required skills to use for transparent matching. Listings stay in this browser.</p><form id="role-form">'+input('title','Job title','',true)+input('company','Company','',true)+input('location','Location or work mode','',true)+area('description','Job description (optional)')+area('requirements','Required skills (one per line or comma separated)','',true)+area('eligibility','Eligibility notes (separate from skill coverage)')+input('url','Employer application URL (optional)','',false,'url')+'<button class="primary">Save role</button></form>')+card('Add a learning resource','<p class="muted">List a free or priced course. This preview doesn’t accept payments or publish to other users.</p><form id="course-form">'+input('title','Course title','',true)+input('teacher','Educator or publisher','',true)+input('skill','Skill taught','',true)+input('url','Course URL','',true,'url')+'<label>Price in ₹ (0 for free)<input name="price" type="number" min="0" max="100000" step="1" value="0" required></label>'+area('task','Practice task','',true)+'<button class="primary">Save resource</button></form>')+'</div>';
}
function render(){
 rememberFlow();
 const intro=$('#intro');intro.hidden=tab!=='home';
 $('#workspace-heading').hidden=tab==='home';
 $('#resume-plan').hidden=!role();
 $('#member-nav').hidden=!role()||Boolean(draftRole);
 $('#journey').innerHTML=steps.some(([id])=>id===tab)?flowBox(tab):'';
 for(const button of document.querySelectorAll('[data-tab]'))button.setAttribute('aria-current',button.dataset.tab===tab?'page':'false');
 $('#view').innerHTML=({home:renderHome,choose:renderRole,onboard:renderWizardProfile,skills:renderSkills,resume:renderResume,match:renderMatch,profile:renderProfile,learning:renderLearning,practice:renderPractice,proof:renderProof,requirements:renderRequirements,builder:renderBuilder})[tab]();
 const h=$('#view h2');if(h)h.tabIndex=-1;
}
function uniqueId(){return globalThis.crypto?.randomUUID?.()??String(Date.now())+Math.random().toString(36).slice(2)}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){if(d.tab==='home'){draftRole=null;wizardData=null}navigate(d.tab)}
 if(d.wizard!==undefined||d.newTarget!==undefined)launchWizard();
 if(d.backTarget!==undefined){readStep('#short-profile-form');roleDraft=draftRole.title;navigate('choose')}
 if(d.backProfile!==undefined){readStep('#short-skills-form');navigate('onboard')}
 if(d.backSkills!==undefined)navigate('skills');
 if(d.editRequirements!==undefined)navigate('requirements');
 if(d.skipResume!==undefined){state.resumeSkipped=!savedResume;finishSetup()}
 if(d.getResume!==undefined&&savedResume)downloadStored(savedResume);
 if(d.deleteResume!==undefined){try{await removeResume();savedResume=null;state.resumeSkipped=false;persist('Résumé removed from this browser.');render()}catch{$('#toast').textContent='Could not remove the file. Try again.'}}
 if(d.role){state.role=d.role;chosenSkill='';apply=false;persist('Role selected.');render()}
 if(d.learn){chosenSkill=d.learn;navigate('learning')}
 if(d.focus){chosenSkill=d.focus;render()}
 if(d.practice){state.practice=[...new Set([...state.practice,d.practice])];persist('Practice recorded. Add proof when you’re ready.');render()}
 if(d.review!==undefined){apply=!apply;render();if(apply)$('#view .notice').nextElementSibling?.nextElementSibling?.scrollIntoView({block:'nearest'})}
 if(d.remove!==undefined){state.evidence.splice(Number(d.remove),1);persist('Evidence removed.');render()}
});
document.addEventListener('change',e=>{
 if(e.target.matches('select[name=degree]'))$('[data-custom-degree]').hidden=e.target.value!=='Other';
 if(e.target.matches('[data-review-check]')){
  const tag=e.target.dataset.reviewCheck;
  const values=[...document.querySelectorAll('[data-review-check]:checked')].map(x=>Number(x.value));
  state.reviews[tag]=values;persist('Practice self-check saved.');
  $('#review-progress').textContent=values.length+' of 3 checks marked';
 }
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['profile-form','evidence-form','role-form','course-form','target-form','short-profile-form','short-skills-form','resume-form','requirements-form'].includes(f.id))return;e.preventDefault();
 const data=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==='string'?clean(v):v]));
 for(const el of f.querySelectorAll('[required]'))if(!data[el.name]){el.focus();$('#toast').textContent='Fill in '+el.labels[0].textContent.trim()+'.';return}
 for(const k of ['url','github'])if(data[k]&&!safeUrl(data[k])){$('#toast').textContent='Use a valid HTTPS link.';return}
 if(f.id==='target-form'){
  if(normalize(draftRole?.title)!==normalize(data.title))draftRole={title:data.title,requirements:getPreset(data.title)};
  roleDraft=data.title;wizardData??=initialWizard();navigate('onboard');return;
 }
 if(f.id==='short-profile-form'){
  readStep('#short-profile-form');
  if(!wizardData.degree||(wizardData.degree==='Other'&&!wizardData.otherDegree)){$('#toast').textContent='Choose or enter your education.';return}
  navigate('skills');return;
 }
 if(f.id==='short-skills-form'){readStep('#short-skills-form');navigate('resume');return}
 if(f.id==='resume-form'){
  const file=f.elements.resume.files[0];const button=f.querySelector('.primary');
  if(!file&&savedResume){finishSetup();return}
  try{
   button.disabled=true;
   const problem=await checkResume(file);
   if(problem){$('#toast').textContent=problem;return}
   await storeResume(file);savedResume=file;state.resumeSkipped=false;finishSetup();
  }catch{$('#toast').textContent='Could not save the file in this browser. Try a different file or continue without it.'}
  finally{button.disabled=false}
  return;
 }
 if(f.id==='requirements-form'){const r=role();if(!r)return;r.requirements=skills(data.requirements).join(', ');persist('Role requirements updated.');navigate('match');return}

 if(f.id==='profile-form'){if(data.degree==='Other'&&!data.otherDegree){$('#toast').textContent='Enter your qualification or choose a listed option.';return}state.profile={...state.profile,...data,education:data.degree||state.profile.education};persist('Profile saved on this browser.')}
 if(f.id==='evidence-form'){if(/^(?:no|not|none|n\/a)\b/i.test(data.artifact)){$('#toast').textContent='Describe positive evidence, not a missing skill.';return}state.evidence=state.evidence.filter(p=>normalize(p.skill)!==normalize(data.skill));state.evidence.push(data);chosenSkill='';persist('Evidence saved. Role coverage recalculated.');tab='match'}
 if(f.id==='role-form'){if(!skills(data.requirements).length){$('#toast').textContent='Add at least one required skill.';return}const id=uniqueId();state.roles.push({...data,id});state.role=id;draftRole=null;persist('Role saved in this browser.');tab='match'}
 if(f.id==='course-form'){state.courses.push({...data,id:uniqueId(),price:Number(data.price)});chosenSkill=data.skill;persist('Learning resource saved in this browser.');tab='learning'}
 render();
});
render();
loadResume().then(file=>{if(file){savedResume=file;if(steps.some(([x])=>x===tab)||tab==='profile')render()}}).catch(()=>{});
