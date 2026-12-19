import {requestEnvironment} from '../_shared/request-environment.mjs';
import {sessionToken,configuredFetcher,siteOrigin,SERVICE} from '../_shared/workshop-account.mjs';
export async function onRequest({request,env}) {
 env=requestEnvironment(request,env);
 const reply=(data,status)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(new URL(request.url).origin!==siteOrigin(env)||request.headers.get('Origin')!==siteOrigin(env)||request.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'Invalid origin'},403);
 const token=sessionToken(request);if(!token)return reply({error:'Sign in first'},401);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'JSON required'},415);
 try{const raw=await request.text();if(raw.length>125000)return reply({error:'Image too large'},413);const {kind,image}=JSON.parse(raw);if(!['avatar','banner'].includes(kind)||typeof image!=='string'||image.length>120000||! /^(?:[A-Za-z0-9+/]+={0,2})?$/.test(image))return reply({error:'Invalid image'},400);
 const r=await configuredFetcher(env)(SERVICE+'/social/profile-image',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({kind,image}),redirect:'manual'});return reply(await r.json(),r.status>=300&&r.status<400?502:r.status);
 }catch{return reply({error:'Unable to save image'},502)}
}
