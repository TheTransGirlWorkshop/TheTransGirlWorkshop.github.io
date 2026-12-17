export const CAPS = Object.freeze({
  game:3999, premium:4999, dlc:1499, expansion:1999, complete:4999, game_bundle:4999,
  prop:199, material:499, audio:499, ui:499, props:999, animation:1499, character:1999,
  environment:2499, vehicle:2499, gameplay:2999, template:3999, asset_bundle:4999
});
export const groups = ['games','assets','tools','software','servers','launcher','vrc-worlds'];
export const development = ['Not specified','Concept','Pre-production','In Development','Pre-Alpha','Alpha','Beta','On Hold','Cancelled'];
export const release = ['Unannounced','Coming Soon','Early Access','Released','Discontinued'];
export const visibility = ['Private','Unlisted','Public','Hidden'];
export const availability = ['Not available','Free claim','Paid purchase','Temporarily unavailable','External listing'];
const text = (x,max) => typeof x === 'string' && x.length <= max;
const one = (x,allowed) => allowed.includes(x);
const slug = x => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(x);
const date = x => x === '' || (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x);
const safeUrl = x => x==='' || (text(x,1000) && /^https:\/\/[^\s]+$/.test(x) && (()=>{try{const u=new URL(x);return !u.username&&!u.password}catch{return false}})());
const safeArt = x => x==='' || (typeof x==='string' && /^\/assets\/[a-zA-Z0-9_\/-]+\.(webp|png|jpg|jpeg)$/.test(x));
export function validateProduct(p) {
  if(!p || Array.isArray(p) || typeof p!=='object') throw Error('Invalid product');
  if(!slug(p.slug)||!text(p.name,120)||!p.name.trim()||!text(p.summary,1000)||!text(p.description,10000)||!text(p.kind,100)||!text(p.requirements,2000)||!text(p.patchNotes,4000)) throw Error('Invalid product text');
  if(!Array.isArray(p.groups)||!p.groups.length||p.groups.length>5||new Set(p.groups).size!==p.groups.length||!p.groups.every(x=>groups.includes(x))) throw Error('Invalid groups');
  if(!one(p.development,development)||!one(p.release,release)||!one(p.visibility,visibility)||!one(p.availability,availability)) throw Error('Invalid state');
  if(!date(p.plannedDate)||!date(p.actualDate)||!safeArt(p.art)||!safeUrl(p.externalUrl)||!text(p.legacyStatus,100)) throw Error('Invalid date, image path, URL or display status');
  if(p.category !== 'other' && !Object.hasOwn(CAPS,p.category)) throw Error('Invalid category');
  if(p.groups.includes('games') && !['game','premium','dlc','expansion','complete','game_bundle'].includes(p.category)) throw Error('Game category required');
  if(p.groups.includes('assets') && !['prop','material','audio','ui','props','animation','character','environment','vehicle','gameplay','template','asset_bundle'].includes(p.category)) throw Error('Asset category required');
  if(p.pricePence!==null && (!Number.isInteger(p.pricePence)||p.pricePence<0||p.pricePence>(CAPS[p.category]??4999))) throw Error('Price exceeds category cap or invalid amount');
  if(p.availability==='Free claim' && p.pricePence!==0) throw Error('Free claim requires zero price');
  if(p.availability==='Paid purchase' && (!(p.pricePence>0)||!['Released','Early Access'].includes(p.release)||p.visibility!=='Public'||['Cancelled','On Hold'].includes(p.development))) throw Error('Paid purchase requires an eligible published release and positive capped price');
  // Paid marketplace activation is out of scope; no charge, entitlement or installation is issued here.
  const keys=['slug','name','summary','description','kind','requirements','patchNotes','groups','development','release','visibility','availability','plannedDate','actualDate','art','externalUrl','legacyStatus','category','pricePence'];
  return Object.fromEntries(keys.map(k=>[k,p[k]]));
}
export function validateCatalogue(value) {
  if(!value || !Array.isArray(value.products)||value.products.length>200) throw Error('Invalid catalogue');
  const products=value.products.map(validateProduct);
  if(new Set(products.map(p=>p.slug)).size!==products.length) throw Error('Duplicate product slug');
  const cms=value.cms;
  if(!cms || !text(cms.heading,160)||!cms.heading.trim()||!text(cms.tagline,180)||!text(cms.announcement,1500)||!text(cms.news,8000)||!text(cms.maintenance,800)||!Array.isArray(cms.featured)||cms.featured.length>8||new Set(cms.featured).size!==cms.featured.length||!cms.featured.every(s=>products.some(p=>p.slug===s))) throw Error('Invalid website content');
  return {products,cms:{heading:cms.heading,tagline:cms.tagline,announcement:cms.announcement,news:cms.news,maintenance:cms.maintenance,featured:cms.featured}};
}
export function publicCatalogue(value) {
  const products=value.products.filter(p=>p.visibility==='Public').map(p=>
    p.slug==='launcher' && p.art==='/assets/workshop-launcher-preview.webp'
      ? {...p,art:'/assets/nexus-store-0.5.0.webp'} : p);
  return {products,cms:{...value.cms,featured:value.cms.featured.filter(id=>products.some(p=>p.slug===id))}};
}
