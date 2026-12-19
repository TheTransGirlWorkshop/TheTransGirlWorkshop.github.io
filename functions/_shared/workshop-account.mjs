export const ORIGIN='https://thetransgirlworkshop.com';
export const SERVICE='https://tgw-nexus.tiesrcool.workers.dev';
export const OWNER='admin@thetransgirlworkshop.com';
const SESSION='__Host-tgw-workshop', DEVICE='__Host-tgw-device';
const randomPattern=/^[A-Za-z0-9_-]{43}$/, tokenPattern=/^tgw_[A-Za-z0-9_-]{43}$/;
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const cookie=(name,value,age)=>`${name}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`;
function getCookie(req,name){return (req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||''}
export function sessionToken(req){const t=getCookie(req,SESSION);return tokenPattern.test(t)?t:null}
export const eligible=p=>p?.admin===true&&p?.user?.email?.toLowerCase()===OWNER;
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
function json(data,status=200,cookies=[]){const h=new Headers(headers);for(const c of cookies)h.append('Set-Cookie',c);return new Response(JSON.stringify(data),{status,headers:h})}
async function api(fetcher,path,token,body,method='GET'){
 const h={Accept:'application/json'};if(token)h.Authorization='Bearer '+token;if(body!==undefined)h['Content-Type']='application/json';
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),45000);
 try{
  const r=await fetcher(SERVICE+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual',signal:controller.signal});
  if(r.status>=300&&r.status<400)throw Error('Unexpected upstream redirect.');
  return r;
 }finally{clearTimeout(timer);}
}
async function profile(fetcher,token){
 const r=await api(fetcher,'/me',token);
 if(r.status===401||r.status===403)return null;
 if(!r.ok)throw Error('Profile request failed ('+r.status+').');
 const p=await r.json(), u=p.user;
 if(!u||u.emailVerified!==true||u.banned||typeof u.id!=='string'||typeof u.email!=='string')return null;
 return {user:{id:u.id,name:typeof u.name==='string'?u.name:'',email:u.email},admin:p.admin===true,role:typeof p.role==='string'?p.role:'Member',games:Array.isArray(p.games)?p.games.filter(x=>typeof x==='string'):[],access:Array.isArray(p.access)?p.access.map(x=>({gameId:x.gameId,canDownload:x.canDownload===true,availableAt:x.availableAt??null})):[]};
}
export async function verifyWorkshopOwner(req,fetcher=fetch){
 const t=sessionToken(req);if(!t)throw Error('Not authorised');
 const p=await profile(fetcher,t);if(!eligible(p))throw Error('Not authorised');
 return {id:p.user.id,email:p.user.email.toLowerCase(),role:'owner'};
}
export async function account(req,fetcher=fetch,origin=ORIGIN){
 if(new URL(req.url).origin!==origin)return json({error:'Unavailable on this host.'},403);
 if(req.method==='POST'&&(req.headers.get('Origin')!==origin||req.headers.get('Sec-Fetch-Site')==='cross-site'))return json({error:'Invalid origin.'},403);
 let stage='request';
 try{
  const t=sessionToken(req);
  if(req.method==='GET'){
   if(new URL(req.url).searchParams.get('view')==='health'){const r=await api(fetcher,'/me',null);return json({available:r.status===401},r.status===401?200:503);}
   if(!t)return json({signedIn:false});
   const p=await profile(fetcher,t);if(!p)return json({signedIn:false},200,[cookie(SESSION,'',0)]);
   if(new URL(req.url).searchParams.get('view')==='community'){const r=await api(fetcher,'/social/community',t,{},'POST');return json(await r.json(),r.status);}
   if(new URL(req.url).searchParams.get('view')==='search'){const q=new URL(req.url).searchParams.get('q')||'';const r=await api(fetcher,'/social/search',t,{q},'POST');return json(await r.json(),r.status);}
   if(new URL(req.url).searchParams.get('view')==='profile'){const target=new URL(req.url).searchParams.get('target')||p.user.id;const r=await api(fetcher,'/social/view-profile',t,{target},'POST');if(!r.ok)return json({error:'Profile unavailable.'},r.status);const d=await r.json();return json({role:d.role,name:d.name,bio:d.bio,joined:d.joined,avatar_image:d.avatar_image,banner_image:d.banner_image,games:d.games,recent:d.recent,friend_list:d.friend_list,status:d.status,status_text:d.status_text,achievements:d.achievements,playtime:d.playtime,game_id:d.game_id,relationship:d.relationship,requested_by:d.requested_by,self:target===p.user.id,incoming:d.relationship==='pending'&&d.requested_by!==p.user.id});}
   if(new URL(req.url).searchParams.get('view')==='library'){
    const r=await api(fetcher,'/library/catalogue',t);if(!r.ok)return json({error:'Library temporarily unavailable.'},503);
    const list=await r.json();if(!Array.isArray(list))throw Error('Invalid library');
    return json({games:list.filter(g=>p.games.includes(g.key??g.id)).map(g=>({id:g.key??g.id,title:g.title,canDownload:g.canDownload===true,availableAt:g.availableAt??null}))});
   }
   return json({signedIn:true,role:p.role,user:p.user,admin:eligible(p),games:p.games,access:p.access});
  }
  if(req.method!=='POST')return json({error:'Method not allowed.'},405);
  if(!req.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON required.'},415);
  const {action,identityToken,email,password,name,otp,target,relationAction}=await req.json();
  if(action==='relation'){if(!t)return json({error:'Sign in required'},401);if(!['request','accept','decline','remove','block'].includes(relationAction))return json({error:'Invalid action'},400);const r=await api(fetcher,'/social/relation',t,{target,action:relationAction},'POST');return json(await r.json(),r.status);}
  if(action==='login'){const r=await api(fetcher,'/auth/login',null,{email,password},'POST');if(!r.ok)return json({error:'Invalid credentials or account unavailable.'},r.status);const d=await r.json();if(!tokenPattern.test(d.token))throw Error('Invalid session');const p=await profile(fetcher,d.token);if(!p)throw Error('Invalid profile');return json({signedIn:true,admin:eligible(p)},200,[cookie(SESSION,d.token,604800),cookie(DEVICE,'',0)]);}
  if(['register','verify','request-reset','reset-password','send-verification'].includes(action)){const r=await api(fetcher,'/auth/'+action,null,{email,password,name,otp},'POST');return json(await r.json(),r.status);}
  if(action==='connect'){
   // A verified Neon identity is exchanged through the existing native-session service.
   if(t&&await profile(fetcher,t))return json({error:'Already signed in.'},409);
   if(typeof identityToken!=='string'||identityToken.length>4096||! /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(identityToken))return json({error:'Sign in again.'},401);
   stage='identity-profile';
   const original=await profile(fetcher,identityToken);
   if(!original)return json({error:'Verify your email and sign in again.'},403);
   const verifier=b64(crypto.getRandomValues(new Uint8Array(32))), challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
   stage='device-start';
   const started=await api(fetcher,'/device/start',null,{challenge},'POST');
   if(!started.ok)return json({error:'Account service is busy. Try again shortly.'},503);
   const d=await started.json();
   if(!randomPattern.test(d.device)||! /^[A-Z0-9_-]{10}$/.test(d.userCode)||![SERVICE,'https://br-rapid-dawn-b9gv4cpu-workshopapi.compute.c-7.eu-central-1.aws.neon.tech'].some(base=>d.verificationUrl===base+'/#device='+d.userCode))throw Error('Invalid device');
   stage='device-approve';
   const approval=await api(fetcher,'/device/approve',identityToken,{userCode:d.userCode},'POST');
   if(!approval.ok)return json({error:'Unable to connect your account.'},403);
   stage='device-poll';
   const polled=await api(fetcher,'/device/poll',null,{device:d.device,verifier},'POST');
   if(!polled.ok)throw Error('Session exchange failed');
   const result=await polled.json();if(!tokenPattern.test(result.token))throw Error('Invalid session');
   stage='session-profile';
   const p=await profile(fetcher,result.token);
   if(!p||p.user.id!==original.user.id){await api(fetcher,'/logout',result.token,undefined,'POST');return json({error:'Unable to connect your account.'},403)}
   return json({signedIn:true,admin:eligible(p)},200,[cookie(SESSION,result.token,604800),cookie(DEVICE,'',0)]);
  }
  if(action==='start'){
   if(t&&await profile(fetcher,t))return json({error:'Already signed in.'},409);
   const verifier=b64(crypto.getRandomValues(new Uint8Array(32))), challenge=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
   const r=await api(fetcher,'/device/start',null,{challenge},'POST');
   if(!r.ok)return json({error:r.status===429?'Sign-in is busy. Try again later.':'Unable to start sign-in.'},r.status===429?429:503);
   const d=await r.json();
   if(!randomPattern.test(d.device)||! /^[A-Z0-9_-]{10}$/.test(d.userCode)||![SERVICE,'https://br-rapid-dawn-b9gv4cpu-workshopapi.compute.c-7.eu-central-1.aws.neon.tech'].some(base=>d.verificationUrl===base+'/#device='+d.userCode)||d.expiresIn!==300)throw Error('Invalid response');
   return json({verificationUrl:d.verificationUrl,userCode:d.userCode,expiresIn:300},200,[cookie(DEVICE,d.device+'.'+verifier,300)]);
  }
  if(action==='poll'){
   if(t){const p=await profile(fetcher,t);if(p)return json({signedIn:true,admin:eligible(p)});}
   const [device,verifier,...rest]=getCookie(req,DEVICE).split('.');
   if(rest.length||!randomPattern.test(device)||!randomPattern.test(verifier||''))return json({error:'Sign-in expired. Start again.'},410);
   const r=await api(fetcher,'/device/poll',null,{device,verifier},'POST');
   if(r.status===202)return json({pending:true},202);
   if(r.status===410||r.status===403)return json({error:'Sign-in expired. Start again.'},410,[cookie(DEVICE,'',0)]);
   if(!r.ok)return json({error:'Sign-in temporarily unavailable.'},503);
   const d=await r.json();if(!tokenPattern.test(d.token))throw Error('Invalid session');
   const p=await profile(fetcher,d.token);if(!p)return json({error:'Account is unavailable or unverified.'},403,[cookie(DEVICE,'',0)]);
   return json({signedIn:true,admin:eligible(p)},200,[cookie(SESSION,d.token,604800),cookie(DEVICE,'',0)]);
  }
  if(action==='cancel')return json({ok:true},200,[cookie(DEVICE,'',0)]);
  if(action==='logout'){
   if(t){const r=await api(fetcher,'/logout',t,undefined,'POST');if(!r.ok&&r.status!==401&&r.status!==403)return json({error:'Unable to sign out. Try again.'},503)}
   return json({ok:true},200,[cookie(SESSION,'',0),cookie(DEVICE,'',0)]);
  }
  return json({error:'Unknown action.'},400);
 }catch(e){const detail=e?.name==='AbortError'?'timeout':(e?.message?.match(/^Profile request failed \((\d{3})\)\.$/)?.[1]||'connection');console.warn('TGW account request failed',stage,detail);return json({error:'Account service unavailable. Reference: '+stage+'-'+detail+'.',code:stage+'-'+detail},503);}
}

export function configuredFetcher(env,fetcher=fetch){const base=env?.TGW_PRICING_API||SERVICE;if(![SERVICE,'https://tgw-nexus-staging.tiesrcool.workers.dev'].includes(base))throw Error('Invalid account service');return (url,opts={})=>{const h=new Headers(opts.headers);if(base!==SERVICE&&env.TGW_STAGING_TOKEN)h.set('X-TGW-Staging',env.TGW_STAGING_TOKEN);return fetcher(base+url.slice(SERVICE.length),{...opts,headers:h});};}

export function siteOrigin(env){return env?.TGW_PREVIEW_ORIGIN&&env.TGW_PRICING_API==='https://tgw-nexus-staging.tiesrcool.workers.dev'?env.TGW_PREVIEW_ORIGIN:ORIGIN;}
