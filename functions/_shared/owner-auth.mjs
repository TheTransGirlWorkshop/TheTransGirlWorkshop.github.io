const OWNER='admin@thetransgirlworkshop.com', ORIGIN='https://thetransgirlworkshop.com', encoder=new TextEncoder();
const encode=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const decode=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
const random=n=>encode(crypto.getRandomValues(new Uint8Array(n)));
const digest=async(s)=>encode(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0};
const configured=env=>typeof env.ADMIN_BOOTSTRAP==='string'&&env.ADMIN_BOOTSTRAP.length>=32&&!!env.TGW_CATALOGUE_DB;
const actual=req=>new URL(req.url).origin===ORIGIN;
const cookie=req=>req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-tgw-admin=([a-f0-9]{64})(?:;|$)/)?.[1];
const json=(obj,status=200,extra={})=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const setCookie=(v,age)=>'__Host-tgw-admin='+v+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age;
const dbOf=env=>env.TGW_CATALOGUE_DB;
const now=()=>Math.floor(Date.now()/1000);
export const ownerSchema = [
'CREATE TABLE IF NOT EXISTS owner_account (id INTEGER PRIMARY KEY CHECK(id=1),salt TEXT NOT NULL,password_hash TEXT NOT NULL,totp_cipher TEXT NOT NULL,totp_iv TEXT NOT NULL,last_step INTEGER NOT NULL)',
'CREATE TABLE IF NOT EXISTS owner_session (token_hash TEXT PRIMARY KEY,expires INTEGER NOT NULL)',
'CREATE TABLE IF NOT EXISTS owner_rate (bucket TEXT PRIMARY KEY,window INTEGER NOT NULL,hits INTEGER NOT NULL)'
];
async function hashPassword(password,salt){
 let k=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 return encode(await crypto.subtle.deriveBits({name:'PBKDF2',salt:decode(salt),iterations:600000,hash:'SHA-256'},k,256));
}
async function aesKey(env){return crypto.subtle.importKey('raw',decode(await digest('tgw-owner-totp:'+env.ADMIN_BOOTSTRAP)),'AES-GCM',false,['encrypt','decrypt'])}
async function protect(seed,env){let iv=crypto.getRandomValues(new Uint8Array(12));return {iv:encode(iv),cipher:encode(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKey(env),encoder.encode(seed)))}}
async function reveal(row,env){return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(row.totp_iv)},await aesKey(env),decode(row.totp_cipher)))}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function decodeBase32(s){let acc=0,bits=0,out=[];for(const c of s){acc=(acc<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;out.push((acc>>bits)&255)}}return new Uint8Array(out)}
export async function totpCode(seed,step){
 let k=await crypto.subtle.importKey('raw',decodeBase32(seed),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 let buf=new ArrayBuffer(8);new DataView(buf).setBigUint64(0,BigInt(step));let mac=new Uint8Array(await crypto.subtle.sign('HMAC',k,buf));
 let i=mac[mac.length-1]&15;let n=((mac[i]&127)<<24)|(mac[i+1]<<16)|(mac[i+2]<<8)|mac[i+3];return String(n%1000000).padStart(6,'0');
}
async function matchStep(seed,code,last=-1){if(!/^[0-9]{6}$/.test(code))return null;let current=Math.floor(now()/30);for(const step of [current,current-1,current+1])if(step>last&&equal(await totpCode(seed,step),code))return step;return null}
async function rates(db,req){
 let time=Math.floor(now()/600),ip=req.headers.get('CF-Connecting-IP')||'unknown';
 for(const [bucket,limit] of [[await digest('ip:'+ip),8],['global',80]]){
  let entry=await db.prepare('INSERT INTO owner_rate(bucket,window,hits) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN window=excluded.window THEN hits+1 ELSE 1 END,window=excluded.window RETURNING hits').bind(bucket,time).first();
  if(entry.hits>limit)return false;
 }return true;
}
export async function verifyOwner(request,env){
 if(!configured(env)||!actual(request))throw Error('Not authorised');
 const token=cookie(request);if(!token)throw Error('Not authorised');
 const row=await dbOf(env).prepare('SELECT expires FROM owner_session WHERE token_hash=? AND expires>?').bind(await digest(token),now()).first();
 if(!row)throw Error('Not authorised');return {id:OWNER,email:OWNER,role:'owner'};
}
export async function ownerEndpoint(request,env){
 if(!actual(request)||!configured(env))return json({error:'Owner login has not been configured.'},503);
 const db=dbOf(env);
 try {
  if(request.method==='GET'){
   const row=await db.prepare('SELECT id FROM owner_account WHERE id=1').first();
   return json({setup:!row,email:OWNER});
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==ORIGIN||request.headers.get('Sec-Fetch-Site')==='cross-site'||!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Invalid request'},403);
  const raw=await request.text();if(raw.length>5000)return json({error:'Invalid request'},400);
  const data=JSON.parse(raw);
  if(data.action==='logout'){const token=cookie(request);if(token)await db.prepare('DELETE FROM owner_session WHERE token_hash=?').bind(await digest(token)).run();return json({ok:true},200,{'Set-Cookie':setCookie('',0)})}
  if(!await rates(db,request))return json({error:'Too many attempts. Try again in ten minutes.'},429);
  if(data.email!==OWNER||typeof data.password!=='string'||data.password.length>200||typeof data.code!=='string')return json({error:'Invalid credentials'},401);
  let account=await db.prepare('SELECT * FROM owner_account WHERE id=1').first();
  if(data.action==='setup'){
   if(account||typeof data.bootstrap!=='string'||!equal(await digest(data.bootstrap),await digest(env.ADMIN_BOOTSTRAP))||data.password.length<16||data.password===data.bootstrap||typeof data.seed!=='string'||!/^[A-Z2-7]{32}$/.test(data.seed))return json({error:'Setup not authorised or invalid input'},403);
   const step=await matchStep(data.seed,data.code);if(step===null)return json({error:'Authenticator code invalid'},401);
   let salt=random(16),hash=await hashPassword(data.password,salt),encrypted=await protect(data.seed,env);
   let result=await db.prepare('INSERT OR IGNORE INTO owner_account VALUES(1,?,?,?,?,?)').bind(salt,hash,encrypted.cipher,encrypted.iv,step).run();
   if(result.meta.changes!==1)return json({error:'Owner already enrolled'},409);
  }else if(data.action==='login'){
   if(!account||!equal(await hashPassword(data.password,account.salt),account.password_hash))return json({error:'Invalid credentials'},401);
   const step=await matchStep(await reveal(account,env),data.code,account.last_step);if(step===null)return json({error:'Invalid credentials or code already used'},401);
   let res=await db.prepare('UPDATE owner_account SET last_step=? WHERE id=1 AND last_step<?').bind(step,step).run();if(res.meta.changes!==1)return json({error:'Code already used'},401);
  }else return json({error:'Invalid action'},400);
  const token=random(32),expires=now()+8*3600;
  await db.prepare('DELETE FROM owner_session WHERE expires<=?').bind(now()).run();
  await db.prepare('INSERT INTO owner_session VALUES(?,?)').bind(await digest(token),expires).run();
  return json({ok:true},200,{'Set-Cookie':setCookie(token,8*3600)});
 }catch{return json({error:'Owner login unavailable'},503)}
}
