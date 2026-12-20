import {localise} from './_shared/regional-pricing.mjs';
// Prevent stale static store entries from reappearing after the owner hides a listing.
// The existing launcher catalogue and downloadable binaries are deliberately unchanged.
import {productSlug, productUrl} from './_shared/product-routes.mjs';
import {productPage} from './_shared/product-page.mjs';
import {publicCatalogue} from './_shared/policy.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=p=>p.pricePence===null?'':p.pricePence===0?'Free':(p.displayPrice||new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(p.pricePence/100));
const status=p=>p.release!=='Unannounced'?p.release:p.development!=='Not specified'?p.development:p.legacyStatus;
const detail=p=>productUrl(p.slug);
const art=(p)=>p.art?'<img src="'+esc(p.art)+'" alt="'+esc(p.name)+'" loading="lazy" decoding="async">':'<div class="type-art">'+esc(p.name)+'</div>';
const card=p=>'<article class="market-card" data-entry data-name="'+esc(p.name)+'" data-groups="'+esc(p.groups.join(' '))+'" data-price="'+(p.pricePence===null?'':p.pricePence/100)+'" data-search="'+esc([p.name,p.summary,p.kind,status(p),money(p),...p.groups].join(' '))+'"><a class="card-link" href="'+detail(p)+'"><div class="card-media">'+art(p)+'</div><div class="card-body"><div class="card-meta"><span>'+esc(p.groups.includes('games')?'':p.kind)+'</span><span>'+esc(status(p))+'</span></div><h3>'+esc(p.name)+'</h3><p>'+esc(p.summary)+'</p><div class="card-end"><strong class="card-price">'+esc(money(p))+'</strong><span class="card-arrow" aria-hidden="true">→</span></div></div></a></article>';
const unavailable=()=>new Response('Catalogue temporarily unavailable. Please try again shortly.',{status:503,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
const categoryPaths=new Set(['/','/index.html','/store','/store/','/store/index.html','/games','/games/','/games/index.html','/assets','/assets/','/assets/index.html','/software','/software/','/software/index.html','/tools','/tools/','/tools/index.html','/servers','/servers/','/servers/index.html','/vrc-worlds','/vrc-worlds/','/vrc-worlds/index.html','/launcher','/launcher/','/launcher/index.html','/marketplace-index.json']);
export async function onRequest(ctx){
 const url=new URL(ctx.request.url),pathname=url.pathname,db=ctx.env.TGW_CATALOGUE_DB,slug=productSlug(url);
 if(ctx.request.method!=='GET'||(!categoryPaths.has(pathname)&&slug===null))return ctx.next();
 if(!db)return unavailable();
 let c;
 try{const row=await db.prepare('SELECT published FROM catalogue WHERE id=1').first();if(!row)return unavailable();c=publicCatalogue(JSON.parse(row.published));c.products=await localise(c.products,ctx.request,ctx.env);}catch{return unavailable()}
 if(slug!==null){
 const p=c.products.find(p=>p.slug===slug);if(!p)return new Response('Product unavailable. Return to the TGW store.',{status:404,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
 if(pathname.startsWith('/product')&& !productUrl(slug).startsWith('/product/'))return Response.redirect(new URL(productUrl(slug),url),302);
 const r=await ctx.next();if(!r.ok)return r;const headers=new Headers(r.headers);headers.set('Cache-Control','no-store');return new HTMLRewriter().on('title',{element(e){e.setInnerContent(p.name+' | The Trans Girl Workshop')}}).on('meta[property="og:title"]',{element(e){e.setAttribute('content',p.name+' | The Trans Girl Workshop')}}).on('meta[name="description"]',{element(e){e.setAttribute('content',p.summary)}}).on('meta[property="og:description"]',{element(e){e.setAttribute('content',p.summary)}}).on('main#main',{element(e){e.removeAttribute('data-tgw-product');e.setInnerContent(productPage(p),{html:true})}}).on('head',{element(e){e.append('<link rel="stylesheet" href="/product-detail.css"><script src="/product-purchase.js" defer></script>',{html:true})}}).transform(new Response(r.body,{status:r.status,headers}));
 }
 if(pathname==='/marketplace-index.json')return new Response(JSON.stringify(c.products.map(p=>({name:p.name,url:detail(p),keywords:[p.kind,p.summary,...p.groups].join(' ')}))),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
 const r=await ctx.next();if(!r.ok||!r.headers.get('Content-Type')?.includes('text/html'))return r;
 const featured=c.cms.featured.map(id=>c.products.find(p=>p.slug===id)).filter(Boolean);
 const hero=(featured.length?featured:c.products.slice(0,3)).slice(0,5);
 const feature=(p,i)=>'<article class="feature-slide" data-slide id="feature-'+i+'"'+(i?' hidden':'')+'><div class="feature-art">'+art(p)+'</div><div class="feature-copy"><p class="feature-meta">'+esc(p.groups.includes('games')?'':p.kind)+'</p><h2>'+esc(p.name)+'</h2><p class="feature-description">'+esc(p.summary)+'</p><div class="feature-bottom"><div class="feature-offer"><span>'+esc(status(p))+'</span><strong>'+esc(money(p))+'</strong></div><a href="'+detail(p)+'" class="button primary">View product</a></div></div></article>';
 const choice=(p,i)=>'<button type="button" class="feature-choice" data-slide-to="'+i+'" aria-controls="feature-'+i+'" aria-pressed="'+(i===0)+'"><span class="choice-image">'+art(p)+'</span><span><strong>'+esc(p.name)+'</strong><small>'+esc(p.groups.includes('games')?'':p.kind)+'</small></span></button>';
 const headers=new Headers(r.headers);headers.set('Cache-Control','no-store');
 return new HTMLRewriter()
 .on('[data-tgw-grid]',{element(e){const group=e.getAttribute('data-tgw-grid');const entries=group==='featured'?featured:group==='all'?c.products:c.products.filter(p=>p.groups.includes(group));e.setInnerContent(entries.length?entries.map(card).join(''):'<p>No products are currently listed.</p>',{html:true})}})
 .on('[data-tgw-hero]',{element(e){if(!hero.length)e.setAttribute('hidden','')}})
 .on('[data-tgw-hero] .feature-stage',{element(e){e.setInnerContent(hero.map(feature).join(''),{html:true})}})
 .on('[data-tgw-hero] .feature-choices',{element(e){e.setInnerContent(hero.map(choice).join(''),{html:true})}})
 .on('[data-tgw-cms]',{element(e){const v=c.cms[e.getAttribute('data-tgw-cms')];if(typeof v==='string'){e.setInnerContent(v);if(v)e.removeAttribute('hidden');else e.setAttribute('hidden','')}}})
 .on('[data-legacy-catalogue]',{element(e){e.remove()}})
 .transform(new Response(r.body,{status:r.status,headers}));
}
