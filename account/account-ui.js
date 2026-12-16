const $=id=>document.getElementById(id), endpoint='/api/workshop-account';
const status=$('account-status'), signIn=$('sign-in'), pending=$('account-pending'), signed=$('signed-in');
let generation=0;
async function request(action,view=''){
 const r=await fetch(endpoint+view,{method:action?'POST':'GET',headers:action?{'Content-Type':'application/json'}:{},body:action?JSON.stringify({action}):undefined,cache:'no-store'});
 const d=await r.json();if(!r.ok)throw Error(d.error||'Account service unavailable.');return d;
}
function message(s){status.textContent=s}
async function refresh(){
 const p=await request();
 signed.hidden=!p.signedIn; $('account-actions').hidden=p.signedIn; signIn.hidden=p.signedIn; pending.hidden=true;
 if(!p.signedIn){message('Sign in or create a Workshop account.');return}
 $('account-name').textContent=p.user.name||p.user.email;
 $('account-email').textContent=p.user.email;
 $('admin-link').hidden=!p.admin;
 const returnAdmin=new URLSearchParams(location.search).get('return')==='admin';
 if(returnAdmin&&p.admin){location.replace('/admin/');return}
 message(returnAdmin?'This account does not have owner access.':'You are signed in.');
 const list=$('owned-games');list.replaceChildren();
 try{const library=await request(null,'?view=library');
 for(const game of library.games){const item=document.createElement('li'); const title=document.createElement('strong');title.textContent=game.title||game.id;item.append(title,document.createTextNode(game.canDownload?' — Ready to install in Nexus':' — Not yet available to download'));list.append(item)}
 if(!library.games.length){const li=document.createElement('li');li.textContent=p.games.length?'Open Nexus to view all your entitlements.':'No games in your library yet.';list.append(li)}
 }catch(e){const li=document.createElement('li');li.textContent=e.message;list.append(li)}
}
signIn.addEventListener('click',async()=>{
 const attempt=++generation;signIn.disabled=true;
 try{const d=await request('start');if(attempt!==generation)return;
 $('approval-link').href=d.verificationUrl;$('approval-code').textContent=d.userCode;pending.hidden=false;message('Open the sign-in page in a new tab and approve the matching code.');signIn.hidden=true;
 const deadline=Date.now()+d.expiresIn*1000;
 while(attempt===generation&&Date.now()<deadline){await new Promise(r=>setTimeout(r,4000));if(attempt!==generation)return;let p;try{p=await request('poll')}catch(e){message(e.message);break}if(p.signedIn){await refresh();return}}
 if(attempt===generation){pending.hidden=true;signIn.hidden=false;message('Sign-in ended. Start again to retry.')}
 }catch(e){message(e.message)}finally{signIn.disabled=false}
});
$('cancel-sign-in').addEventListener('click',async()=>{++generation;pending.hidden=true;signIn.hidden=false;signIn.disabled=false;try{await request('cancel');message('Sign-in cancelled.')}catch(e){message(e.message)}});
$('sign-out').addEventListener('click',async()=>{try{await request('logout');await refresh()}catch(e){message(e.message)}});
refresh().catch(e=>message(e.message));
