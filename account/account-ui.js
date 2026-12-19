import {setStaffTag} from '/assets/staff-identity.mjs';

const $=id=>document.getElementById(id), endpoint='/api/workshop-account';
const status=$('account-status'), form=$('auth-form'), signed=$('signed-in');

let mode='signin';
const labels={signin:'Sign in',signup:'Create account',verify:'Verify email',reset:'Send reset code','reset-code':'Save new password'};
function message(text){status.textContent=text}
async function request(action,extra={},view=''){
 const r=await fetch(endpoint+view,{method:action?'POST':'GET',headers:action?{'Content-Type':'application/json'}:{},body:action?JSON.stringify({action,...extra}):undefined,cache:'no-store'});
 const d=await r.json();if(!r.ok)throw Error(d.error||'Account service unavailable.');return d;
}
function renderMode(next){
 mode=Object.hasOwn(labels,next)?next:'signin';
 const name=mode==='signup',password=['signin','signup','reset-code'].includes(mode),code=['verify','reset-code'].includes(mode);
 $('auth-password').type='password';$('toggle-password').textContent='Show';$('toggle-password').setAttribute('aria-pressed','false');$('auth-heading').textContent=labels[mode];$('auth-submit').textContent=labels[mode];
 $('name-field').hidden=!name;$('auth-name').required=name;$('auth-name').disabled=!name;
 $('password-field').hidden=!password;$('auth-password').required=password;$('auth-password').disabled=!password;$('auth-password').autocomplete=mode==='signin'?'current-password':'new-password';$('auth-password').minLength=mode==='signin'?1:12;
 $('code-field').hidden=!code;$('auth-code').required=code;$('auth-code').disabled=!code;
 $('create-account').hidden=name;$('back-signin').hidden=mode==='signin';$('forgot-password').hidden=mode==='reset'||mode==='reset-code';$('resend-code').hidden=mode!=='verify';
 if(code)$('auth-code').focus();
}
function result(r){if(r?.error)throw Error(r.error.message||'Unable to complete request.');return r?.data}
async function refresh(){
 const p=await request();
 $('profile-avatar').src='/assets/tgw-mark.webp';$('profile-banner').style.backgroundImage='';$('profile-joined').textContent='';$('profile-bio').textContent='';signed.hidden=!p.signedIn;$('account-actions').hidden=p.signedIn;
 if(!p.signedIn){renderMode(location.hash.slice(1)||'signin');message('Sign in or create a Workshop account.');return}
 $('account-name').textContent=p.user.name||p.user.email; renderRole(p.role);$('account-email').textContent=p.user.email;$('admin-link').hidden=!p.admin;
 const returnAdmin=new URLSearchParams(location.search).get('return')==='admin';
 if(returnAdmin&&p.admin){location.replace('/admin/');return}
 const params=new URLSearchParams(location.search),slug=params.get('slug');
 if(params.get('return')==='product'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(slug||'')){location.replace(slug==='obscura-index'?'/projects/obscura-index':'/product/?id='+encodeURIComponent(slug));return}
 try{const profile=await request(null,{},'?view=profile');if(profile.name)$('account-name').textContent=profile.name;renderRole(profile.role||p.role);const jpeg=v=>typeof v==='string'&&/^[A-Za-z0-9+/]+={0,2}$/.test(v)&&v.length<=120000?'data:image/jpeg;base64,'+v:null;const avatar=jpeg(profile.avatar_image),banner=jpeg(profile.banner_image);if(avatar)$('profile-avatar').src=avatar;if(banner)$('profile-banner').style.backgroundImage=`url(${banner})`;if(profile.joined&&!Number.isNaN(Date.parse(profile.joined)))$('profile-joined').textContent='Member since '+new Date(profile.joined).toLocaleDateString('en-GB',{month:'long',year:'numeric'});$('profile-bio').textContent=profile.bio||'';}catch{}
 message(returnAdmin?'This account does not have owner access.':'You are signed in.');
 const staff=$('staff-link');staff.hidden=!['Administrator','Moderator','Support'].includes(p.role)||p.admin;
 const list=$('owned-games');list.replaceChildren();
 try{const library=await request(null,{},'?view=library');
 $('library-count').textContent=`(${library.games.length})`;
 for(const game of library.games){const item=document.createElement('li');item.className='account-game';const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=game.id==='obscura-vault-zero'?'/assets/obscura-cover.webp':'/assets/tgw-mark.webp';const details=document.createElement('div'),title=document.createElement('strong'),availability=document.createElement('small');title.textContent=game.title||game.id;availability.textContent=game.canDownload?'Ready to install in Nexus':'Not yet available to download';details.append(title,availability);item.append(img,details);list.append(item)}
 if(!library.games.length){const li=document.createElement('li');li.className='account-empty';li.textContent=p.games.length?'Open Nexus to view all your entitlements.':'No games in your library yet.';list.append(li)}
 }catch(e){const li=document.createElement('li');li.textContent=e.message;list.append(li)}
}
function change(next,text){renderMode(next);history.replaceState(null,'','#'+next);if(text)message(text)}
form.addEventListener('submit',async e=>{
 e.preventDefault();const submit=$('auth-submit');submit.disabled=true;message('Connecting…');
 const email=$('auth-email').value.trim(),password=$('auth-password').value,otp=$('auth-code').value.trim(),name=$('auth-name').value.trim();
 try{
  if(mode==='signup'){await request('register',{email,password,name});$('auth-password').value='';change('verify','If registration is available, a verification code has been sent.');}
  else if(mode==='verify'){await request('verify',{email,otp});$('auth-code').value='';change('signin','Email verified. Sign in to continue.');}
  else if(mode==='reset'){await request('request-reset',{email});change('reset-code','If the account exists, a reset code has been sent.');}
  else if(mode==='reset-code'){await request('reset-password',{email,otp,password});$('auth-password').value='';$('auth-code').value='';change('signin','Password updated. Sign in to continue.');}
  else {await request('login',{email,password});$('auth-password').value='';await refresh();}
 }catch(e){message(e.message||'Unable to complete request. Try again.')}finally{submit.disabled=false}
});
$('resend-code').addEventListener('click',async()=>{try{await request('send-verification',{email:$('auth-email').value.trim()});message('Verification code sent.')}catch(e){message(e.message)}});
for(const [id,next] of [['create-account','signup'],['forgot-password','reset'],['back-signin','signin']])$(id).addEventListener('click',e=>{e.preventDefault();$('auth-password').value='';change(next,'');message(next==='signup'?'Create one account for TGW and Nexus.':next==='reset'?'Enter your account email.':'Sign in with your Workshop account.')});
$('sign-out').addEventListener('click',async()=>{try{await request('logout');history.replaceState(null,'',location.pathname);await refresh()}catch(e){message(e.message)}});
$('auth-submit').disabled=false;
$('toggle-password').addEventListener('click',()=>{const field=$('auth-password'),show=field.type==='password';field.type=show?'text':'password';$('toggle-password').textContent=show?'Hide':'Show';$('toggle-password').setAttribute('aria-label',show?'Hide password':'Show password');$('toggle-password').setAttribute('aria-pressed',String(show));});
$('security-reset').addEventListener('click',async()=>{const email=$('account-email').textContent;try{await request('logout');await refresh();$('auth-email').value=email;change('reset','Request a password reset code.');}catch(e){message(e.message)}});
refresh().catch(e=>{ $('account-actions').hidden=false;message(e.message); });

function renderRole(role){setStaffTag($('account-name'),role);}
