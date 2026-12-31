import {Pool} from 'pg';
import {createHash,randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const derive=promisify(scrypt);
const hash=value=>createHash('sha256').update(value).digest('hex');
const random=()=>randomBytes(32).toString('hex');
const ttl=30*86400;
const limit=512*1024;
const secure=Boolean(process.env.VERCEL)||process.env.NODE_ENV==='production';
const cookie=secure?'__Host-sb_session':'sb_session';
const marker=secure?'__Host-sb_active':'sb_active';
let pool,ready;
const schema=`
 CREATE TABLE IF NOT EXISTS sb_users(
  id uuid PRIMARY KEY, username text UNIQUE NOT NULL, salt text NOT NULL,
  password_hash text NOT NULL, plan jsonb, revision integer NOT NULL DEFAULT 0
 );
 CREATE TABLE IF NOT EXISTS sb_sessions(
  digest text PRIMARY KEY, owner uuid NOT NULL REFERENCES sb_users ON DELETE CASCADE,
  expires timestamptz NOT NULL
 );
 CREATE INDEX IF NOT EXISTS sb_sessions_owner ON sb_sessions(owner);
 CREATE TABLE IF NOT EXISTS sb_attempts(
  bucket text PRIMARY KEY, hits integer NOT NULL, expires timestamptz NOT NULL
 )`;
async function initialize(){
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(391804261)');
  await client.query(schema);
  await client.query('COMMIT');
 }catch(e){await client.query('ROLLBACK');throw e}
 finally{client.release()}
}
async function connect(){
 const connectionString=process.env.DATABASE_URL;
 if(!connectionString)fail(503,'Account storage is not configured. You can still use guest mode.');
 if(!pool){
  pool=new Pool({connectionString,max:4,connectionTimeoutMillis:10000,idleTimeoutMillis:10000,allowExitOnIdle:true});
  pool.on('error',()=>console.error('Account database connection interrupted'));
 }
 ready??=initialize().catch(e=>{ready=null;throw e});
 await ready;
}
const query=(sql,values)=>pool.query(sql,values);
const first=async(sql,values)=>(await query(sql,values)).rows[0];
function fail(status,message){throw Object.assign(new Error(message),{status})}
function setSession(res,token=''){
 const flags=`Path=/; Max-Age=${token?ttl:0}; SameSite=Lax${secure?'; Secure':''}`;
 res.setHeader('Set-Cookie',[`${cookie}=${token}; HttpOnly; ${flags}`,`${marker}=${token?'1':''}; ${flags}`]);
}
function send(res,status,data){
 res.statusCode=status;
 res.end(JSON.stringify(data));
}
async function passwordHash(password,salt){
 return derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
}
function validPassword(password){
 if(typeof password!=='string'||password.trim().length<12||password.length>128)
  fail(400,'Use a password of 12 to 128 characters.');
}
async function throttle(req,action,username){
 const ip=process.env.VERCEL?req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']:req.socket.remoteAddress;
 const buckets=[hash('ip:'+ip)];
 if(action!=='register')buckets.push(hash('name:'+username));
 const {rows}=await query(`INSERT INTO sb_attempts AS a(bucket,hits,expires)
  SELECT key,1,now()+interval '10 minutes' FROM unnest($1::text[]) AS key
  ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN a.expires<now() THEN 1 ELSE a.hits+1 END,
  expires=CASE WHEN a.expires<now() THEN excluded.expires ELSE a.expires END
  RETURNING bucket,hits`,[buckets]);
 if(rows.some(row=>row.hits>(row.bucket===buckets[0]?60:12)))fail(429,'Too many attempts. Try again in 10 minutes.');
 await query('DELETE FROM sb_attempts WHERE expires<now(); DELETE FROM sb_sessions WHERE expires<now()');
}
function planJSON(plan){
 const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const strings=v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
 const flat=v=>record(v)&&Object.values(v).every(x=>['string','number','boolean'].includes(typeof x));
 const safeId=id=>typeof id==='string'&&id.length>0&&!Object.hasOwn(Object.prototype,id);
 if(!record(plan)||!flat(plan.profile)||typeof plan.role!=='string'||
   !['roles','courses','evidence'].every(k=>Array.isArray(plan[k])&&plan[k].every(flat))||
   !plan.roles.every(r=>safeId(r.id)&&typeof r.title==='string'&&typeof r.requirements==='string')||
   !strings(plan.practice)||!record(plan.reviews)||!Object.values(plan.reviews).every(v=>Array.isArray(v)&&v.every(Number.isInteger))||
   !record(plan.milestones)||!Object.values(plan.milestones).every(v=>record(v)&&strings(v.learning??[])&&strings(v.practice??[])))
   fail(400,'Invalid plan. Check your profile and role entries.');
 const {profile,role,roles,courses,evidence,practice,reviews,milestones}=plan;
 const json=JSON.stringify({profile,role,roles,courses,evidence,practice,reviews,milestones});
 if(Buffer.byteLength(json)>limit)fail(413,'Your plan exceeds 512 KB. Shorten your entries before saving.');
 return json;
}
async function readBody(req){
 if(Number(req.headers['content-length'])>limit+8192)fail(413,'Request too large.');
 if(req.body&&typeof req.body==='object'&&!Buffer.isBuffer(req.body))return req.body;
 let text=req.body?.toString()??'';
 if(!text)req.setEncoding('utf8');
 if(!text)for await(const chunk of req){
  text+=chunk;
  if(text.length>limit+8192)fail(413,'Request too large.');
 }
 try{return JSON.parse(text)}catch{fail(400,'Invalid request.')}
}
async function handle(req,res){
 if(req.method!=='POST')fail(405,'Use POST.');
 const origin=(secure?'https://':'http://')+req.headers.host;
 if(req.headers.origin!==origin||req.headers['x-skillbridge']!=='1'||
   req.headers['content-type']?.split(';')[0]!=='application/json')fail(403,'Request not allowed.');
 const data=await readBody(req);
 const {action,password}=data??{};
 if(!['register','login','session','save','logout','password','delete'].includes(action))fail(400,'Unknown action.');
 const token=req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1);
 const digest=hash(token||'');
 await connect();
 if(action==='register'||action==='login'){
  const name=typeof data.username==='string'?data.username.trim().toLowerCase():'';
  if(!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(name))fail(400,'Choose a username of 3–32 letters, numbers, dots, underscores or hyphens. Start with a letter or number.');
  validPassword(password);
  await throttle(req,action,name);
  let user;
  if(action==='register'){
   const plan=data.plan==null?null:planJSON(data.plan);
   const salt=random();
   const stored=(await passwordHash(password,salt)).toString('hex');
   user=await first(`INSERT INTO sb_users(id,username,salt,password_hash,plan)
    VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id,username,revision,plan`,
    [randomUUID(),name,salt,stored,plan]);
   if(!user)fail(409,'That username is taken. Try another or sign in.');
  }else{
   const row=await first('SELECT * FROM sb_users WHERE username=$1',[name]);
   const check=await passwordHash(password,row?.salt??random());
   if(!row||!timingSafeEqual(check,Buffer.from(row.password_hash,'hex')))fail(401,'Incorrect username or password.');
   user=row;
  }
  const session=random();
  await query(`INSERT INTO sb_sessions(digest,owner,expires) VALUES($1,$2,now()+$3*interval '1 second')`,[hash(session),user.id,ttl]);
  if(token)await query('DELETE FROM sb_sessions WHERE digest=$1',[digest]);
  setSession(res,session);
  const {id,username,revision,plan}=user;
  return {id,username,revision,plan};
 }
 const user=await first(`SELECT u.id,u.username,u.revision,CASE WHEN $2 THEN u.plan END AS plan FROM sb_users u
  JOIN sb_sessions s ON s.owner=u.id WHERE s.digest=$1 AND s.expires>now()`,[digest,action==='session']);
 if(!user){setSession(res);fail(401,'Session expired. Sign in again.')}
 if(action==='session')return user;
 if(user.id!==data.id)fail(403,'Account changed in another tab. Reload this page.');
 if(action==='logout'){
  await query('DELETE FROM sb_sessions WHERE digest=$1',[digest]);
  setSession(res);
  return {ok:true};
 }
 if(action==='save'){
  if(!Number.isInteger(data.revision)||data.revision<0)fail(400,'Invalid revision.');
  const updated=await first(`UPDATE sb_users SET plan=$1,revision=revision+1
   WHERE id=$2 AND revision=$3 RETURNING revision`,[planJSON(data.plan),user.id,data.revision]);
  if(!updated)fail(409,'Another device saved changes. Reload to use the latest plan.');
  return updated;
 }
 validPassword(password);
 await throttle(req,action,user.username);
 const auth=await first('SELECT salt,password_hash FROM sb_users WHERE id=$1',[user.id]);
 if(!timingSafeEqual(await passwordHash(password,auth.salt),Buffer.from(auth.password_hash,'hex')))
  fail(403,'Incorrect current password.');
 if(action==='delete'){
  const deleted=await first('DELETE FROM sb_users WHERE id=$1 AND password_hash=$2 RETURNING id',[user.id,auth.password_hash]);
  if(!deleted)fail(409,'Account changed. Sign in again.');
  setSession(res);
 }else{
  validPassword(data.newPassword);
  const salt=random();
  const next=(await passwordHash(data.newPassword,salt)).toString('hex');
  const changed=await first(`WITH changed AS (
   UPDATE sb_users SET salt=$1,password_hash=$2 WHERE id=$3 AND password_hash=$4 RETURNING id
  ), revoked AS (DELETE FROM sb_sessions WHERE owner IN (SELECT id FROM changed) AND digest<>$5)
  SELECT id FROM changed`,[salt,next,user.id,auth.password_hash,digest]);
  if(!changed)fail(409,'Account changed. Sign in again.');
 }
 return {ok:true};
}
export default async function account(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json; charset=utf-8');
 try{send(res,200,await handle(req,res))}
 catch(e){
  if(e.status)return send(res,e.status,{error:e.message});
  console.error('Account request failed',e.code||'internal');
  send(res,503,{error:'Account service unavailable. Please try again.'});
 }
}
