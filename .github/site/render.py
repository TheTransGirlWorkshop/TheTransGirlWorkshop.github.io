from html import escape
from pathlib import Path
import json
import re
import sys


SOURCE = Path(__file__).resolve().parent
ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else SOURCE.parent.parent
CONFIG = json.loads((Path(sys.argv[2]) if len(sys.argv) > 2 else SOURCE / 'catalogue.json').read_text(encoding='utf-8'))
TEMPLATES = json.loads((SOURCE / 'articles.json').read_text(encoding='utf-8'))
HOME = CONFIG['home']
ORIGIN = 'https://thetransgirlworkshop.com'
GITHUB = 'https://github.com/TheTransGirlWorkshop'
RELEASES = f'{GITHUB}/TheTransGirlWorkshop.github.io/releases'
NINTH = 'https://the-ninth-life-three.vercel.app'
DISCORD = 'https://discord.gg/jWqy4XeeCW'
LABEL = 'The Trans Girl Workshop'
CATEGORIES = {
    'games': ('TGW Games', 'Discover independent games. Find requirements, screenshots and where to play.'),
    'tools': ('Tools', 'Utilities for game communities, Discord servers and players.'),
    'software': ('Software', 'Desktop software and utilities from the Workshop.'),
    'servers': ('Servers', 'Explore the multiplayer communities we’re building and find their official channels.'),
    'assets': ('TGW Assets', 'Affordable development assets and digital resources.'),
    'launcher': ('TGW Nexus', 'The planned evolution of Workshop Launcher. Download the currently available Windows launcher.'),
    'vrc-worlds': ('VRC Worlds', 'Social spaces made for VRChat. Explore the venues and find their official community links.'),
}
PRODUCTS = CONFIG['products']
P = {item['slug']: item for item in PRODUCTS}
SITEMAP = []


def link(label, href, cls=''):
    return f'<a{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} href="{escape(href, quote=True)}">{escape(label)}</a>'


def path(item):
    return '/launcher/' if item['slug'] == 'launcher' else '/projects/' + item['slug']


def symbol(label):
    return {'Search': '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
            'Account': '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20v-2c0-5 15-5 15 0v2"/>',
            'Store': '<path d="M4 8h16l1 12H3L4 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>'}[label]


def icon_link(label, href, extra=''):
    return f'<a href="{href}" class="utility"{extra}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">{symbol(label)}</svg><span>{label}</span></a>'


def header(active):
    catalog = [('All products','/store/'), ('Games','/games/'), ('Assets','/assets/'), ('Tools','/tools/'), ('Software','/software/'), ('Multiplayer servers','/servers/'), ('VRChat worlds','/vrc-worlds/')]
    def dropdown(label, entries, selected=False):
        current = ' aria-current="page"' if selected else ''
        return f'<details class="nav-menu"><summary{current}>{label}<span class="nav-chevron" aria-hidden="true"></span></summary><div class="nav-popover">{"".join(link(name, url) for name,url in entries)}</div></details>'
    return f'''<a class="market-skip" href="#main">Skip to content</a>
<header class="market-header">
  <div class="market-wrap market-top">
    <a class="market-brand" href="/" aria-label="{LABEL} home"><img src="/assets/tgw-mark.webp" width="42" height="42" alt=""><span>The Trans Girl <strong>Workshop</strong></span></a>
    <nav class="market-mainnav" aria-label="Main navigation">
      {link('Store', '/store/', 'nav-direct')}{dropdown('Browse',catalog,active in CATEGORIES and active!='launcher')}
      {dropdown('Create',[('TGW Engine','/engine/'),('Developer portal','/developer/'),('Asset marketplace','/assets/')])}
      {dropdown('Community',[('Studio news','/news/'),('Discord',DISCORD),('Customer support','/support')])}
    </nav>
    <form class="header-search" action="/store/" method="get" role="search">
      <label class="sr-only" for="header-q">Search the store</label><input id="header-q" name="q" type="search" placeholder="Search store" autocomplete="off"><button type="submit" aria-label="Search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">{symbol('Search')}</svg></button>
    </form>
    <nav class="market-utilities" aria-label="Account and client">
      {icon_link('Account', '/account/')}{link('Get Nexus', '/launcher/', 'utility nexus-download')}
    </nav>
  </div>
</header>'''


