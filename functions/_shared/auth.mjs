import {requestEnvironment} from './request-environment.mjs';
const fail=()=>{throw new Error('Not authorised')};
function bytes(s){if(!/^[A-Za-z0-9_-]+$/.test(s)) fail();return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}
function parse(s){return JSON.parse(new TextDecoder().decode(bytes(s)))}
export async function verifyAccess(request,env,fetcher=fetch,now=Date.now()/1000){
  const issuer=env.ACCESS_ISSUER, aud=env.ACCESS_AUD, owners=(env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  // Config is server-side; no credential or bypass exists in the public repo.
  if(!issuer||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!aud||!owners.length) fail();
  const token=request.headers.get('Cf-Access-Jwt-Assertion');
  if(!token||token.length>12000) fail();
  const parts=token.split('.');if(parts.length!==3) fail();
  const [head,body,sig]=parts, h=parse(head), p=parse(body);
  if(h.alg!=='RS256'||typeof h.kid!=='string'||p.iss!==issuer||!Array.isArray(p.aud)||!p.aud.includes(aud)||!Number.isFinite(p.exp)||p.exp<=now||(p.nbf!==undefined&&(!Number.isFinite(p.nbf)||p.nbf>now))||typeof p.email!=='string'||!owners.includes(p.email.toLowerCase())||typeof p.sub!=='string'||!p.sub) fail();
  const response=await fetcher(issuer+'/cdn-cgi/access/certs',{redirect:'error'});
  if(!response.ok) fail();
  const data=await response.json(), jwk=data.keys?.find(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));
  if(!jwk) fail();
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(sig),new TextEncoder().encode(head+'.'+body))) fail();
  return {id:p.sub,email:p.email.toLowerCase(),role:'owner'};
}
export function sameOrigin(req){return req.headers.get('Origin')===new URL(req.url).origin && req.headers.get('Sec-Fetch-Site')!=='cross-site'}
export function response(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}

import {verifyWorkshopOwner,sessionToken,configuredFetcher} from './workshop-account.mjs';
import {verifyOwner} from './owner-auth.mjs';
export async function verifyAdmin(request,env){
  if(sessionToken(request)) return verifyWorkshopOwner(request,configuredFetcher(requestEnvironment(request,env)));
  if(env.ADMIN_BOOTSTRAP) return verifyOwner(request,env);
  return verifyAccess(request,env);
}
