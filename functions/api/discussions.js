import {requestEnvironment} from '../_shared/request-environment.mjs';
import {configuredFetcher,siteOrigin,sessionToken,SERVICE} from '../_shared/workshop-account.mjs';
export async function onRequest({request,env}){
 env=requestEnvironment(request,env);
 const url=new URL(request.url), origin=siteOrigin(env), fail=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
 if(url.origin!==origin)return fail('Invalid host',403);
 if(!['GET','POST'].includes(request.method))return fail('Method not allowed',405);
 if(request.method==='POST'&&request.headers.get('Origin')!==origin)return fail('Invalid origin',403);
 const token=sessionToken(request);if(!token)return fail('Sign in required',401);
 const body=request.method==='POST'?await request.text():undefined;if(body&&body.length>300000)return fail('Request too large',413);
 try{return await configuredFetcher(env)(SERVICE+'/community/discussions'+url.search,{method:request.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body,redirect:'manual'});}catch{return fail('Discussion service unavailable',503);}
}