def footer(home=False):
    facebook = link('Facebook', 'https://www.facebook.com/TheTransGirlWorkshop/') if home else ''
    return f'''<footer class="market-footer"><div class="market-wrap market-footer-grid">
<div><a class="market-brand" href="/"><img src="/assets/tgw-mark.webp" width="42" height="42" alt=""><span>The Trans Girl <strong>Workshop</strong></span></a><p>Independent games, software and online communities.</p></div>
<div><h2>Workshop</h2>{link('Store', '/store/')}{link('TGW Nexus', '/launcher/')}{link('TGW Engine', '/engine/')}{link('Developer', '/developer/')}{link('Account and library', '/account/')}{link('News', '/news/')}</div>
<div><h2>Community</h2>{link('Discord', DISCORD)}{link('YouTube', 'https://www.youtube.com/@TheTransGirlWorkshop')}{link('GitHub', GITHUB)}{link('itch.io', 'https://the-trans-girl-workshop.itch.io/')}{link('Game Jolt', 'https://gamejolt.com/@TheTransGirlWorkshop')}{facebook}</div>
<div><h2>Help and legal</h2>{link('Customer support', '/support')}{link('Contact the Workshop', 'mailto:contact@thetransgirlworkshop.com')}{link('TrapDoor privacy', '/legal/trapdoor/privacy.html')}{link('TrapDoor terms', '/legal/trapdoor/terms.html')}</div>
</div><div class="market-wrap market-copyright">© 2026 {LABEL}</div></footer>
<dialog class="search-dialog" aria-labelledby="quick-search-title"><form action="/store/" method="get">
<div class="section-heading"><h2 id="quick-search-title">Search the Workshop</h2><button class="plain-button" type="button" data-close-search aria-label="Close search">×</button></div>
<label for="quick-search">Product or category</label><input id="quick-search" name="q" type="search" autocomplete="off">
<ul class="search-suggestions" data-suggestions></ul><button class="button primary" type="submit">Search catalogue</button></form></dialog>'''


def metadata(url, title, summary, image, kind='WebPage'):
    social = image or '/assets/studio-share.jpg'
    schema = {'@context': 'https://schema.org', '@type': kind, 'name': title, 'url': ORIGIN + url,
              'description': summary, 'publisher': {'@type': 'Organization', 'name': LABEL, 'url': ORIGIN},
              'image': ORIGIN + social}
    if kind == 'WebSite':
        schema['publisher'].update({
            'logo': ORIGIN + '/assets/tgw-mark.webp',
            'sameAs': [
                GITHUB, 'https://www.youtube.com/@TheTransGirlWorkshop', DISCORD,
                'https://the-trans-girl-workshop.itch.io/', 'https://gamejolt.com/@TheTransGirlWorkshop',
                'https://www.facebook.com/TheTransGirlWorkshop/',
            ],
        })
    schema_json = json.dumps(schema).replace('<', r'\u003c')
    return f'''<title>{escape(title)} | {LABEL}</title>
<meta name="description" content="{escape(summary, quote=True)}">
<link rel="canonical" href="{ORIGIN}{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="{LABEL}">
<meta property="og:title" content="{escape(title, quote=True)}"><meta property="og:description" content="{escape(summary, quote=True)}">
<meta property="og:url" content="{ORIGIN}{url}"><meta property="og:image" content="{ORIGIN}{social}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{schema_json}</script>'''


def write(url, title, summary, content, *, active='', filename=None, image=None, kind='WebPage', legacy=False, index=True):
    output = ROOT / (filename or (url.strip('/') + '/index.html' if url != '/' else 'index.html'))
    output.parent.mkdir(parents=True, exist_ok=True)
    robots = '' if index else '<meta name="robots" content="noindex">'
    legacy_style = '<link rel="stylesheet" href="/workshop.css">' if legacy else ''
    output.write_text(f'''<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#10101a">{metadata(url, title, summary, image, kind)}{robots}
<link rel="icon" href="/assets/tgw-mark.webp" type="image/webp">{legacy_style}
<link rel="stylesheet" href="/storefront.css"><script src="/storefront.js" defer></script><script src="/catalogue-live.js" type="module"></script>
</head><body class="market">{header(active)}{content}{footer(url == '/') }</body></html>
''', encoding='utf-8', newline='\n')
    if index:
        SITEMAP.append(url)


