export const legacySlugs=['obscura-index','the-ninth-life','statepulse-rp','trapdoor','edprolight','kawaiineko'];
export function productUrl(slug){return slug==='launcher'?'/launcher/':legacySlugs.includes(slug)?'/projects/'+slug:'/product/?id='+encodeURIComponent(slug)}
export function productSlug(url){const path=url.pathname.replace(/(?:\/index\.html|\.html|\/)$/,'');if(path==='/product')return url.searchParams.get('id')||'';if(path.startsWith('/projects/')&&legacySlugs.includes(path.slice(10)))return path.slice(10);return null}
