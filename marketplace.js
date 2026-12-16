const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const matchesQuery = (text, query) => {
  const content = text.toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(term => content.includes(term));
};

// Accessible dropdown navigation; no wrapping row of category tabs.
const menus=[...document.querySelectorAll('.nav-menu')];
for(const menu of menus)menu.addEventListener('toggle',()=>{if(menu.open)for(const other of menus)if(other!==menu)other.open=false});
document.addEventListener('click',e=>{for(const menu of menus)if(!menu.contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const menu of menus)if(menu.open){menu.open=false;menu.querySelector('summary').focus()}});

function initCarousel(){
 const carousel=document.querySelector('[data-carousel]');if(!carousel)return;
 const slides=[...carousel.querySelectorAll('[data-slide]')],choices=[...carousel.querySelectorAll('[data-slide-to]')];
 const rail=carousel.querySelector('.feature-rail');if(!slides.length||!rail)return;
 let current=0;
 const choose=i=>{current=(i+slides.length)%slides.length;slides.forEach((slide,n)=>{slide.hidden=n!==current;choices[n]?.setAttribute('aria-pressed',String(n===current))})};
 rail.hidden=slides.length<2;
 choices.forEach((button,i)=>button.onclick=()=>choose(i));
 const prev=rail.querySelector('[data-prev]'),next=rail.querySelector('[data-next]');
 if(prev)prev.onclick=()=>choose(current-1);if(next)next.onclick=()=>choose(current+1);
 choose(0);
}
initCarousel();
document.addEventListener('tgw-hero-updated',initCarousel);

const catalogue = document.querySelector('[data-catalogue]');
if (catalogue) {
  const search = catalogue.querySelector('[data-filter-search]');
  const group = catalogue.querySelector('[data-filter-group]');
  const sort = catalogue.querySelector('[data-sort]');
  const cardGrid = catalogue.querySelector('[data-cards]');
  const cards = () => [...cardGrid.querySelectorAll("[data-entry]")];
  const status = catalogue.querySelector('[data-results]');
  const empty = catalogue.querySelector('[data-empty]');
  const sorters = {
    'name-asc': (a, b) => a.dataset.name.localeCompare(b.dataset.name),
    'name-desc': (a, b) => b.dataset.name.localeCompare(a.dataset.name),
    'price-asc': (a, b) => comparePrices(a, b, 1),
    'price-desc': (a, b) => comparePrices(a, b, -1),
  };

  function comparePrices(a, b, direction) {
    if (a.dataset.price === '') return b.dataset.price === '' ? 0 : 1;
    if (b.dataset.price === '') return -1;
    return (Number(a.dataset.price) - Number(b.dataset.price)) * direction;
  }
  function filter() {
    let count = 0;
    for (const card of cards()) {
      const correctGroup = !group.value || card.dataset.groups.split(' ').includes(group.value);
      card.hidden = !correctGroup || !matchesQuery(card.dataset.search, search.value);
      if (!card.hidden) count++;
    }
    status.textContent = count === 1 ? '1 product' : count + ' products';
    empty.hidden = count > 0;
  }
  function reorder() {
    const order = cards();
    if (sorters[sort.value]) order.sort(sorters[sort.value]);
    cardGrid.append(...order);
  }
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  const category = params.get('category');
  if ([...group.options].some(option => option.value === category)) group.value = category;
  catalogue.querySelector('.catalogue-controls').hidden = false;
  search.addEventListener('input', filter);
  group.addEventListener('change', filter);
  sort.addEventListener('change', reorder);
  catalogue.querySelector('[data-reset]').addEventListener('click', () => {
    search.value = '';
    group.value = '';
    sort.value = 'featured';
    filter();
    reorder();
    search.focus();
  });
  document.addEventListener('tgw-catalogue-updated', () => { reorder(); filter(); });
  filter();
}

const dialog = document.querySelector('.search-dialog');
if (dialog && dialog.showModal) {
  const query = dialog.querySelector('input');
  const suggestions = dialog.querySelector('[data-suggestions]');
  let entries = [];
  let request;

  function suggest() {
    const results = query.value.trim()
      ? entries.filter(item => matchesQuery(item.name + ' ' + item.keywords, query.value))
      : [];
    suggestions.replaceChildren(...results.slice(0, 5).map(item => {
      const row = document.createElement('li');
      const anchor = document.createElement('a');
      anchor.href = item.url;
      anchor.textContent = item.name;
      row.append(anchor);
      return row;
    }));
  }
  document.querySelector('[data-open-search]')?.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    query.focus();
    request ||= fetch('/api/catalogue', {cache:'no-store'})
      .then(async response => { if (response.ok) { const catalogue = await response.json(); return {ok:true,json:async()=>catalogue.products.map(p=>({name:p.name,url:'/product/?id='+encodeURIComponent(p.slug),keywords:[p.summary,p.kind,...p.groups].join(' ')}))}; } if(response.status===503) throw Error('Catalogue unavailable'); return fetch('/marketplace-index.json'); })
      .then(response => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
      })
      .then(index => { entries = index; suggest(); })
      .catch(() => { request = undefined; });
  });
  dialog.querySelector('[data-close-search]').addEventListener('click', () => dialog.close());
  query.addEventListener('input', suggest);
}

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (entry.boundingClientRect.top > 180 && !reduceMotion.matches) {
        entry.target.animate([{ opacity: 0.75, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'translateY(0)' }], { duration: 320, easing: 'ease-out' });
      }
    }
  }, { threshold: 0.12 });
  document.querySelectorAll('.market-section, .launcher-spotlight').forEach(section => observer.observe(section));
}

