import {ORIGIN,SERVICE,sessionToken} from '../_shared/workshop-account.mjs';
import {response,sameOrigin} from '../_shared/auth.mjs';
const games=Object.freeze({'obscura-index':'obscura-vault-zero'});
async function upstream(path,token,body){
 const headers={Accept:'application/json'};if(token)headers.Authorization='Bearer '+token;if(body)headers['Content-Type']='application/json';
 return fetch(SERVICE+path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,redirect:'manual',signal:AbortSignal.timeout(20000)});
}
export async function onRequest({request,env}){
 if(new URL(request.url).origin!==ORIGIN)return response({error:'Unavailable on this host.'},403);
 if(!['GET','POST'].includes(request.method))return response({error:'Method not allowed'},405);
 if(request.method==='POST'&&(!sameOrigin(request)||!request.headers.get('Content-Type')?.startsWith('application/json')))return response({error:'Invalid request'},403);
 try{
 const input=request.method==='POST'?await request.json():Object.fromEntries(new URL(request.url).searchParams);
 const id=Object.hasOwn(games,input.slug)?games[input.slug]:null;
 const row=await env.TGW_CATALOGUE_DB.prepare('SELECT published FROM catalogue WHERE id=1').first();
 const p=JSON.parse(row.published).products.find(p=>p.slug===input.slug);
 if(!id||!p||p.visibility!=='Public'||p.availability!=='Paid purchase'||!['Released','Early Access'].includes(p.release)||['Cancelled','On Hold'].includes(p.development))return response({available:false,error:'This game is not available for purchase.'},409);
 const r=await upstream('/catalogue');if(!r.ok)throw Error('Catalogue unavailable');
 const g=(await r.json()).find(g=>g.key===id);
 const token=sessionToken(request);
 let signedIn=false,owned=false;
 if(token){const me=await upstream('/me',token);if(me.ok){const data=await me.json();signedIn=data.user?.emailVerified===true&&!data.user?.banned;owned=signedIn&&data.games?.includes(id)===true}else if(![401,403].includes(me.status))throw Error('Account unavailable')}
 if(owned)return response({owned:true,signedIn,available:false});
 if(!g||!g.salesEnabled||!g.released||g.listed!==true||g.currency?.toLowerCase()!=='gbp'||g.pricePence!==p.pricePence)return response({available:false,signedIn,error:'Purchase temporarily unavailable.'},409);
 if(request.method==='GET')return response({available:true,signedIn,pricePence:g.pricePence,offer:g.offerKey});
 if(!signedIn)return response({error:'Sign in first.'},401);
 if(input.pricePence!==g.pricePence||input.offer!==g.offerKey)return response({error:'The offer changed. Refresh the page.'},409);
 const checkout=await upstream('/checkout',token,{gameId:id,expectedPricePence:g.pricePence,expectedOffer:g.offerKey});
 if(!checkout.ok)return response({error:'Checkout could not be started. Please refresh or try again.'},checkout.status===409?409:503);
 const url=new URL((await checkout.json()).url);if(url.origin!=='https://checkout.stripe.com'||url.username||url.password)throw Error('Unexpected checkout address');
 return response({url:url.href});
 }catch{return response({error:'Purchase service temporarily unavailable.'},503)}
}
