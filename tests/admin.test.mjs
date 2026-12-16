import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {onRequest} from '../functions/api/admin/[[path]].js';import {onRequestGet} from '../functions/api/catalogue.js';
test('signed owner draft, optimistic concurrency, explicit publish, immutable audit and revert',async()=>{
 const sqlite=new DatabaseSync(':memory:');for(const file of ['0001_admin_catalogue.sql','0002_seed_catalogue.sql'])sqlite.exec(readFileSync(new URL('../migrations/'+file,import.meta.url),'utf8'));
 const db={prepare(sql){let args=[];return {bind(...a){args=a;return this},async first(){return sqlite.prepare(sql).get(...args)},async all(){return {results:sqlite.prepare(sql).all(...args)}},async run(){const r=sqlite.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}}}}}};
 const keys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const env={TGW_CATALOGUE_DB:db,ACCESS_ISSUER:'https://tgw-test.cloudflareaccess.com',ACCESS_AUD:'tgw',ADMIN_EMAILS:'owner@example.com'};
 const b=x=>Buffer.from(JSON.stringify(x)).toString('base64url');const signed=b({alg:'RS256',kid:'t'})+'.'+b({iss:env.ACCESS_ISSUER,aud:['tgw'],exp:Date.now()/1000+300,email:'owner@example.com',sub:'owner'});
 const sig=Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keys.privateKey,new TextEncoder().encode(signed))).toString('base64url');
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({keys:[{...await crypto.subtle.exportKey('jwk',keys.publicKey),kid:'t',alg:'RS256'}]});
 async function admin(action,body,token=true){const headers={'Content-Type':'application/json',Origin:'https://preview.example'};if(token)headers['Cf-Access-Jwt-Assertion']=signed+'.'+sig;const request=new Request('https://preview.example/api/admin/'+action,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});return onRequest({request,env,params:{path:[action]}})}
 try{
 assert.equal((await admin('catalogue',undefined,false)).status,403);
 let data=await (await admin('catalogue')).json();const first=data.draft.products[0],originalName=first.name;first.name='Changed title';
 assert.equal((await admin('save',{revision:0,value:data.draft,reason:'draft edit'})).status,200);
 assert.equal((await (await onRequestGet({env})).json()).products[0].name,originalName);
 assert.equal((await admin('save',{revision:0,value:data.draft,reason:'conflict'})).status,409);
 assert.equal((await admin('publish',{revision:1,reason:'no confirmation'})).status,400);
 assert.equal((await admin('publish',{revision:1,reason:'publish',confirm:true})).status,200);
 assert.equal((await (await onRequestGet({env})).json()).products[0].name,'Changed title');
 data=await (await admin('catalogue')).json();data.draft.products[0].visibility='Hidden';
 assert.equal((await admin('save',{revision:2,value:data.draft,reason:'hide'})).status,200);
 assert.equal((await admin('publish',{revision:3,reason:'publish hide',confirm:true})).status,200);
 assert.equal((await (await onRequestGet({env})).json()).products.some(x=>x.slug===first.slug),false);
 assert.equal((await admin('revert',{revision:4,reason:'restore',targetRevision:2,confirm:true})).status,200);
 assert.equal((await (await onRequestGet({env})).json()).products[0].name,'Changed title');
 assert.equal((await (await admin('audit')).json()).events.length,5);
 assert.throws(()=>sqlite.exec('DELETE FROM catalogue_audit'));
 const saved=await (await admin('catalogue')).json();saved.draft.products[1].name='Unpublished unrelated edit';
 assert.equal((await admin('save',{revision:5,value:saved.draft,reason:'unrelated draft'})).status,200);
 assert.equal((await admin('quick',{revision:6,slug:first.slug,operation:'hide',reason:'hide live',confirm:true})).status,200);
 const hidden=await (await admin('catalogue')).json();
 assert.equal(hidden.published.products[0].visibility,'Hidden');assert.equal(hidden.draft.products[1].name,'Unpublished unrelated edit');
 assert.notEqual(hidden.published.products[1].name,'Unpublished unrelated edit');
 assert.equal((await (await onRequestGet({env})).json()).products.some(x=>x.slug===first.slug),false);
 assert.equal((await admin('quick',{revision:7,slug:first.slug,operation:'show',reason:'restore live',confirm:true})).status,200);
 assert.equal((await (await onRequestGet({env})).json()).products.some(x=>x.slug===first.slug),true);
 assert.equal((await admin('quick',{revision:8,slug:first.slug,operation:'discontinue',reason:'unauthorised',confirm:true},false)).status,403);
  assert.equal((await (await admin('sales')).json()).available,false);
 }finally{globalThis.fetch=original;sqlite.close();}
});
