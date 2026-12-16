import {clean,normalize,skills,match,safeUrl} from './model.mjs';
const starter = {
 profile:{name:'Ananya Rao',education:'B.Tech · Artificial Intelligence & Machine Learning',github:'',projects:'Retail search relevance lab; product query dashboard',certifications:''},
 evidence:[{skill:'Python',artifact:'Data cleanup notebook with reproducible input and output.'},{skill:'SQL',artifact:'Joins and aggregation in a retail metrics project.'},{skill:'Git',artifact:'Feature branches and reviewed commits in a team project.'},{skill:'Model training',artifact:'Trained and compared two classifiers on a fixed train split.'}],
 roles:[{id:'ml',title:'Machine Learning Intern',company:'Sample · Atlas Research',location:'Hyderabad · Hybrid',requirements:'Python, SQL, Git, Model training, Model evaluation',eligibility:'Currently enrolled; able to work in Hyderabad.',url:''},{id:'data',title:'Data Analyst Intern',company:'Sample · Common Data',location:'Remote · India',requirements:'SQL, Python, Data visualisation, Statistics',eligibility:'Currently enrolled; available for three months.',url:''}],
 courses:[{id:'eval',title:'Precision and recall',teacher:'Google ML Crash Course',skill:'Model evaluation',price:0,url:'https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall',task:'On a held-out set, report a confusion matrix and explain a precision–recall trade-off.'},{id:'viz',title:'Data-to-Viz',teacher:'Yan Holtz and Conor Healy',skill:'Data visualisation',price:0,url:'https://www.data-to-viz.com/',task:'Build a chart for a small dataset and explain why this chart answers the question.'}],
 role:'ml',practice:[]
};
const key='skillbridge-v1';let state;try{state=JSON.parse(localStorage.getItem(key))??structuredClone(starter)}catch{state=structuredClone(starter)}
let tab='match';let chosenSkill='';let apply=false;
const $=s=>document.querySelector(s);
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const role=()=>state.roles.find(r=>r.id===state.role)??state.roles[0];
function persist(message){try{localStorage.setItem(key,JSON.stringify(state));$('#toast').textContent=message}catch{$('#toast').textContent=message+' Browser storage is unavailable; changes last only until reload.'}}
function navigate(t){tab=t;apply=false;render()}
const ext=(url,label)=>safeUrl(url)?'<a href="'+E(safeUrl(url))+'" target="_blank" rel="noopener noreferrer">'+E(label)+'</a>':'';
const input=(name,label,value='',required=false,type='text')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+E(value)+'" '+(required?'required ':'')+'maxlength="300"></label>';
const area=(name,label,v='',required=false)=>'<label>'+label+'<textarea name="'+name+'" '+(required?'required ':'')+'maxlength="1500">'+E(v)+'</textarea></label>';
const card=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
function renderMatch(){
 const r=role(),m=match(r,state.evidence);
 const rows=m.rows.map(x=>'<li><div class="row"><strong>'+E(x.skill)+'</strong><span class="'+(x.proof?'good':'gap')+'">'+(x.proof?'Evidenced':'Gap')+'</span></div>'+(x.proof?'<div class="muted">'+E(x.proof.artifact)+' '+ext(x.proof.url,'View artifact')+'</div>':'<button data-learn="'+E(x.skill)+'">Find practice</button>')+'</li>').join('');
 const roleDeck=state.roles.slice().sort((a,b)=>match(b,state.evidence).percent-match(a,state.evidence).percent).map(j=>'<button class="card '+(j.id===r.id?'selected':'')+'" data-role="'+E(j.id)+'" aria-pressed="'+(j.id===r.id)+'"><span class="row"><span>'+E(j.title)+'</span><span class="good">'+match(j,state.evidence).percent+'%</span></span><small class="muted">'+E(j.company)+' · '+E(j.location)+'</small></button>').join('');
 const href=safeUrl(r.url);
 return '<div class="grid">'+card(E(r.title),'<p class="muted">'+E(r.company)+' · '+E(r.location)+'</p><div class="row"><div><div class="eyebrow">Skill evidence</div><div class="score">'+m.percent+'%</div></div><strong>'+m.covered+' of '+m.total+' requirements evidenced</strong></div><progress aria-label="Role requirements evidenced" max="'+Math.max(1,m.total)+'" value="'+m.covered+'"></progress><p class="muted">Coverage of required skills, not your chance of being hired.</p><ul class="requirements">'+rows+'</ul><p class="notice"><strong>Eligibility not verified.</strong> '+E(r.eligibility||'Confirm availability and other criteria with the employer.')+'</p><div class="actions"><button class="primary" data-review>Review application</button></div>'+(apply?'<div class="card"><h3>Application preview</h3><p>'+E(state.profile.name)+' · '+E(r.title)+'</p><p class="muted">Nothing has been sent. This app never submits an application.</p>'+(href?ext(href,'Confirm and open the application page'):'<p>This sample has no application link.</p>')+'</div>':''))+card('Role explorer','<p class="muted">Ranked by skills evidenced in your browser-local profile.</p><div class="deck">'+roleDeck+'</div>')+'</div>';
}
function renderProfile(){
 const p=state.profile;
 return '<div class="grid">'+card('Your profile','<form id="profile-form">'+input('name','Display name',p.name,true)+input('education','Education',p.education)+input('github','GitHub or portfolio URL',p.github,false,'url')+area('projects','Projects',p.projects)+area('certifications','Certifications',p.certifications)+'<button class="primary">Save profile</button></form>')+card('Skill evidence','<p class="muted">List an artifact that shows the skill. A profile keyword by itself does not count.</p><div class="deck">'+state.evidence.map((p,i)=>'<div class="card"><div class="row"><strong>'+E(p.skill)+'</strong><button type="button" data-remove="'+i+'" aria-label="Remove '+E(p.skill)+' evidence">Remove</button></div><p>'+E(p.artifact)+'</p>'+ext(p.url,'View artifact')+'</div>').join('')+'</div>'+evidenceForm(''))+'</div>';
}
function evidenceForm(prefill){return '<form id="evidence-form" class="section"><h3>Add proof of a skill</h3>'+input('skill','Skill',prefill,true)+area('artifact','What did you build or demonstrate?', '',true)+input('url','Artifact link (optional)', '',false,'url')+'<button class="primary">Save evidence</button></form>'}
function renderLearning(){
 const gaps=match(role(),state.evidence).rows.filter(x=>!x.proof).map(x=>x.skill);
 const focus=chosenSkill||gaps[0]||'';
 const sorted=state.courses.slice().sort((a,b)=>Number(normalize(b.skill)===normalize(focus))-Number(normalize(a.skill)===normalize(focus)));
 return '<div class="grid">'+card('Practice plan','<p class="muted">Selected role: '+E(role().title)+'</p><div class="actions">'+gaps.map(x=>'<button data-focus="'+E(x)+'" aria-pressed="'+(x===focus)+'">'+E(x)+'</button>').join('')+'</div>'+(focus?'<p>Focus: <strong>'+E(focus)+'</strong></p>':'<p class="good">All listed requirements have evidence.</p>')+(!focus||sorted.some(c=>normalize(c.skill)===normalize(focus))?'':'<p class="notice">No curated course for this skill yet. You can still add proof from your own project.</p>')+'<div class="deck">'+sorted.map(c=>'<article class="card '+(normalize(c.skill)===normalize(focus)?'selected':'')+'"><div class="eyebrow">'+E(c.skill)+'</div><h3>'+E(c.title)+'</h3><p class="muted">'+E(c.teacher)+' · '+(c.price?'₹'+E(c.price)+' listed · no checkout':'Free')+'</p><p>'+E(c.task)+'</p><div class="actions">'+ext(c.url,'Open resource')+'</div><button data-practice="'+E(c.id)+'" '+(state.practice.includes(c.id)?'disabled':'')+'>'+ (state.practice.includes(c.id)?'Practice complete':'Mark practice complete')+'</button></article>').join('')+'</div>')+card('Show what you can do','<p class="muted">Marking practice complete does not change your match. Save what you actually built or demonstrated to update your evidence.</p>'+evidenceForm(focus))+'</div>';
}
function renderBuilder(){
 return '<div class="grid">'+card('Add a role','<p class="muted">Enter a job description and list the required skills to use for transparent matching. Listings stay in this browser.</p><form id="role-form">'+input('title','Job title','',true)+input('company','Company','',true)+input('location','Location or work mode','',true)+area('description','Job description (optional)')+area('requirements','Required skills (one per line or comma separated)','',true)+area('eligibility','Eligibility notes (separate from skill coverage)')+input('url','Employer application URL (optional)','',false,'url')+'<button class="primary">Save role</button></form>')+card('Add a learning resource','<p class="muted">List a free or priced course. This preview doesn’t accept payments or publish to other users.</p><form id="course-form">'+input('title','Course title','',true)+input('teacher','Educator or publisher','',true)+input('skill','Skill taught','',true)+input('url','Course URL','',true,'url')+'<label>Price in ₹ (0 for free)<input name="price" type="number" min="0" max="100000" step="1" value="0" required></label>'+area('task','Practice task','',true)+'<button class="primary">Save resource</button></form>')+'</div>';
}
function render(){
 for(const button of document.querySelectorAll('[data-tab]'))button.setAttribute('aria-current',button.dataset.tab===tab?'page':'false');
 $('#view').innerHTML=({match:renderMatch,profile:renderProfile,learning:renderLearning,builder:renderBuilder})[tab]();
}
function uniqueId(){return globalThis.crypto?.randomUUID?.()??String(Date.now())+Math.random().toString(36).slice(2)}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab){if(d.tab==='learning')chosenSkill='';navigate(d.tab)}
 if(d.role){state.role=d.role;chosenSkill='';apply=false;persist('Role selected.');render()}
 if(d.learn){chosenSkill=d.learn;navigate('learning')}
 if(d.focus){chosenSkill=d.focus;render()}
 if(d.practice){state.practice=[...new Set([...state.practice,d.practice])];persist('Practice recorded. Add proof when you’re ready.');render()}
 if(d.review!==undefined){apply=!apply;render();if(apply)$('#view .notice').nextElementSibling?.nextElementSibling?.scrollIntoView({block:'nearest'})}
 if(d.remove!==undefined){state.evidence.splice(Number(d.remove),1);persist('Evidence removed.');render()}
});
document.addEventListener('submit',e=>{
 const f=e.target;if(!['profile-form','evidence-form','role-form','course-form'].includes(f.id))return;e.preventDefault();
 const data=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,clean(v)]));
 for(const el of f.querySelectorAll('[required]'))if(!data[el.name]){el.focus();$('#toast').textContent='Fill in '+el.labels[0].textContent.trim()+'.';return}
 for(const k of ['url','github'])if(data[k]&&!safeUrl(data[k])){$('#toast').textContent='Use a valid HTTPS link.';return}
 if(f.id==='profile-form'){state.profile=data;persist('Profile saved on this browser.')}
 if(f.id==='evidence-form'){if(/^(?:no|not|none|n\/a)\b/i.test(data.artifact)){$('#toast').textContent='Describe positive evidence, not a missing skill.';return}state.evidence=state.evidence.filter(p=>normalize(p.skill)!==normalize(data.skill));state.evidence.push(data);chosenSkill='';persist('Evidence saved. Role coverage recalculated.');tab='match'}
 if(f.id==='role-form'){if(!skills(data.requirements).length){$('#toast').textContent='Add at least one required skill.';return}const id=uniqueId();state.roles.push({...data,id});state.role=id;persist('Role saved in this browser.');tab='match'}
 if(f.id==='course-form'){state.courses.push({...data,id:uniqueId(),price:Number(data.price)});chosenSkill=data.skill;persist('Learning resource saved in this browser.');tab='learning'}
 render();
});
render();

