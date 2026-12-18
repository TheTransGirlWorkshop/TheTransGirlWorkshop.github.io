import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {productPage} from '../functions/_shared/product-page.mjs';
import {productUrl,productSlug} from '../functions/_shared/product-routes.mjs';
import {onRequest} from '../functions/api/purchase.js';
const seed=JSON.parse(readFileSync(new URL('./seed.json',import.meta.url)));
test('store routes point directly to the original rich product page',()=>{
 assert.equal(productUrl('obscura-index'),'/projects/obscura-index');assert.equal(productSlug(new URL('https://thetransgirlworkshop.com/projects/obscura-index.html')),'obscura-index');
 const p={...seed.products[0],availability:'Paid purchase',summary:'<script>bad</script>'};
 const page=productPage(p);assert.match(page,/data-purchase-slug="obscura-index"/);assert.match(page,/<video/);assert.match(page,/Windows requirements/);assert.match(page,/case-files.jpg/);assert.doesNotMatch(page,/Original product information|preview\.|<script>bad/);
});
test('checkout quote validates live price and uses backend identity; cross-origin writes denied',async()=>{
 const p={...seed.products[0],availability:'Paid purchase'};const env={TGW_CATALOGUE_DB:{prepare(){return {async first(){return {published:JSON.stringify({products:[p]})}}}}}};
 const old=globalThis.fetch;globalThis.fetch=async(url)=>{assert.match(url,/\/catalogue\?currency=GBP$/);return Response.json([{key:'obscura-vault-zero',listed:true,released:true,salesEnabled:true,currency:'gbp',pricePence:500,offerKey:'offer',displayCurrency:'GBP',displayAmount:500,price:'GBP 5.00'}])};
 try{
 const base='https://thetransgirlworkshop.com/api/purchase';const q=await onRequest({request:new Request(base+'?slug=obscura-index'),env});assert.equal(q.status,200);assert.equal((await q.json()).available,true);
 p.pricePence=600;const mismatch=await onRequest({request:new Request(base+'?slug=obscura-index'),env});assert.equal(mismatch.status,409);
 const post=await onRequest({request:new Request(base,{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:'{}'}),env});assert.equal(post.status,403);
 }finally{globalThis.fetch=old}
});
