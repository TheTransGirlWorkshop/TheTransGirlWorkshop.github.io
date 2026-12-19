import {requestEnvironment} from '../../_shared/request-environment.mjs';
import {sessionToken,verifyWorkshopOwner,configuredFetcher,SERVICE} from '../../_shared/workshop-account.mjs';
import {sameOrigin,response} from '../../_shared/auth.mjs';
const routes={moderation:'/admin/moderation',staff:'/admin/staff-roles',news:'/admin/nexus-news',games:'/admin/games',developers:'/admin/managed-developers',submissions:'/admin/managed-records',reports:'/social/reports',sales:'/admin/sales'};
export async function onRequest({request,env,params}){
 env=requestEnvironment(request,env);
 const action=params.action,method=request.method,publicFeed=action==='public-news';
 if(!publicFeed&&!Object.hasOwn(routes,action))return response({error:'Unknown operation'},404);
 if(method!=='GET'&&!(method==='POST'&&['news','developers','staff','moderation'].includes(action)))return response({error:'Method not allowed'},405);
 const fetcher=configuredFetcher(env),headers={Accept:'application/json'};
 if(!publicFeed){try{if(['staff','moderation','reports'].includes(action)){if(!sessionToken(request))throw Error('Sign in required');}else await verifyWorkshopOwner(request,fetcher)}catch{return response({error:'Sign in with your Nexus owner account.'},403)}headers.Authorization='Bearer '+sessionToken(request);}
 let body;
 if(method==='POST'){if(!sameOrigin(request)||!request.headers.get('Content-Type')?.startsWith('application/json'))return response({error:'Same-origin JSON required'},403);body=await request.text();if(body.length>110000)return response({error:'Request too large'},413);try{JSON.parse(body)}catch{return response({error:'Invalid JSON'},400)}headers['Content-Type']='application/json';}
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),30000);
 try{const r=await fetcher(SERVICE+(publicFeed?'/nexus-news':routes[action]),{method,headers,body,redirect:'manual',signal:controller.signal});if(r.status>=300&&r.status<400)return response({error:'Unexpected Nexus redirect ('+r.status+')'},502);let data;try{data=await r.json()}catch{return response({error:'Invalid Nexus response (HTTP '+r.status+')'},502)}return response(data,r.status);}catch(e){console.warn('Nexus proxy failure',action,e?.name);return response({error:'Nexus connection failed ('+(e?.name==='AbortError'?'timeout':'transport')+')'},503)}finally{clearTimeout(timer)}
}
