import {verifyAdmin,sameOrigin,response} from '../../_shared/auth.mjs';
import {validateCatalogue,validateProduct} from '../../_shared/policy.mjs';
export async function onRequest({request,env,params}){
 let actor;
 try{actor=await verifyAdmin(request,env)}catch{return response({error:'Administrator authentication required'},403)}
 const db=env.TGW_CATALOGUE_DB;
 const action=(params.path||[]).join('/');
 if(action==='session'&&request.method==='GET')return response({actor});
 if(!db)return response({error:'Catalogue database is not configured'},503);
 try{
  if(request.method==='GET'&&action==='catalogue'){
   const row=await db.prepare('SELECT draft,published,revision,published_revision FROM catalogue WHERE id=1').first();
   return row?response({...row,draft:JSON.parse(row.draft),published:JSON.parse(row.published)}):response({error:'Catalogue not seeded'},503)
  }
  if(request.method==='GET'&&action==='audit'){
   const rows=await db.prepare('SELECT revision,actor,action,reason,changed_at FROM catalogue_audit ORDER BY revision DESC LIMIT 100').all();
   return response({events:rows.results});
  }
  if(request.method==='GET'&&action==='sales'){
   return response({available:false,reason:'Existing payment service and ledger must be audited and connected before verified revenue reporting. No synthetic data.'});
  }
  if(request.method!=='POST'||!['save','publish','revert','quick','publish-product'].includes(action))return response({error:'Unknown operation'},404);
  if(!sameOrigin(request)||!request.headers.get('Content-Type')?.startsWith('application/json'))return response({error:'Same-origin JSON required'},403);
  const body=await request.text();
  if(body.length>1000000)return response({error:'Request too large'},413);
  let input;
  try{input=JSON.parse(body)}catch{return response({error:'Invalid JSON'},400)}
  if(!Number.isInteger(input.revision)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>300)return response({error:'Revision and reason required'},400);
  const row=await db.prepare('SELECT draft,published,revision,published_revision FROM catalogue WHERE id=1').first();
  if(!row)return response({error:'Catalogue not seeded'},503);
  if(row.revision!==input.revision)return response({error:'Revision changed; reload before saving'},409);
  let draft=row.draft, pub=row.published, pubRev=row.published_revision;
  let auditAction=action;
  if(action==='publish-product'){
   if(input.confirm!==true||typeof input.slug!=='string'||!input.value||input.value.slug!==input.slug)return response({error:'Confirmed product and stable identifier required'},400);
   try{
    const checked=validateProduct(input.value),live=JSON.parse(pub),working=JSON.parse(draft);
    const replace=c=>{const i=c.products.findIndex(p=>p.slug===checked.slug);if(i<0)c.products.push(checked);else c.products[i]=checked;if(checked.visibility!=='Public')c.cms.featured=c.cms.featured.filter(id=>id!==checked.slug);return JSON.stringify(validateCatalogue(c));};
    // Save and publish only this product. Other staged products and CMS changes remain private.
    draft=replace(working);pub=replace(live);
   }catch(e){return response({error:e.message},400)}
   pubRev=row.revision+1;auditAction='publish';
  }else if(action==='quick'){
   if(input.confirm!==true||!['hide','show','released','discontinue'].includes(input.operation)||typeof input.slug!=='string')return response({error:'Valid confirmed product action required'},400);
   const live=JSON.parse(pub),working=JSON.parse(draft);
   if(!live.products.some(p=>p.slug===input.slug))return response({error:'Publish this product before using live controls'},404);
   function change(c){
    const p=c.products.find(x=>x.slug===input.slug);if(!p)throw Error('Product missing');
    if(input.operation==='hide'){p.visibility='Hidden';if(['Paid purchase','Free claim'].includes(p.availability))p.availability='Temporarily unavailable';}
    if(input.operation==='show')p.visibility='Public';
    if(input.operation==='released'){p.release='Released';if(input.actualDate!==undefined)p.actualDate=input.actualDate;}
    if(input.operation==='discontinue'){p.release='Discontinued';p.visibility='Hidden';p.availability='Not available';}
    if(p.visibility!=='Public')c.cms.featured=c.cms.featured.filter(id=>id!==p.slug);
    return JSON.stringify(validateCatalogue(c));
   }
   try{pub=change(live);draft=change(working)}catch(e){return response({error:e.message},400)}
   pubRev=row.revision+1;auditAction='publish';
  } else if(action==='save'){
   try{const checked=validateCatalogue(input.value); for(const old of JSON.parse(row.published).products){if(!checked.products.some(p=>p.slug===old.slug))throw Error('Published product identifiers cannot be removed; archive using visibility');} draft=JSON.stringify(checked)}catch(e){return response({error:e.message},400)}
  } else if(action==='publish'){
   if(input.confirm!==true)return response({error:'Publication confirmation required'},400);
   try{pub=JSON.stringify(validateCatalogue(JSON.parse(draft)))}catch(e){return response({error:e.message},400)}
   pubRev=row.revision+1;
  } else {
   if(input.confirm!==true||!Number.isInteger(input.targetRevision))return response({error:'Revert confirmation and revision required'},400);
   const rev=await db.prepare('SELECT after_published FROM catalogue_audit WHERE revision=? AND action IN (\'publish\',\'revert\')').bind(input.targetRevision).first();
   if(!rev)return response({error:'Published revision not found'},404);
   try{draft=pub=JSON.stringify(validateCatalogue(JSON.parse(rev.after_published)))}catch(e){return response({error:e.message},400)}
   pubRev=row.revision+1;
  }
  const result=await db.prepare('UPDATE catalogue SET draft=?,published=?,revision=revision+1,published_revision=?,actor=?,action=?,reason=?,changed_at=CURRENT_TIMESTAMP WHERE id=1 AND revision=?').bind(draft,pub,pubRev,actor.id,auditAction,input.reason,input.revision).run();
  return result.meta.changes===1?response({revision:row.revision+1,published_revision:pubRev}):response({error:'Revision conflict'},409)
 }catch(e){console.error('Admin operation failed',action);return response({error:'Operation unavailable'},503)}
}
