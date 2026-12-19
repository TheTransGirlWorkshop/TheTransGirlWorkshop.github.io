import {staffTag} from '/assets/staff-identity.mjs';
export const $=id=>document.getElementById(id);
export const jpeg=v=>typeof v==='string'&&v.length<=120000&&/^[A-Za-z0-9+/]+={0,2}$/.test(v)?'data:image/jpeg;base64,'+v:null;
export function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
export function badge(role){return staffTag(role)||document.createDocumentFragment()}
export function card(p){const a=el('a',null,'community-card');a.href='/community/profile/?id='+encodeURIComponent(p.id);const i=el('img');i.src=jpeg(p.avatar_image)||'/assets/tgw-mark.webp';i.alt='';const t=el('div');const name=el('strong',p.name);name.append(badge(p.role));t.append(name);if(p.shared)t.append(el('small',`${p.shared} shared played games`));if(p.status)t.append(el('small',p.status));a.append(i,t);return a}
export function section(parent,title,items,render,empty='Nothing to show yet.'){const s=el('section',null,'account-library');s.append(el('h2',title));const g=el('div',null,'community-grid');if(items===null)g.append(el('p','Private'));else if(!Array.isArray(items)||!items.length)g.append(el('p',empty));else for(const item of items)g.append(render(item));s.append(g);parent.append(s)}
export async function get(q=''){const r=await fetch('/api/workshop-account'+q,{cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}
