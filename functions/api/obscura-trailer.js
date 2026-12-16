import {SERVICE} from '../_shared/workshop-account.mjs';
export async function onRequestGet({request}){
 const headers=new Headers();const range=request.headers.get('Range');if(range)headers.set('Range',range);
 const r=await fetch(SERVICE+'/media/f164623a-cb80-4209-b06c-3387119ed566',{headers,redirect:'manual'});
 if(![200,206,416].includes(r.status))return new Response('Media unavailable',{status:503});
 const h=new Headers();for(const k of ['Content-Type','Content-Length','Content-Range','Accept-Ranges','Cache-Control','ETag','Last-Modified'])if(r.headers.has(k))h.set(k,r.headers.get(k));h.set('X-Content-Type-Options','nosniff');return new Response(r.body,{status:r.status,headers:h});
}
