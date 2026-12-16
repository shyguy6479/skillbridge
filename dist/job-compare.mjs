// Text mentions only; never treat them as independently verified ability.
const terms = [
 'Python','Java','JavaScript|JS','TypeScript|TS','C++|CPP','C#|C Sharp','.NET|dotnet','Go|Golang','Rust','Ruby','PHP','Kotlin','Swift','Bash|shell scripting',
 'HTML|HTML5','CSS|CSS3','React|React.js|ReactJS','Vue|Vue.js|VueJS','Angular','Node.js|NodeJS','Express.js|ExpressJS','Django','Flask','FastAPI','REST APIs|REST API|RESTful API','GraphQL','API design','Accessibility|WCAG',
 'SQL','PostgreSQL|Postgres','MySQL','SQLite','MongoDB','Redis','Apache Kafka|Kafka','Apache Spark|PySpark','Apache Airflow|Airflow','Data pipelines|data pipeline','ETL','Data visualisation|data visualization','Excel|Microsoft Excel','Power BI','Tableau','Statistics|statistical analysis',
 'Git','Linux','Docker','Containers|containerization|containerisation','Kubernetes|K8s','Terraform','Ansible','CI/CD|continuous integration|continuous delivery','AWS|Amazon Web Services','Azure|Microsoft Azure','Google Cloud|Google Cloud Platform|GCP','Cloud fundamentals|cloud computing','Networking|computer networking','Identity and access management|IAM','Incident response','Security operations','Cybersecurity fundamentals|cybersecurity basics',
 'Machine learning|ML','Deep learning','TensorFlow','PyTorch','scikit-learn|sklearn','Model training|training models','Model evaluation|evaluating models','Natural language processing|NLP','LLMs|LLM|large language models|large language model','Retrieval-augmented generation|RAG|retrieval augmented generation','Computer vision','A/B testing|AB testing',
 'Software testing|unit testing|integration testing','Playwright','Selenium','Figma','User research|UX research','Prototyping','Usability testing','Project management','Agile','Scrum','Technical writing','Customer support','Data analysis'
].map(s=>s.split('|'));
const normalize=x=>String(x??'').trim().normalize('NFKC').replace(/\s+/gu,' ').toLowerCase();
const byAlias=new Map(terms.flatMap(row=>row.map(a=>[normalize(a),row])));
const escape=s=>Array.from(s,c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('').replace(/\s+/gu,'\\s+');
function units(text){
 const rows=[];
 for(const raw of String(text??'').slice(0,100000).split(/\r?\n/u)){
  const line=raw.trim();
  for(const chunk of line.split(/[;!?]+|\.(?=\s|$)|\b(?:but|however|although|whereas)\b/giu)){
   if(chunk.trim())rows.push({chunk,line});
   if(rows.length===1600)return rows;
  }
 }
 return rows;
}
function excluded(before,after,mode){
 const b=before.replace(/\bnot only\b/i,'');
 if(/\b(?:no(?!\s+(?:less|fewer)\s+than\b)|without|lack(?:s|ing)?(?:\s+of)?|not\s+(?:yet|familiar|experienced|proficient|used)|never\s+(?:used|worked|learned))\b[^.!?;]{0,90}$/i.test(b))return true;
 if(/^(?:\s*(?:[:\-–—]|\bis\b|\bare\b|\bwas\b))*\s*(?:not\s+(?:required|needed|yet|listed)|no\s+(?:experience|knowledge)|none|n\/a)\b/i.test(after))return true;
 return mode==='resume'&&/\b(?:currently learning|planning to learn|interested in|want to learn|looking to learn|hope to learn)\b[^.!?;]{0,55}$/i.test(b);
}
function evidence(rows,aliases,mode){
 const patterns=aliases.map(a=>[a,new RegExp('(?<![\\p{L}\\p{N}_+#])'+escape(a)+'(?![\\p{L}\\p{N}_+#])',/^(go|js|ts|ml|rag|iam)$/i.test(a)?'gu':'giu')]);
 for(const {chunk,line} of rows)for(const [a,re] of patterns){
  for(const m of chunk.matchAll(re)){
   if(a==='Go'&&!/(?:\b(?:programming|golang|software|developer|language|skills?)\b|[,|])/i.test(chunk)&&chunk.trim()!=='Go')continue;
   if(excluded(chunk.slice(0,m.index),chunk.slice(m.index+m[0].length),mode))continue;
   if(line.length<=420)return line;
   const index=Math.max(0,line.toLowerCase().indexOf(m[0].toLowerCase()));
   return line.slice(Math.max(0,index-150),index+270);
  }
 }
 return null;
}
export function suggestSkills(jobText){
 const rows=units(jobText);
 return terms.flatMap(row=>{const excerpt=evidence(rows,row,'job');return excerpt?[{skill:row[0],excerpt}]:[]}).slice(0,24);
}
export function compareResume(resumeText,confirmedSkills){
 const rows=units(resumeText),list=Array.isArray(confirmedSkills)?confirmedSkills:String(confirmedSkills??'').split(/[,;\n]/u);
 const seen=new Set(),matches=[],gaps=[];
 for(const value of list){
  const skill=String(value??'').trim().slice(0,90);
  if(!skill)continue;
  const aliases=byAlias.get(normalize(skill))??[skill],key=normalize(aliases[0]);
  if(seen.has(key))continue;
  if(seen.size===45)break;
  seen.add(key);
  const excerpt=evidence(rows,aliases,'resume');
  (excerpt!==null?matches:gaps).push({skill,excerpt});
 }
 return {matches,gaps,total:seen.size};
}

