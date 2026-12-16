import {productUrl} from '../_shared/product-routes.mjs';
import {publicCatalogue} from '../_shared/policy.mjs';
import {response} from '../_shared/auth.mjs';
export async function onRequestGet({env}){
 try{
  if(!env.TGW_CATALOGUE_DB)return response({error:'Catalogue unavailable'},503);
  const row=await env.TGW_CATALOGUE_DB.prepare('SELECT published,published_revision FROM catalogue WHERE id=1').first();
  if(!row)return response({error:'Catalogue not seeded'},503);
  const c=publicCatalogue(JSON.parse(row.published));return response({revision:row.published_revision,...c,products:c.products.map(p=>({...p,url:productUrl(p.slug)}))});
 }catch{return response({error:'Catalogue unavailable'},503)}
}
