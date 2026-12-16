import test from 'node:test';
import assert from 'node:assert/strict';
import {account,verifyWorkshopOwner,ORIGIN,SERVICE} from '../functions/_shared/workshop-account.mjs';
const token='tgw_'+'x'.repeat(43), device='d'.repeat(43), code='ABCDEF1234';
const user={id:'123',name:'Owner',email:'admin@thetransgirlworkshop.com',emailVerified:true,banned:false};
const res=(v,status=200)=>Response.json(v,{status});
const request=(action,cookie='',origin=ORIGIN)=>new Request(ORIGIN+'/api/workshop-account',{method:action?'POST':'GET',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:action?JSON.stringify({action}):undefined});
test('device flow uses same service and HttpOnly cookie, no credential in response',async()=>{
 let challenge;
 const start=await account(request('start'),async(url,opts)=>{assert.equal(url,SERVICE+'/device/start');challenge=JSON.parse(opts.body).challenge;assert.match(challenge,/^[A-Za-z0-9_-]{43}$/);return res({device,userCode:code,verificationUrl:SERVICE+'/#device='+code,expiresIn:300})});
 assert.equal(start.status,200);assert.equal((await start.json()).device,undefined);
 const sc=start.headers.get('Set-Cookie');assert.match(sc,/Secure; HttpOnly; SameSite=Strict/);
 const c=sc.split(';')[0];const poll=await account(request('poll',c),async(url,opts)=>{
 if(url.endsWith('/device/poll')){const x=JSON.parse(opts.body);assert.equal(x.device,device);assert.match(x.verifier,/^[A-Za-z0-9_-]{43}$/);return res({token})}
 assert.equal(url,SERVICE+'/me');assert.equal(opts.headers.Authorization,'Bearer '+token);return res({user,admin:true,games:[],access:[]});
 });assert.equal(poll.status,200);assert.deepEqual(await poll.json(),{signedIn:true,admin:true});assert.match(poll.headers.get('Set-Cookie'),/__Host-tgw-workshop=tgw_/);
});
test('admin requires original backend verified identity and role',async()=>{
 const r=request(null,'__Host-tgw-workshop='+token);
 const f=(u,admin)=>async()=>res({user:u,admin,games:[]});
 assert.equal((await verifyWorkshopOwner(r,f(user,true))).role,'owner');
 await assert.rejects(verifyWorkshopOwner(r,f(user,false)));
 await assert.rejects(verifyWorkshopOwner(r,f({...user,email:'other@example.com'},true)));
 await assert.rejects(verifyWorkshopOwner(r,f({...user,emailVerified:false},true)));
});
test('cross-origin blocked; no upstream call for anonymous request',async()=>{
 const fail=()=>{throw Error('unexpected upstream')};
 assert.equal((await account(request('start','','https://evil.example'),fail)).status,403);
 assert.deepEqual(await (await account(request(null),fail)).json(),{signedIn:false});
});
test('verified Neon identity exchanges for existing opaque session; library uses backend key',async()=>{
 const jwt='abc.def.ghi';
 const req=new Request(ORIGIN+'/api/workshop-account',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({action:'connect',identityToken:jwt})});
 const visits=[];
 const f=async(url,opts)=>{
  visits.push(url.slice(SERVICE.length));
  if(url.endsWith('/me'))return res({user,admin:true,games:['game1'],access:[]});
  if(url.endsWith('/device/start'))return res({device,userCode:code,verificationUrl:SERVICE+'/#device='+code,expiresIn:300});
  if(url.endsWith('/device/approve')){assert.equal(opts.headers.Authorization,'Bearer '+jwt);return res({ok:true})}
  if(url.endsWith('/device/poll'))return res({token});
  throw Error('Unexpected request');
 };
 const r=await account(req,f);assert.equal(r.status,200);assert.match(r.headers.get('Set-Cookie'),/__Host-tgw-workshop=tgw_/);assert.deepEqual(await r.json(),{signedIn:true,admin:true});assert.deepEqual(visits,['/me','/device/start','/device/approve','/device/poll','/me']);
 const lib=await account(new Request(ORIGIN+'/api/workshop-account?view=library',{headers:{Cookie:'__Host-tgw-workshop='+token}}),async(url)=>url.endsWith('/me')?res({user,admin:true,games:['game1'],access:[]}):res([{key:'game1',title:'Owned',canDownload:true},{key:'other',title:'Other'}]));
 assert.deepEqual((await lib.json()).games.map(g=>g.id),['game1']);
});
test('production-compatible upstream fetch forbids redirect without unsupported error mode',async()=>{
 const req=new Request(ORIGIN+'/api/workshop-account?view=health');
 const ok=await account(req,async(url,opts)=>{assert.equal(url,SERVICE+'/me');assert.equal(opts.redirect,'manual');assert.equal(opts.headers.Authorization,undefined);return res({error:'Sign in.'},401)});
 assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{available:true});
 const redirected=await account(req,async()=>new Response(null,{status:302,headers:{Location:'https://example.invalid'}}));
 assert.equal(redirected.status,503);
});