def media(item, *, compact=False, priority=False, cover=False):
    art = item['cover'] if cover and 'cover' in item else item['art']
    if not art:
        return f'<div class="type-art" data-type="{item["slug"]}" aria-hidden="true"><span>{escape(item["name"])}</span></div>'
    responsive = '' 
    if art in {'ninth-life', 'statepulse', 'obscura-feature'}:
        responsive = f' srcset="/assets/{art}-compact.webp 640w, /assets/{art}.webp 1440w" sizes="{"(max-width: 680px) 100vw, 38vw" if compact else "(max-width: 760px) 100vw, 72vw"}"'
    return (f'<img src="/assets/{art}.webp"{responsive} alt="{escape(item["alt"])}" '
            f'{"fetchpriority=\"high\"" if priority else "loading=\"lazy\""} decoding="async">')


def card(item, cover=False):
    data = ' '.join([item['name'], item['summary'], item['kind'], item['status'], item['price'],
                     *(CATEGORIES[group][0] for group in item['groups'])])
    amount = item['amount'] if item['amount'] is not None else ''
    price = f'<strong class="card-price">{escape(item["price"])}</strong>' if item['price'] else ''
    return f'''<article class="market-card" data-entry data-name="{escape(item['name'], quote=True)}" data-groups="{' '.join(item['groups'])}" data-price="{amount}" data-search="{escape(data, quote=True)}">
<a href="{path(item)}" class="card-link"><div class="card-media">{media(item, compact=True, cover=cover)}</div>
<div class="card-body"><div class="card-meta"><span>{escape(item['kind'])}</span><span>{escape(item['status'])}</span></div>
<h3>{escape(item['name'])}</h3><p>{escape(item['summary'])}</p><div class="card-end">{price}<span class="card-arrow" aria-hidden="true">↗</span></div></div></a></article>'''


def section(title, items, dest='', dest_label='View all'):
    if not items:
        return ''
    cta = link(dest_label, dest, 'text-link') if dest else ''
    return f'<section class="market-section"><div class="section-heading"><h2>{title}</h2>{cta}</div><div class="market-grid">{"".join(card(P[key]) for key in items)}</div></section>'


def crumbs(label, parent='', parent_url=''):
    middle = f'<li>{link(parent, parent_url)}</li>' if parent else ''
    label = escape(label)
    return f'<nav class="market-crumbs" aria-label="Breadcrumb"><ol><li>{link("Home", "/")}</li>{middle}<li aria-current="page">{label}</li></ol></nav>'


def intro(label, headline, summary, actions=''):
    return f'<div class="page-intro"><p class="market-kicker">{label}</p><h1>{headline}</h1><p>{summary}</p>{actions}</div>'


hero_items = [P[slug] for slug in HOME['featured']]
def feature_slide(product, i):
    return f'''<article class="feature-slide" data-slide id="feature-{i}"{' hidden' if i else ''}>
<div class="feature-art">{media(product, priority=i == 0)}</div><div class="feature-copy">
<p class="feature-meta">{escape(product['kind'])}</p><h2>{escape(product['name'])}</h2><p class="feature-description">{escape(product['summary'])}</p>
<div class="feature-bottom"><div class="feature-offer"><span>{escape(product['status'])}</span><strong>{escape(product['price'])}</strong></div>{link('View product', path(product), 'button primary')}</div></div></article>'''
slides=''.join(feature_slide(p,i) for i,p in enumerate(hero_items))
slide_buttons=''.join(f'''<button type="button" class="feature-choice" data-slide-to="{i}" aria-controls="feature-{i}" aria-pressed="{str(i == 0).lower()}"><span class="choice-image">{media(product, compact=True)}</span><span><strong>{escape(product['name'])}</strong><small>{escape(product['kind'])}</small></span></button>''' for i, product in enumerate(hero_items))
home = f'''<main id="main" class="market-wrap store-home">
<div class="store-intro"><div><h1 data-tgw-cms="heading">Discover the Workshop</h1><p data-tgw-cms="tagline">Independent games and digital creations.</p></div>{link('View all products','/store/','text-link')}</div>
<p class="store-notice" data-tgw-cms="announcement" hidden></p><p class="store-notice" data-tgw-cms="maintenance" hidden></p>
<section class="feature" aria-label="Featured products" data-carousel data-tgw-hero><div class="feature-stage" aria-live="polite">{slides}</div>
<div class="feature-rail" hidden><div class="feature-choices">{slide_buttons}</div><div class="feature-controls"><button type="button" data-prev aria-label="Previous feature">←</button><button type="button" data-next aria-label="Next feature">→</button></div></div></section>
<section class="market-section catalogue-home"><div class="section-heading"><h2>Explore the store</h2>{link('Browse all →','/store/','text-link')}</div>
<div class="market-grid home-products" data-tgw-grid="all">{''.join(card(p) for p in PRODUCTS)}</div></section>
<section class="ecosystem-promo" aria-label="Create and play with TGW">
<div><p class="market-kicker">Play</p><h2>TGW Nexus</h2><p>Find your games, manage downloads and keep your library up to date.</p>{link('Explore Nexus', '/launcher/', 'text-link')}</div>
<div><p class="market-kicker">Create</p><h2>TGW Engine</h2><p>Our planned free engine for independent creators.</p>{link('About the engine', '/engine/', 'text-link')}</div>
<div><p class="market-kicker">Publish</p><h2>TGW Developer</h2><p>Discover our independent publishing policies and marketplace plans.</p>{link('Developer programme', '/developer/', 'text-link')}</div></section>
</main>'''
write('/', 'Independent Games, Software & Digital Store', 'Explore independent games, tools, software, FiveM servers and VRChat worlds from The Trans Girl Workshop.', home, kind='WebSite')


