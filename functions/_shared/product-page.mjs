import {originalContent} from './product-content.mjs';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=p=>p.pricePence===null?'':p.pricePence===0?'Free':(p.displayPrice||new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(p.pricePence/100));
const section=(title,value)=>value?'<section class="content-section reading-width"><h2>'+title+'</h2><p style="white-space:pre-wrap">'+esc(value)+'</p></section>':'';
export function productPage(p){
 const available=['Released','Early Access'].includes(p.release)&&!['Cancelled','On Hold'].includes(p.development);
 const paid=p.availability==='Paid purchase'&&available;
 const original=originalContent[p.slug];
 const media=original?.media||(p.art?'<img class="game-media" src="'+esc(p.art)+'" alt="'+esc(p.name)+'">':'');
 const native=paid?'<div data-purchase-slug="'+esc(p.slug)+'" data-price="'+p.pricePence+'"><button class="button primary" disabled>Checking availability…</button><p data-purchase-message role="status"></p></div>':'';
 // Platform actions are not product information or alternative storefronts.
 const action=p.availability==='External listing'&&available?({
 'trapdoor':'<a class="button primary" href="https://discord.com/oauth2/authorize?client_id=1556682660116435084">Add to Discord</a>',
 'the-ninth-life':'<a class="button primary" href="https://the-ninth-life-three.vercel.app">Visit venue</a>',
 'statepulse-rp':'<a class="button primary" href="https://discord.gg/jWqy4XeeCW">Community &amp; server access</a>'
 }[p.slug]||''):'';
 const price=money(p);
 return '<nav class="market-crumbs" aria-label="Breadcrumb"><ol><li><a href="/store/">Store</a></li><li aria-current="page">'+esc(p.name)+'</li></ol></nav><div class="article-header"><p class="market-kicker">'+esc(p.kind)+'</p><h1>'+esc(p.name)+'</h1></div><div class="tgw-product-layout"><div class="tgw-product-visual">'+media+'</div><aside class="market-panel tgw-product-info"><p>'+esc(p.summary)+'</p><div class="product-flags">'+esc(p.release)+(p.development!=='Not specified'?' · '+esc(p.development):'')+'</div>'+ (price?'<h2 class="tgw-product-price">'+esc(price)+'</h2>':'')+native+action+(!native&&!action?'<p>'+esc(p.release==='Coming Soon'?'Coming soon':p.availability==='Free claim'?'Claiming is not yet available':p.availability==='Temporarily unavailable'?'Temporarily unavailable':p.release==='Discontinued'?'Discontinued':'Not currently available for purchase')+'</p>':'')+(p.plannedDate?'<p>Planned release: '+esc(p.plannedDate)+'</p>':'')+(p.actualDate?'<p>Released: '+esc(p.actualDate)+'</p>':'')+'<a href="/support">Product support</a></aside></div>'+section('About',p.description)+(original?.sections||'')+section('System requirements',p.requirements)+section('Updates and patch notes',p.patchNotes);
}
