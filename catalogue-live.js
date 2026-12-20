// Progressive public catalogue. The legacy launcher feed is intentionally not modified.
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const price=p=>p.pricePence===null?'':p.pricePence===0?'Free':(p.displayPrice||new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(p.pricePence/100));
const stage=p=>p.release!=='Unannounced'?p.release:p.development!=='Not specified'?p.development:p.legacyStatus;
const slugUrl=p=>p.url;
function card(p){
 const article=el('article',undefined,'market-card');article.dataset.entry='';article.dataset.name=p.name;article.dataset.groups=p.groups.join(' ');article.dataset.price=p.pricePence===null?'':p.pricePence/100;article.dataset.search=[p.name,p.summary,p.kind,stage(p),price(p),...p.groups].join(' ');
 const a=el('a',undefined,'card-link');a.href=slugUrl(p);const media=el('div',undefined,'card-media');if(p.art){const img=el('img');img.src=p.art;img.alt='';img.loading='lazy';media.append(img)}else{media.append(el('div',p.name,'type-art'))};
 const body=el('div',undefined,'card-body'),meta=el('div',undefined,'card-meta');meta.append(el('span',p.groups.includes('games')?'':p.kind),el('span',stage(p)));body.append(meta,el('h3',p.name),el('p',p.summary));const end=el('div',undefined,'card-end');end.append(el('strong',price(p),'card-price'),el('span','→','card-arrow'));body.append(end);a.append(media,body);article.append(a);return article;
}
function feature(p,i){
 const slide=el('article',undefined,'feature-slide');slide.dataset.slide='';slide.id='feature-'+i;slide.hidden=i!==0;
 const art=el('div',undefined,'feature-art');if(p.art){const img=el('img');img.src=p.art;img.alt=p.name;img.decoding='async';if(i>0)img.loading='lazy';art.append(img)}else art.append(el('div',p.name,'type-art'));
 const copy=el('div',undefined,'feature-copy');copy.append(el('p',p.groups.includes('games')?'':p.kind,'feature-meta'),el('h2',p.name),el('p',p.summary,'feature-description'));
 const bottom=el('div',undefined,'feature-bottom'),offer=el('div',undefined,'feature-offer');offer.append(el('span',stage(p)),el('strong',price(p)));const link=el('a','View product','button primary');link.href=slugUrl(p);bottom.append(offer,link);copy.append(bottom);slide.append(art,copy);return slide;
}
function featureChoice(p,i){
 const b=el('button',undefined,'feature-choice');b.type='button';b.dataset.slideTo=i;b.setAttribute('aria-controls','feature-'+i);b.setAttribute('aria-pressed',String(i===0));
 const thumb=el('span',undefined,'choice-image');if(p.art){const img=el('img');img.src=p.art;img.alt='';img.loading='lazy';thumb.append(img)}else thumb.append(el('span',p.name,'type-art'));
 const copy=el('span');copy.append(el('strong',p.name),el('small',p.groups.includes('games')?'':p.kind));b.append(thumb,copy);return b;
}
async function load(){
 const r=await fetch('/api/catalogue',{cache:'no-store'});if(!r.ok)throw Error('Catalogue unavailable');return r.json();
}
try {
 const c=await load();const {products,cms}=c;
 for(const node of document.querySelectorAll('[data-tgw-cms]')){const v=cms[node.dataset.tgwCms];node.textContent=v||'';node.hidden=!v}
 const hero=document.querySelector('[data-tgw-hero]');if(hero){const selected=cms.featured.map(id=>products.find(p=>p.slug===id)).filter(Boolean);const items=(selected.length?selected:products.slice(0,3)).slice(0,5);hero.hidden=!items.length;hero.querySelector('.feature-stage').replaceChildren(...items.map(feature));hero.querySelector('.feature-choices').replaceChildren(...items.map(featureChoice));document.dispatchEvent(new Event('tgw-hero-updated'));}
 const grids=document.querySelectorAll('[data-tgw-grid]');
 for(const g of grids){const key=g.dataset.tgwGrid;const items=key==='featured'?cms.featured.map(s=>products.find(x=>x.slug===s)).filter(Boolean):products.filter(p=>key==='all'||p.groups.includes(key));g.replaceChildren(...items.map(card));if(!items.length)g.append(el('p','No products are currently listed.')); }
 document.dispatchEvent(new Event('tgw-catalogue-updated'));
 // When a D1 catalogue is active, remove the static homepage carousel and sections rather than showing stale unpublished items.
 for(const section of document.querySelectorAll('[data-legacy-catalogue]'))section.hidden=true;
} catch {
 const target=document.querySelector('[data-tgw-product]');if(target){target.replaceChildren(el('h1','Catalogue unavailable'),el('p','Please return to the storefront and try again.'))}
}