filters = ''.join(f'<option value="{slug}">{title}</option>' for slug, (title, _) in CATEGORIES.items())
store = f'''<main id="main" class="market-wrap">
{crumbs('Store')}{intro('Workshop catalogue', escape(CONFIG['store_heading']), escape(CONFIG['store_intro']))}
<section class="market-section catalogue" aria-label="Product catalogue" data-catalogue>
<div class="catalogue-controls" hidden><label id="search">Search products<input name="q" type="search" autocomplete="off" placeholder="Search by title or keyword" data-filter-search></label>
<label>Category<select data-filter-group><option value="">All categories</option>{filters}</select></label>
<label>Sort by<select data-sort><option value="featured">Featured</option><option value="name-asc">Name A–Z</option><option value="name-desc">Name Z–A</option><option value="price-asc">Price low to high</option><option value="price-desc">Price high to low</option></select></label></div>
<p class="catalogue-status" data-results role="status"></p><div class="market-grid" data-cards data-tgw-grid="all">{''.join(card(item) for item in PRODUCTS)}</div>
<div class="market-panel" data-empty hidden><h2>No matching products</h2><p>Try a shorter search or choose another category.</p><button type="button" class="button outline" data-reset>Clear filters</button></div>
</section></main>'''
write('/store/', 'Store', 'Search the Workshop catalogue for independent games, Windows software, Discord tools, community servers and VRChat worlds.', store, kind='CollectionPage')


for slug, (title, description) in CATEGORIES.items():
    if slug == 'launcher':
        continue
    items = [item for item in PRODUCTS if slug in item['groups']]
    featured = items[0] if items else None
    category_hero = f'<div class="store-category-intro"><h1>{escape(title)}</h1><p>{escape(description)}</p></div>'
    heading = 'Published assets' if slug == 'assets' else f'Explore {title}'
    content = f'''<main id="main" class="market-wrap">{crumbs(title)}{category_hero}
<section class="market-section"><div class="section-heading"><h2>{heading}</h2>{link("Full catalogue", "/store/", "text-link")}</div>
<div class="market-grid" data-tgw-grid="{slug}">{"".join(card(item, cover=slug == "games") for item in items)}</div></section></main>'''
    image = f'/assets/{featured["art"]}.webp' if featured and featured['art'] else None
    write(f'/{slug}/', title, description, content, active=slug, image=image, kind='CollectionPage')


def content_note(title, body):
    if not body.strip():
        return ''
    return f'<section class="market-section market-panel prose"><h2>{escape(title)}</h2><p>{escape(body)}</p></section>'


