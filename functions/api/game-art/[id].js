import {service} from '../../_shared/regional-pricing.mjs';
import {requestEnvironment} from '../../_shared/request-environment.mjs';
export async function onRequestGet({request,env,params}) {
 const id=params.id;
 if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))return new Response(null,{status:404});
 try {
  env=requestEnvironment(request,env); const base=service(env),headers={};
  if(base.includes('-staging.')&&env.TGW_STAGING_TOKEN)headers['X-TGW-Staging']=env.TGW_STAGING_TOKEN;
  let r=await fetch(base+'/media/'+id,{headers,redirect:'manual',signal:AbortSignal.timeout(8000)});
  if(r.status===302){const u=new URL(r.headers.get('Location'));if(u.protocol!=='https:'||!u.hostname.endsWith('.aws.neon.tech'))throw Error('Invalid media origin');r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(8000)});}
  const mime=r.headers.get('Content-Type')?.split(';')[0];
  if(r.ok&&['image/png','image/jpeg','image/webp','image/gif','image/avif'].includes(mime))return new Response(r.body,{headers:{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch{}
 if(new URL(request.url).searchParams.get('fallback')==='obscura')return Response.redirect(new URL('/assets/obscura-cover.webp',request.url),302);
 return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#242130"/><text x="320" y="180" fill="#b5abbd" font-family="sans-serif" font-size="20" text-anchor="middle">Artwork unavailable</text></svg>',{headers:{'Content-Type':'image/svg+xml','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
