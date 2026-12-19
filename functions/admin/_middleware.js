import {verifyAdmin} from '../_shared/auth.mjs';
const POLICY="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
export async function onRequest(ctx){
 const path=new URL(ctx.request.url).pathname;
 if(['/admin/login/','/admin/login','/admin/login.html'].includes(path))return new Response(null,{status:303,headers:{Location:'/account/?return=admin','Cache-Control':'no-store'}});
 const loginAsset=['/admin/login/','/admin/login','/admin/login.html','/admin/login.js','/admin/admin.css'].includes(path);
 if(!loginAsset){try{await verifyAdmin(ctx.request,ctx.env)}catch{
  if(new URL(ctx.request.url).origin==='https://thetransgirlworkshop.com'&&ctx.request.method==='GET'&&['/admin/','/admin','/admin/index.html','/admin/nexus/','/admin/nexus','/admin/nexus/index.html'].includes(path))return new Response(null,{status:303,headers:{Location:'/account/?return=admin','Cache-Control':'no-store'}});
  return new Response('TGW Administration requires an authorised owner session.',{status:403,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
 }}
 const r=await ctx.next(),headers=new Headers(r.headers);
 for(const [k,v] of Object.entries({'Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Content-Security-Policy':POLICY}))headers.set(k,v);
 return new Response(r.body,{status:r.status,headers})
}