LEGACY = {'obscura-index', 'trapdoor', 'launcher'}
for item in PRODUCTS:
    slug = item['slug']
    if slug in LEGACY:
        continue
    primary = (item['action'], item['url'])
    extra = [('Events', NINTH + '/events'), ('Member sign-in', NINTH + '/login')] if slug == 'the-ninth-life' else []
    body = content_note(item['detail_title'], item['detail'])
    cat = item['groups'][0]
    image = f'/assets/{item["art"]}.webp' if item['art'] else None
    actions = link(*primary, 'button primary') + ''.join(link(*action, 'button outline') for action in extra)
    content = f'''<main id="main" class="market-wrap">{crumbs(item['name'], CATEGORIES[cat][0], f'/{cat}/')}
<div class="category-hero">{intro(escape(item['kind']), escape(item['name']), escape(item['summary']), f'<div class="product-flags">{escape(item["status"])}{" · " + escape(item["price"]) if item["price"] else ""}</div><div class="product-actions">{actions}</div>')}
<div class="category-art">{media(item, priority=True)}</div></div>
{body}</main>'''
    write(path(item), item['name'], item['summary'], content, active=cat, image=image, filename=f'projects/{slug}.html')


def preserve_article(filename, url, title, summary, active='', image=None, addition='', replacements=()):
    content = TEMPLATES[filename]
    for old, new in replacements:
        assert old in content, old
        content = content.replace(old, new)
    if addition:
        content = content.replace('</main>', addition + '</main>')
    write(url, title, summary, content, active=active, filename=filename, image=image, legacy=True)


for slug, filename, active in [
    ('obscura-index', 'projects/obscura-index.html', 'games'),
    ('trapdoor', 'projects/trapdoor.html', 'tools'),
    ('launcher', 'launcher/index.html', 'launcher'),
]:
    product = P[slug]
    replacements = [(f'{{{{{key}}}}}', escape(product[key])) for key in ('name', 'summary', 'status', 'price')
                    if f'{{{{{key}}}}}' in TEMPLATES[filename]]
    image = '/assets/' + product['art'] + '.webp' if product['art'] else None
    titles = {'launcher': 'Workshop Launcher for Windows', 'trapdoor': 'TrapDoor Discord Bot'}
    addition = content_note(product['detail_title'], product['detail'])
    if slug == 'launcher':
        addition += section('Available in Workshop Launcher', [item['slug'] for item in PRODUCTS if 'launcher' in item])
    preserve_article(filename, path(product), titles.get(slug, product['name']), product['summary'], active=active, image=image,
                     addition=addition, replacements=replacements)

preserve_article('support.html', '/support', 'Customer Support',
                 'Get TGW help with launcher installation, accounts, purchases, refunds, TrapDoor and community access.',
                 addition=content_note('Service update', CONFIG['support_update']))


