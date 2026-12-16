// Keep old deep links functional, but prevent normal access to hidden/private legacy listings when the preview DB is active.
export async function onRequest(ctx){
 const db=ctx.env.TGW_CATALOGUE_DB;if(!db)return ctx.next();
 const match=new URL(ctx.request.url).pathname.match(/^\/projects\/([a-z0-9-]+)(?:\.html|\/)?$/);
 if(!match)return ctx.next();
 try{
  const row=await db.prepare('SELECT published FROM catalogue WHERE id=1').first();if(!row)return new Response('Catalogue unavailable',{status:503,headers:{'Cache-Control':'no-store'}});
  const p=JSON.parse(row.published).products.find(x=>x.slug===match[1]);
  if(p&&['Private','Hidden'].includes(p.visibility))return new Response('Product unavailable',{status:404,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
  return ctx.next();
 }catch{return new Response('Catalogue unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
}
