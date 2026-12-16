import {clean,normalize,skills,match,safeUrl} from './model.mjs';
import {rolePresets,degreeOptions,resumeTypes,resourceFor} from './resources.mjs';
const starter={profile:{name:'',education:'',degree:'',otherDegree:'',specialization:'',resumeType:'',github:'',projects:'',certifications:'',completedSkills:''},evidence:[],roles:[],courses:[],role:'',practice:[]};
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
let tab='match';let chosenSkill='';let apply=false;let draftRole=null;
const $=s=>document.querySelector(s);
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const role=()=>state.roles.find(r=>r.id===state.role)??state.roles[0];
function persist(message){try{localStorage.setItem(key,JSON.stringify(state));$('#toast').textContent=message}catch{$('#toast').textContent=message+' Browser storage is unavailable; changes last only until reload.'}}
function navigate(t){tab=t;apply=false;render()}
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
function roleStart(){
 return card('What role are you aiming for?','<p class="muted">Enter any job title. Add your completed skills next, then compare them with requirements you can edit.</p><form id="target-form"><label>Target role<input name="title" placeholder="e.g. Cloud Computing Engineer" list="role-suggestions" required maxlength="140"></label><datalist id="role-suggestions">'+rolePresets.map(([title])=>'<option value="'+E(title)+'"></option>').join('')+'</datalist><button class="primary">Continue to skills</button></form>');
}
function roleSkills(){
 return card('Add your skills for '+E(draftRole.title),'<p class="muted">Separate each skill with commas or new lines. You can edit these anytime.</p><form id="target-skills-form"><label>Completed skills<textarea name="completed" placeholder="e.g. Linux, Python, Git" maxlength="1500">'+E(state.profile.completedSkills)+'</textarea></label>'+area('requirements','Target role requirements',draftRole.requirements)+'<p class="muted">'+(draftRole.requirements?'Suggested starting list, not an employer’s requirements. Edit it to fit the role.':'Add the skills named in a job description or choose your own targets. Without requirements, no score is shown.')+'</p><div class="actions"><button class="primary">Show match</button><button type="button" data-back-target>Change role title</button></div></form>');
}
function renderMatch(){
 const r=role();if(draftRole)return roleSkills();if(!r)return roleStart();
 const m=compare(r);
 const rows=m.rows.map(x=>'<li><div class="row"><strong>'+E(x.skill)+'</strong><span class="'+(x.proof||x.stated?'good':'gap')+'">'+(x.proof?'Evidence added':x.stated?'Self-reported':'To improve')+'</span></div>'+(x.proof?'<div class="muted">'+E(x.proof.artifact)+' '+ext(x.proof.url,'View artifact')+'</div>':x.stated?'':'<button data-learn="'+E(x.skill)+'">Find learning resources</button>')+'</li>').join('');
 const roleDeck=state.roles.slice().sort((a,b)=>compare(b).score-compare(a).score).map(j=>'<button class="card '+(j.id===r.id?'selected':'')+'" data-role="'+E(j.id)+'" aria-pressed="'+(j.id===r.id)+'"><span class="row"><span>'+E(j.title)+'</span><span class="good">'+(compare(j).total?compare(j).score+'%':'Not scored')+'</span></span><small class="muted">'+E([j.company,j.location].filter(Boolean).join(' · ')||'Personal target')+'</small></button>').join('');
 const href=safeUrl(r.url);
 return '<div class="grid">'+card(E(r.title),'<p class="muted">'+E([r.company,r.location].filter(Boolean).join(' · ')||'Personal career target')+'</p>'+(m.total?'<div class="row"><div><div class="eyebrow">Skill coverage</div><div class="score">'+m.score+'%</div></div><strong>'+m.have+' of '+m.total+' target skills covered</strong></div><progress aria-label="Role skill coverage" max="'+m.total+'" value="'+m.have+'"></progress><p class="muted">'+m.covered+' with evidence. Coverage is not a hiring probability.</p><ul class="requirements">'+rows+'</ul>':'<p class="notice">Add role requirements to calculate a match.</p>')+'<div class="actions"><button data-edit-target="'+E(r.id)+'">Edit skills and requirements</button></div>'+(href?'<p class="notice"><strong>Eligibility not verified.</strong> '+E(r.eligibility||'Check eligibility on the employer page.')+'</p><div class="actions"><button class="primary" data-review>Review application</button></div>':'')+(apply&&href?'<div class="card"><h3>Application preview</h3><p>'+E(state.profile.name||'Your profile')+' · '+E(r.title)+'</p><p class="muted">Nothing has been sent.</p>'+ext(href,'Confirm and open the application page')+'</div>':''))+card('Your target roles','<p class="muted">Switch between roles or add a new one.</p><div class="deck">'+roleDeck+'</div><div class="actions"><button class="primary" data-new-target>Add a target role</button></div>')+'</div>';
}
function resumeText(){
 const p=state.profile;
 const degree=p.degree==='Other'?p.otherDegree:p.degree||p.education;
 const education=[degree,p.specialization].filter(Boolean).join(' · ');
 const done=skills(p.completedSkills).join(', ');
 const proof=state.evidence.map(x=>x.skill+': '+x.artifact+(safeUrl(x.url)?' ('+x.url+')':'')).join('\n');
 const sections={'Education':education,'Skills':done,'Projects':p.projects,'Certifications':p.certifications,'Skill evidence':proof};
 const order=p.resumeType==='Skills-first'?['Skills','Skill evidence','Projects','Education','Certifications']:p.resumeType==='Project-focused'?['Projects','Skill evidence','Skills','Education','Certifications']:['Education','Skills','Projects','Certifications','Skill evidence'];
 return [[p.name,role()?.title,p.github].filter(Boolean).join('\n'),...order.filter(k=>sections[k]).map(k=>k.toUpperCase()+'\n'+sections[k])].filter(Boolean).join('\n\n');
}
function renderProfile(){
 const p=state.profile;
 const field=(n,label,place,type='text')=>'<label>'+label+'<input name="'+n+'" type="'+type+'" value="'+E(p[n])+'" placeholder="'+E(place)+'" maxlength="300"></label>';
 const evidence=state.evidence.map((x,i)=>'<div class="card"><div class="row"><strong>'+E(x.skill)+'</strong><button type="button" data-remove="'+i+'" aria-label="Remove '+E(x.skill)+' evidence">Remove</button></div><p>'+E(x.artifact)+'</p>'+ext(x.url,'View artifact')+'</div>').join('');
 return '<div class="grid">'+card('Your profile','<p class="muted">Examples are placeholders, not saved answers. Your edits stay on this browser.</p><form id="profile-form">'+field('name','Full name','e.g. Alex Patel')+select('degree','Education',degreeOptions,p.degree,'Select a qualification')+'<div data-custom-degree '+(p.degree==='Other'?'':'hidden')+'>'+field('otherDegree','Other qualification','Enter the full qualification name')+'</div>'+field('specialization','Field of study','e.g. Computer Science and Engineering')+field('github','GitHub or portfolio URL','e.g. https://github.com/your-name','url')+area('completedSkills','Completed skills',p.completedSkills)+area('projects','Projects',p.projects)+area('certifications','Certifications',p.certifications)+select('resumeType','Résumé type',resumeTypes,p.resumeType,'Choose a format')+'<button class="primary">Save profile</button></form>')+'<div class="deck">'+card('Résumé preview',p.resumeType?'<p class="eyebrow">'+E(p.resumeType)+'</p>'+(resumeText()?'<pre class="resume">'+E(resumeText())+'</pre><button data-download-resume>Download .txt</button>':'<p class="muted">Add details to your profile to preview them here.</p>'):'<p class="muted">Choose ATS-friendly, skills-first or project-focused, then save your profile to preview it.</p>')+card('Skill evidence','<p class="muted">Add a project, notebook or other artifact to support your skills.</p><div class="deck">'+evidence+'</div>'+evidenceForm(''))+'</div></div>';
}
function evidenceForm(prefill){return '<form id="evidence-form" class="section"><h3>Add proof of a skill</h3>'+input('skill','Skill',prefill,true)+area('artifact','What did you build or demonstrate?', '',true)+input('url','Artifact link (optional)', '',false,'url')+'<button class="primary">Save evidence</button></form>'}
function renderLearning(){
 const r=role();
 if(!r)return card('Your learning plan','<p class="muted">Add a target role and some skills to see what to work on.</p><button class="primary" data-tab="match">Set your target role</button>');
 const gaps=compare(r).rows.filter(x=>!x.proof&&!x.stated).map(x=>x.skill);
 const focus=gaps.includes(chosenSkill)?chosenSkill:(gaps[0]||'');
 const resource=resourceFor(focus);
 const custom=state.courses.filter(c=>normalize(c.skill)===normalize(focus));
 const yt=focus?'https://www.youtube.com/results?search_query='+encodeURIComponent(focus+' beginner tutorial'):'';
 let focusContent=focus?'<h3>'+E(focus)+'</h3>':(compare(r).total?'<p class="good">No remaining gaps against your current list.</p>':'<p class="notice">Add role requirements on the Match tab to build your plan.</p>');
 if(resource)focusContent+='<div class="card"><p class="eyebrow">Curated starting point</p><h3>'+E(resource.title)+'</h3><p>'+E(resource.task)+'</p><div class="actions">'+ext(resource.url,'Open learning website')+ext(resource.video,resource.videoLabel)+'</div></div>';
 else if(focus)focusContent+='<div class="card"><p>No curated course for this skill yet. These links search for resources; they are not endorsements.</p><div class="actions">'+ext(yt,'Search YouTube')+ext('https://www.coursera.org/search?query='+encodeURIComponent(focus),'Browse course results')+'</div><p class="muted">Practice: create a small project using this skill and document how you verified the result.</p></div>';
 if(focus)focusContent+='<div class="actions"><button data-practice="'+E('skill:'+normalize(focus))+'" '+(state.practice.includes('skill:'+normalize(focus))?'disabled':'')+'>'+(state.practice.includes('skill:'+normalize(focus))?'Practice complete':'Mark practice complete')+'</button></div>';
 return '<div class="grid">'+card('Your learning plan','<p class="muted">Target role: '+E(r.title)+'</p><div class="actions">'+gaps.map(x=>'<button data-focus="'+E(x)+'" aria-pressed="'+(x===focus)+'">'+E(x)+'</button>').join('')+'</div>'+focusContent+custom.map(c=>'<article class="card"><p class="eyebrow">Added by you</p><h3>'+E(c.title)+'</h3><p>'+E(c.task)+'</p>'+ext(c.url,'Open course')+'</article>').join(''))+card('Put learning into practice','<p class="muted">Marking a lesson complete doesn’t change your match. Add what you made to close a gap with evidence.</p>'+evidenceForm(focus))+'</div>';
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
 if(d.newTarget!==undefined||d.backTarget!==undefined){draftRole=null;tab='match';$('#view').innerHTML=roleStart()}
 if(d.editTarget!==undefined){const saved=state.roles.find(r=>r.id===d.editTarget);if(saved){draftRole={...saved};render()}}
 if(d.downloadResume!==undefined){const u=URL.createObjectURL(new Blob([resumeText()],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='skillbridge-resume.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 if(d.role){state.role=d.role;chosenSkill='';apply=false;persist('Role selected.');render()}
 if(d.learn){chosenSkill=d.learn;navigate('learning')}
 if(d.focus){chosenSkill=d.focus;render()}
 if(d.practice){state.practice=[...new Set([...state.practice,d.practice])];persist('Practice recorded. Add proof when you’re ready.');render()}
 if(d.review!==undefined){apply=!apply;render();if(apply)$('#view .notice').nextElementSibling?.nextElementSibling?.scrollIntoView({block:'nearest'})}
 if(d.remove!==undefined){state.evidence.splice(Number(d.remove),1);persist('Evidence removed.');render()}
});
document.addEventListener('change',e=>{if(e.target.matches('#profile-form select[name=degree]'))$('[data-custom-degree]').hidden=e.target.value!=='Other'});
document.addEventListener('submit',e=>{
 const f=e.target;if(!['profile-form','evidence-form','role-form','course-form','target-form','target-skills-form'].includes(f.id))return;e.preventDefault();
 const data=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,clean(v)]));
 for(const el of f.querySelectorAll('[required]'))if(!data[el.name]){el.focus();$('#toast').textContent='Fill in '+el.labels[0].textContent.trim()+'.';return}
 for(const k of ['url','github'])if(data[k]&&!safeUrl(data[k])){$('#toast').textContent='Use a valid HTTPS link.';return}
 if(f.id==='target-form'){draftRole={title:data.title,requirements:getPreset(data.title)};render();$('#target-skills-form textarea').focus();return}
 if(f.id==='target-skills-form'){const id=draftRole.id||uniqueId();const next={...draftRole,id,requirements:skills(data.requirements).join(', ')};state.roles=state.roles.some(r=>r.id===id)?state.roles.map(r=>r.id===id?next:r):[...state.roles,next];state.profile.completedSkills=skills(data.completed).join(', ');state.role=id;draftRole=null;apply=false;persist('Target and skills saved.')}
 if(f.id==='profile-form'){if(data.degree==='Other'&&!data.otherDegree){$('#toast').textContent='Enter your qualification or choose a listed option.';return}state.profile={...state.profile,...data,education:data.degree||state.profile.education};persist('Profile saved on this browser.')}
 if(f.id==='evidence-form'){if(/^(?:no|not|none|n\/a)\b/i.test(data.artifact)){$('#toast').textContent='Describe positive evidence, not a missing skill.';return}state.evidence=state.evidence.filter(p=>normalize(p.skill)!==normalize(data.skill));state.evidence.push(data);chosenSkill='';persist('Evidence saved. Role coverage recalculated.');tab='match'}
 if(f.id==='role-form'){if(!skills(data.requirements).length){$('#toast').textContent='Add at least one required skill.';return}const id=uniqueId();state.roles.push({...data,id});state.role=id;draftRole=null;persist('Role saved in this browser.');tab='match'}
 if(f.id==='course-form'){state.courses.push({...data,id:uniqueId(),price:Number(data.price)});chosenSkill=data.skill;persist('Learning resource saved in this browser.');tab='learning'}
 render();
});
render();

