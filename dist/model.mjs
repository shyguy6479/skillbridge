export const clean = x => String(x??'').trim();
const aliases = {'python programming':'python','python data handling':'python','structured query language':'sql','version control':'git','git version control':'git','machine learning training':'model training','training ml models':'model training','evaluation':'model evaluation','ml evaluation':'model evaluation','model metrics':'model evaluation','data visualization':'data visualisation'};
export const normalize = x => {const a=clean(x).toLowerCase().replace(/\s+/g,' ');return Object.hasOwn(aliases,a)?aliases[a]:a};
export const skills = x => [...new Map(String(x??'').split(/[,;\n]/).map(clean).filter(Boolean).map(s=>[normalize(s),s])).values()];
export const match = (role,evidence) => {
 const rows=skills(role.requirements).map(skill=>({skill,proof:evidence.find(p=>normalize(p.skill)===normalize(skill)&&clean(p.artifact)&&!/^(?:no|not|none|n\/a)\b/i.test(clean(p.artifact)))}));
 const covered=rows.filter(r=>r.proof).length;
 return {rows,covered,total:rows.length,percent:rows.length?Math.round(covered*100/rows.length):0};
};
export const safeUrl = x => {try{const u=new URL(clean(x));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};

