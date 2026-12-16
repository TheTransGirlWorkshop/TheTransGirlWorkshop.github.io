import {verifyAccess} from '../_shared/auth.mjs';
export async function onRequest(ctx){
 try{await verifyAccess(ctx.request,ctx.env)}catch{return new Response('TGW Administration requires an authorised owner session.',{status:403,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})}
 const r=await ctx.next(), headers=new Headers(r.headers);
 headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex');headers.set('X-Frame-Options','DENY');headers.set('X-Content-Type-Options','nosniff');headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 return new Response(r.body,{status:r.status,headers})
}
