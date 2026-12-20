import {requestEnvironment} from './request-environment.mjs';
const regions={AU:'AUD',US:'USD',CA:'CAD',NZ:'NZD',JP:'JPY',AT:'EUR',BE:'EUR',BG:'EUR',HR:'EUR',CY:'EUR',EE:'EUR',FI:'EUR',FR:'EUR',DE:'EUR',GR:'EUR',IE:'EUR',IT:'EUR',LV:'EUR',LT:'EUR',LU:'EUR',MT:'EUR',NL:'EUR',PT:'EUR',SK:'EUR',SI:'EUR',ES:'EUR'};
export function currency(request){return regions[request.cf?.country]||'GBP';}
export function service(env){const url=env.TGW_PRICING_API||'https://tgw-nexus.tiesrcool.workers.dev';if(!['https://tgw-nexus.tiesrcool.workers.dev','https://tgw-nexus-staging.tiesrcool.workers.dev'].includes(url))throw Error('Invalid pricing service');return url;}
export function gameFor(products,slug){return products.find(g=>g.key===(slug==='obscura-index'?'obscura-vault-zero':slug));}
export function matches(p,g){return !!g&&g.currency?.toLowerCase()==='gbp'&&(g.basePricePence??g.pricePence)===p.pricePence;}
// Nexus is authoritative for games; the website CMS remains authoritative for other products.
export function mergeGames(products,games,base){
 if(!Array.isArray(games))throw Error('Invalid Nexus catalogue');
 const result=products.filter(p=>!p.groups.includes('games'));
 const seen=new Set(result.map(p=>p.slug));
 for(const g of games){
  if(!g||g.listed!==true||typeof g.key!=='string'||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(g.key)||typeof g.title!=='string'||!g.title.trim())continue;
  const slug=g.key==='obscura-vault-zero'?'obscura-index':g.key;
  if(seen.has(slug))continue;seen.add(slug);
  const old=products.find(p=>p.slug===slug);
  const amount=g.basePricePence??g.pricePence;
  const pricePence=Number.isInteger(amount)&&amount>=0?amount:null;
  const id=g.coverMediaId||g.heroMediaId;
  const art=typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)?'/api/game-art/'+id+(slug==='obscura-index'?'?fallback=obscura':''):old?.art||'';
  const released=g.released===true;
  result.push({slug,name:g.title,summary:g.description||'',description:g.fullDescription||g.description||'',kind:[g.platform||'Windows PC',g.genre].filter(Boolean).join(' · '),platform:g.platform||'Windows PC',genres:[...new Set(String(g.genre||'').split(/[,;|]/).map(x=>x.trim()).filter(x=>x&&!/^(solo|single[- ]?player|multi[- ]?player|co[- ]?op)$/i.test(x)))],playerModes:[...new Set([...(Array.isArray(g.playerModes)?g.playerModes:[]),...String(g.genre||'').split(/[,;|]/).map(x=>x.trim()).filter(x=>/^(solo|single[- ]?player|multi[- ]?player|co[- ]?op)$/i.test(x))].map(x=>/^solo$|^single[- ]?player$/i.test(x)?'Single-player':/^multi[- ]?player$/i.test(x)?'Multiplayer':/^co[- ]?op$/i.test(x)?'Co-op':x))],developer:g.developer||'',publisher:g.publisher||'',developerContactUrl:g.developerContactUrl||'',version:g.version||'',releaseLabel:g.releaseLabel||'',minimumRequirements:g.minimumRequirements||'',recommendedRequirements:g.recommendedRequirements||'',requirements:[g.minimumRequirements,g.recommendedRequirements].filter(Boolean).join('\n\n'),patchNotes:'',groups:['games'],development:'Not specified',release:released?'Released':'Coming Soon',visibility:'Public',availability:released&&g.salesEnabled===true&&pricePence>0?'Paid purchase':'Not available',plannedDate:!released&&typeof g.releaseAt==='string'?g.releaseAt.slice(0,10):'',actualDate:released&&typeof g.releaseAt==='string'?g.releaseAt.slice(0,10):'',art,externalUrl:'',legacyStatus:'',category:old?.category||'game',pricePence,displayPrice:typeof g.price==='string'?g.price:undefined,displayCurrency:g.displayCurrency});
 }
 return result;
}
export async function localise(products,request,env){
 if(!request)return products;
 env=requestEnvironment(request,env);
 try{const base=service(env),headers={Accept:'application/json'};if(base.includes('-staging.')&&env.TGW_STAGING_TOKEN)headers['X-TGW-Staging']=env.TGW_STAGING_TOKEN;
 const r=await fetch(base+'/catalogue?currency='+currency(request),{headers,signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Catalogue unavailable');return mergeGames(products,await r.json(),base);
 }catch{return products.filter(p=>!p.groups.includes('games'));}
}
