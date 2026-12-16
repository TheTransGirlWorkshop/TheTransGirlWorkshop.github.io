(async()=>{
 const panel=document.querySelector('[data-purchase-slug]');if(!panel)return;
 const button=panel.querySelector('button'),message=panel.querySelector('[data-purchase-message]'),slug=panel.dataset.purchaseSlug;
 try{
 const r=await fetch('/api/purchase?slug='+encodeURIComponent(slug),{cache:'no-store'}),q=await r.json();
 if(q.owned){button.textContent='View your library';button.disabled=false;button.onclick=()=>location.assign('/account/');return}
 if(!r.ok||!q.available||q.pricePence!==Number(panel.dataset.price)){button.textContent='Purchase unavailable';message.textContent=q.error||'The price has changed. Refresh the page.';return}
 button.textContent='Buy now · '+new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(q.pricePence/100);button.disabled=false;
 button.onclick=async()=>{
 if(!q.signedIn){location.assign('/account/?return=product&slug='+encodeURIComponent(slug));return}
 button.disabled=true;message.textContent='Opening secure checkout…';
 try{const r=await fetch('/api/purchase',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,pricePence:q.pricePence,offer:q.offer})});const d=await r.json();if(!r.ok)throw Error(d.error);location.assign(d.url)}catch(e){message.textContent=e.message||'Checkout unavailable.';button.disabled=false}
 };
 }catch{button.textContent='Purchase unavailable';message.textContent='Please try again shortly.'}
})();
