import {createWorkshopAuth} from './workshop-auth-sdk.mjs';
const $=id=>document.getElementById(id), endpoint='/api/workshop-account';
const status=$('account-status'), form=$('auth-form'), signed=$('signed-in');
const auth=createWorkshopAuth();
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
 $('auth-heading').textContent=labels[mode];$('auth-submit').textContent=labels[mode];
 $('name-field').hidden=!name;$('auth-name').required=name;$('auth-name').disabled=!name;
 $('password-field').hidden=!password;$('auth-password').required=password;$('auth-password').disabled=!password;$('auth-password').autocomplete=mode==='signin'?'current-password':'new-password';$('auth-password').minLength=mode==='signin'?1:12;
 $('code-field').hidden=!code;$('auth-code').required=code;$('auth-code').disabled=!code;
 $('create-account').hidden=name;$('back-signin').hidden=mode==='signin';$('forgot-password').hidden=mode==='reset'||mode==='reset-code';$('resend-code').hidden=mode!=='verify';
 if(code)$('auth-code').focus();
}
function result(r){if(r?.error)throw Error(r.error.message||'Unable to complete request.');return r?.data}
async function refresh(){
 const p=await request();
 signed.hidden=!p.signedIn;$('account-actions').hidden=p.signedIn;
 if(!p.signedIn){renderMode(location.hash.slice(1)||'signin');message('Sign in or create a Workshop account.');return}
 $('account-name').textContent=p.user.name||p.user.email;$('account-email').textContent=p.user.email;$('admin-link').hidden=!p.admin;
 const returnAdmin=new URLSearchParams(location.search).get('return')==='admin';
 if(returnAdmin&&p.admin){location.replace('/admin/');return}
 const params=new URLSearchParams(location.search),slug=params.get('slug');
 if(params.get('return')==='product'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(slug||'')){location.replace(slug==='obscura-index'?'/projects/obscura-index':'/product/?id='+encodeURIComponent(slug));return}
 message(returnAdmin?'This account does not have owner access.':'You are signed in.');
 const list=$('owned-games');list.replaceChildren();
 try{const library=await request(null,{},'?view=library');
 for(const game of library.games){const item=document.createElement('li');const title=document.createElement('strong');title.textContent=game.title||game.id;item.append(title,document.createTextNode(game.canDownload?' — Ready to install in Nexus':' — Not yet available to download'));list.append(item)}
 if(!library.games.length){const li=document.createElement('li');li.textContent=p.games.length?'Open Nexus to view all your entitlements.':'No games in your library yet.';list.append(li)}
 }catch(e){const li=document.createElement('li');li.textContent=e.message;list.append(li)}
}
function change(next,text){renderMode(next);history.replaceState(null,'','#'+next);if(text)message(text)}
form.addEventListener('submit',async e=>{
 e.preventDefault();const submit=$('auth-submit');submit.disabled=true;message('Connecting…');
 const email=$('auth-email').value.trim(),password=$('auth-password').value,otp=$('auth-code').value.trim(),name=$('auth-name').value.trim();
 try{
  if(mode==='signup'){result(await auth.signUp.email({email,password,name}));$('auth-password').value='';change('verify','Enter the verification code sent to your email.');result(await auth.emailOtp.sendVerificationOtp({email,type:'email-verification'}));}
  else if(mode==='verify'){result(await auth.emailOtp.verifyEmail({email,otp}));$('auth-code').value='';change('signin','Email verified. Sign in to continue.');}
  else if(mode==='reset'){result(await auth.emailOtp.requestPasswordReset({email}));change('reset-code','If the account exists, a reset code has been sent.');}
  else if(mode==='reset-code'){result(await auth.emailOtp.resetPassword({email,otp,password}));$('auth-password').value='';$('auth-code').value='';change('signin','Password updated. Sign in to continue.');}
  else {
   const data=result(await auth.signIn.email({email,password}));$('auth-password').value='';
   if(data?.user?.emailVerified===false){change('verify','Verify your email before signing in.');return}
   let token=data?.session?.token||data?.token;
   try{const issued=await auth.token();if(issued?.data?.token)token=issued.data.token}catch{}
   if(typeof token!=='string'||token.split('.').length!==3){const session=await auth.getSession();token=session?.data?.session?.token;}
   if(typeof token!=='string'||token.split('.').length!==3)throw Error('Unable to establish your session. Please try again.');
   message('Identity confirmed. Connecting to your Workshop library…');
   await request('connect',{identityToken:token});
   await refresh();
  }
 }catch(e){message(e.message||'Unable to complete request. Try again.')}finally{submit.disabled=false}
});
$('resend-code').addEventListener('click',async()=>{try{result(await auth.emailOtp.sendVerificationOtp({email:$('auth-email').value.trim(),type:'email-verification'}));message('Verification code sent.')}catch(e){message(e.message)}});
for(const [id,next] of [['create-account','signup'],['forgot-password','reset'],['back-signin','signin']])$(id).addEventListener('click',e=>{e.preventDefault();$('auth-password').value='';change(next,'');message(next==='signup'?'Create one account for TGW and Nexus.':next==='reset'?'Enter your account email.':'Sign in with your Workshop account.')});
$('sign-out').addEventListener('click',async()=>{try{await request('logout');try{await auth.signOut()}catch{}history.replaceState(null,'',location.pathname);await refresh()}catch(e){message(e.message)}});
$('auth-submit').disabled=false;
refresh().catch(e=>message(e.message));