write('/account/', 'Account & Library', 'Sign in with your Workshop account and manage your game library.',
      f'''<main id="main" class="market-wrap">{crumbs('Account')}{intro('','Account & Library','One Workshop account across the website and TGW Nexus.')}
<div class="market-account market-section"><section class="market-panel prose"><h2>Your Workshop account</h2>
<p id="account-status" role="status" aria-live="polite">Checking your account…</p>
<div id="account-actions">
<form id="auth-form" method="post" action="/api/workshop-account" autocomplete="on">
<h3 id="auth-heading">Sign in</h3>
<div id="name-field" hidden><label for="auth-name">Display name</label><input id="auth-name" name="name" autocomplete="nickname" maxlength="80"></div>
<label for="auth-email">Email</label><input id="auth-email" name="email" type="email" autocomplete="username" required>
<div id="password-field"><label for="auth-password">Password</label><input id="auth-password" name="password" type="password" autocomplete="current-password" maxlength="128" required></div>
<div id="code-field" hidden><label for="auth-code">Email code</label><input id="auth-code" name="otp" autocomplete="one-time-code" inputmode="numeric" maxlength="12"></div>
<p><button id="auth-submit" class="button primary" type="submit" disabled>Sign in</button> <button id="resend-code" class="button outline" type="button" hidden>Send code again</button></p>
</form>
<p><a href="#signup" id="create-account">Create an account</a> · <a href="#reset" id="forgot-password">Forgot your password?</a> · <a href="#signin" id="back-signin" hidden>Back to sign in</a></p>
</div>
<div id="signed-in" hidden><h3 id="account-name"></h3><p id="account-email"></p><h3>Your library</h3><ul id="owned-games"></ul><p>{link('Browse store', '/store/', 'button primary')} {link('Get TGW Nexus', '/launcher/', 'button outline')} <a id="admin-link" class="button outline" href="/admin/" hidden>Administration</a></p><p><button id="sign-out" type="button" class="button outline">Sign out</button></p></div>
<p>Use the same sign-in and registration as the Workshop Launcher. {link('Account support', '/support')}.</p></section>
<section class="market-panel prose"><h2>The Ninth Life</h2><p>Sign in with Discord on the venue website for its separate member account and entitlements.</p>{link('Sign in to The Ninth Life', NINTH + '/login', 'button outline')}</section></div>
<script src="/account/account-ui.js?v=4" type="module"></script></main>''')
write('/news/', 'Workshop News', 'Find Workshop Launcher release notes, studio updates and project news from The Trans Girl Workshop.',
      f'''<main id="main" class="market-wrap">{crumbs('News')}{intro('Studio updates', 'Workshop news', escape(CONFIG['news_intro']))}
<div class="market-account market-section"><article class="market-panel prose"><h2>Workshop Launcher 0.4.5</h2><p>Read the release notes for the current Windows installer or browse previous versions.</p>{link('Read release notes', RELEASES + '/tag/launcher-v0.4.5', 'button primary')}</article>
<article class="market-panel prose"><h2>Development and community updates</h2><p>Find project announcements in the Workshop Discord and venue events on The Ninth Life website.</p>{link('Workshop Discord', DISCORD, 'button outline')} {link('Venue events', NINTH + '/events', 'button outline')}</article></div>{content_note("Studio update", CONFIG["news_update"])}<section class="market-section market-panel prose"><h2>Studio updates</h2><p data-tgw-cms="news">{escape(CONFIG['news_intro'])}</p></section></main>''')
write('/engine/', 'TGW Engine', 'A free independent game engine planned by TGW.', f"""
<main id="main" class="market-wrap">{intro('Development tools','TGW Engine','Free to use. Zero engine royalties. Build and publish wherever you choose.')}
<section class="market-section market-panel prose"><h2>In planning</h2><p>TGW Engine is a planned independent native development engine. The initial foundation is not yet available for download.</p><p>Creators will retain ownership of their games and be free to publish on any platform.</p></section></main>""")
write('/developer/', 'TGW Developer', 'The planned independent developer programme.', f"""
<main id="main" class="market-wrap">{intro('Independent by design','TGW Developer','Create, publish and sell without surrendering ownership.')}
<section class="market-section market-panel prose"><h2>Planned marketplace policies</h2><p>£10 one-time game submission, free asset submissions, 90% developer / 10% TGW revenue split, and an absolute £49.99 price ceiling with category-specific limits. No required exclusivity or engine royalties.</p><p>Seller registration, submissions and payouts are not open yet. Settlement details will be published before launch.</p></section></main>""")
write('/product/', 'Product details', 'Browse published TGW products.', '<main id="main" class="market-wrap" data-tgw-product><h1>Loading product…</h1></main>',index=False)
write('/404', 'Page Not Found', 'Return to the Workshop catalogue or contact customer support.',
      f'''<main id="main" class="market-wrap">{intro('404', 'Page not found', 'This page may have moved. Browse the catalogue to find your product.')}{link('Browse the store', '/store/', 'button primary')}</main>''',
      filename='404.html', index=False)


sitemap = sorted(set(SITEMAP + ['/legal/trapdoor/privacy.html', '/legal/trapdoor/terms.html']))
(ROOT / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    ''.join(f'  <url><loc>{ORIGIN}{url}</loc></url>\n' for url in sitemap) + '</urlset>\n', encoding='utf-8')
(ROOT / 'marketplace-index.json').write_text(json.dumps([
    {'name': item['name'], 'url': path(item), 'keywords': ' '.join([item['kind'], item['summary'],
        *(CATEGORIES[group][0] for group in item['groups'])])}
    for item in PRODUCTS
], ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

feed = [
    {**item['launcher'], 'Name': item['name'], 'Description': item['summary'],
     'Price': item['price'], 'Status': item['status']}
    for item in PRODUCTS if 'launcher' in item
]
(ROOT / 'launcher/catalog.json').write_text(
    json.dumps(feed, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n',
)

