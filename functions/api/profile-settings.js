import {requestEnvironment} from '../_shared/request-environment.mjs';
import {sessionToken,configuredFetcher,siteOrigin,SERVICE} from '../_shared/workshop-account.mjs';
export async function onRequest({request,env}){
 env=requestEnvironment(request,env);
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(new URL(request.url).origin!==siteOrigin(env)||request.headers.get('Origin')!==siteOrigin(env)||request.headers.get('Sec-Fetch-Site')==='cross-site')return reply({error:'Invalid origin'},403);
 const token=sessionToken(request);if(!token)return reply({error:'Sign in first'},401);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'JSON required'},415);
 try{const raw=await request.text();if(raw.length>8192)return reply({error:'Request too large'},413);const b=JSON.parse(raw);if(!['read','save'].includes(b.action))return reply({error:'Invalid action'},400);
 const call=async(route,body)=>{const r=await configuredFetcher(env)(SERVICE+'/social/'+route,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'manual'});if(!r.ok)throw Error('Nexus request failed ('+r.status+')');return r.json()};
 const current=await call('profile-settings',{});if(b.action==='read')return reply(current);
 const p=b.profile;if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||typeof p.bio!=='string'||p.bio.length>240||typeof p.status_text!=='string'||p.status_text.length>100||!['online','away','dnd','invisible'].includes(p.status)||!['discoverable','share_presence','share_game'].every(k=>typeof p[k]==='boolean'))return reply({error:'Invalid profile fields'},400);
 const map={profile_visibility:'visibility',library_visibility:'libraryVisibility',friends_visibility:'friendsVisibility',activity_visibility:'activityVisibility',achievements_visibility:'achievementsVisibility',playtime_visibility:'playtimeVisibility',recent_visibility:'recentVisibility'};const update={displayName:p.name,bio:p.bio,status:p.status,statusText:p.status_text,avatar:current.avatar,discoverable:p.discoverable,sharePresence:p.share_presence,shareGame:p.share_game};for(const [k,v] of Object.entries(map)){if(!['everyone','friends','private'].includes(p[k]))return reply({error:'Invalid privacy setting'},400);update[v]=p[k];}await call('profile',update);return reply(await call('profile-settings',{}));
 }catch(e){return reply({error:e.message?.startsWith('Nexus request failed')?e.message:'Unable to process profile settings'},502)}
}
