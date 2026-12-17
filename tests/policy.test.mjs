import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {CAPS,validateCatalogue,validateProduct,publicCatalogue} from '../functions/_shared/policy.mjs';
import {verifyAccess,sameOrigin} from '../functions/_shared/auth.mjs';
const seed=JSON.parse(readFileSync(new URL('./seed.json',import.meta.url)));
test('seed retains catalogue and is valid',()=>assert.equal(validateCatalogue(seed).products.length,7));
test('all price ceilings accept cap and reject next penny',()=>{for(const [category,cap] of Object.entries(CAPS)){const g=['game','premium','dlc','expansion','complete','game_bundle'].includes(category)?'games':'assets';let p={...seed.products[0],category,groups:[g],pricePence:cap};assert.equal(validateProduct(p).pricePence,cap);assert.throws(()=>validateProduct({...p,pricePence:cap+1}));}});
test('status and availability independent',()=>{let p={...seed.products[0],release:'Coming Soon',development:'In Development',availability:'Paid purchase'};assert.throws(()=>validateProduct(p));assert.doesNotThrow(()=>validateProduct({...p,availability:'Not available'}))});
test('public output excludes nonpublic products and highlights',()=>{const x=structuredClone(seed);x.products[0].visibility='Private';assert(!publicCatalogue(x).products.some(p=>p.slug===x.products[0].slug));assert(!publicCatalogue(x).cms.featured.includes(x.products[0].slug))});
test('identifier duplicate, invalid url, price and publication rejected',()=>{assert.throws(()=>validateCatalogue({...seed,products:[seed.products[0],seed.products[0]]}));for(const x of [{externalUrl:'javascript:alert(1)'},{art:'//example.com/x.jpg'},{pricePence:-1},{pricePence:1.5},{plannedDate:'2026-02-30'}])assert.throws(()=>validateProduct({...seed.products[0],...x}))});
test('missing config and cross origin fail closed',async()=>{await assert.rejects(verifyAccess(new Request('https://tgw.example/admin'),{}));assert(!sameOrigin(new Request('https://tgw.example/api/admin/save',{headers:{Origin:'https://other.example'}})));assert(sameOrigin(new Request('https://tgw.example/api/admin/save',{headers:{Origin:'https://tgw.example'}})))});
test('Access validates actual signed RSA JWT and rejects wrong audience, forged signature and expired token',async()=>{
 const k=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',k.publicKey),kid:'test',alg:'RS256'};
 const env={ACCESS_ISSUER:'https://test.cloudflareaccess.com',ACCESS_AUD:'aud',ADMIN_EMAILS:'owner@example.com'};
 const base={iss:env.ACCESS_ISSUER,aud:['aud'],exp:2000,email:'owner@example.com',sub:'owner'};
 const b=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 async function req(changes={}){let t=b({alg:'RS256',kid:'test'})+'.'+b({...base,...changes});let s=Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',k.privateKey,new TextEncoder().encode(t))).toString('base64url');return new Request('https://tgw.example/admin',{headers:{'Cf-Access-Jwt-Assertion':t+'.'+s}})}
 const f=async()=>Response.json({keys:[jwk]});assert.equal((await verifyAccess(await req(),env,f,1000)).id,'owner');
 for(const changes of [{aud:['wrong']},{exp:1},{email:'other@example.com'}])await assert.rejects(verifyAccess(await req(changes),env,f,1000));
 const r=await req();const t=r.headers.get('Cf-Access-Jwt-Assertion').split('.');t[2]=(t[2][0]==='A'?'B':'A')+t[2].slice(1);await assert.rejects(verifyAccess(new Request(r.url,{headers:{'Cf-Access-Jwt-Assertion':t.join('.')}}),env,f,1000));
});

test('legacy Nexus artwork resolves to the new screenshot without overriding custom admin art',()=>{const x=structuredClone(seed);const p=x.products.find(p=>p.slug==='launcher');p.visibility='Public';p.art='/assets/workshop-launcher-preview.webp';assert.equal(publicCatalogue(x).products.find(p=>p.slug==='launcher').art,'/assets/nexus-store-0.5.0.webp');assert.equal(p.art,'/assets/workshop-launcher-preview.webp');p.art='/assets/custom.webp';assert.equal(publicCatalogue(x).products.find(p=>p.slug==='launcher').art,'/assets/custom.webp')});
