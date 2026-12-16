// Progressive public catalogue. The legacy launcher feed is intentionally not modified.
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const price=p=>p.pricePence===null?'':p.pricePence===0?'Free':new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(p.pricePence/100);
const stage=p=>p.release!=='Unannounced'?p.release:p.development!=='Not specified'?p.development:p.legacyStatus;
const slugUrl=p=>'/product/?id='+encodeURIComponent(p.slug);
function card(p){
 const article=el('article',undefined,'market-card');article.dataset.entry='';article.dataset.name=p.name;article.dataset.groups=p.groups.join(' ');article.dataset.price=p.pricePence===null?'':p.pricePence/100;article.dataset.search=[p.name,p.summary,p.kind,stage(p),price(p),...p.groups].join(' ');
 const a=el('a',undefined,'card-link');a.href=slugUrl(p);const media=el('div',undefined,'card-media');if(p.art){const img=el('img');img.src=p.art;img.alt='';img.loading='lazy';media.append(img)}else{media.append(el('div',p.name,'type-art'))};
 const body=el('div',undefined,'card-body'),meta=el('div',undefined,'card-meta');meta.append(el('span',p.kind),el('span',stage(p)));body.append(meta,el('h3',p.name),el('p',p.summary));const end=el('div',undefined,'card-end');end.append(el('strong',price(p),'card-price'),el('span','↗','card-arrow'));body.append(end);a.append(media,body);article.append(a);return article;
}
async function load(){
 const r=await fetch('/api/catalogue',{cache:'no-store'});if(!r.ok)throw Error('Catalogue unavailable');return r.json();
}
try {
 const c=await load();const {products,cms}=c;
 for(const node of document.querySelectorAll('[data-tgw-cms]')){const v=cms[node.dataset.tgwCms];node.textContent=v||'';node.hidden=!v}
 const grids=document.querySelectorAll('[data-tgw-grid]');
 for(const g of grids){const key=g.dataset.tgwGrid;const items=key==='featured'?cms.featured.map(s=>products.find(x=>x.slug===s)).filter(Boolean):products.filter(p=>key==='all'||p.groups.includes(key));g.replaceChildren(...items.map(card));if(!items.length)g.append(el('p','No products are currently listed.')); }
 document.dispatchEvent(new Event('tgw-catalogue-updated'));
 const detail=document.querySelector('[data-tgw-product]');
 if(detail){const id=new URLSearchParams(location.search).get('id'),p=products.find(x=>x.slug===id);detail.replaceChildren();
 if(!p){detail.append(el('h1','Product unavailable'),el('p','This title is not currently publicly listed.'));}else{
 document.title=p.name+' | The Trans Girl Workshop';detail.append(el('p',p.kind,'market-kicker'),el('h1',p.name),el('p',[stage(p),p.development!=='Not specified'?p.development:'',price(p)].filter(Boolean).join(' · ')),el('p',p.summary));if(p.art){const img=el('img');img.src=p.art;img.alt=p.name;img.className='game-media';detail.append(img)}
 for(const [title,content] of [['About',p.description],['Requirements',p.requirements],['Patch notes',p.patchNotes],['Planned release',p.plannedDate],['Released',p.actualDate]])if(content)detail.append(el('h2',title),el('p',content));
 detail.append(el('p','Availability: '+p.availability));if(p.externalUrl&&p.availability==='External listing'){const a=el('a','Visit official product page','button primary');a.href=p.externalUrl;detail.append(a)}
 // Retain access to original existing pages; no purchase links are manufactured.
 const legacy=['obscura-index','the-ninth-life','statepulse-rp','trapdoor','edprolight','kawaiineko','launcher'];
 if(legacy.includes(p.slug)){let a=el('a','Original product information','button outline');a.href=p.slug==='launcher'?'/launcher/':'/projects/'+p.slug;detail.append(a)}
 if(p.availability==='Paid purchase'||p.availability==='Free claim')detail.append(el('p','New marketplace checkout and entitlement services are not available in this preview.'));
 }}
 // When a D1 catalogue is active, remove the static homepage carousel and sections rather than showing stale unpublished items.
 for(const section of document.querySelectorAll('[data-legacy-catalogue]'))section.hidden=true;
} catch {
 const target=document.querySelector('[data-tgw-product]');if(target){target.replaceChildren(el('h1','Catalogue unavailable'),el('p','Please return to the storefront and try again.'))}
}
