// Public product JSON-LD from the CenyPC comparison service. No private API.
export const median=a=>{const s=[...a].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2};
export const roundPLN=v=>Math.round((v+Number.EPSILON)*100)/100;
export function nextRefresh(c,s){if(!s)return 0;const last=s.lastAttempt||s.t||0;if(s.error)return last+3600;return Math.max(last+3600,Math.min((s.t||0)+c.market.intervalHours*3600,(s.sourceAt||0)+30*3600))}
export function shopGroup(name){const n=name.toLowerCase().replace(/[^a-z0-9]/g,'');if(/mediaexpert|avans|electro/.test(n))return 'TERG';if(/xkom|alto/.test(n))return 'XKOM';if(/rtveuro|oleole/.test(n))return 'EURO';return n}
export function parseMarket(html,expectedMpn,t=Math.floor(Date.now()/1000),minGroups=3){
 const products=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>{try{return JSON.parse(m[1])}catch{return null}}).filter(x=>x?.['@type']==='Product');
 if(products.length!==1)throw Error('Niejednoznaczny produkt porównywarki');
 const p=products[0];if(!p.mpn||expectedMpn&&p.mpn!==expectedMpn)throw Error('Niepotwierdzony lub zmieniony MPN');
 // CenyPC uses both the old standalone timestamp and the new offer-count summary.
 const m=html.match(/<p\b[^>]*>\s*(?:\d+\s+ofert(?:a|y)?\s*·\s*)?ceny zebrane\s+(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})\s+(\d\d):(\d\d)(?:\s*·\s*posortowane od najtańszej)?\s*<\/p>/i);
 if(!m)throw Error('Brak daty obserwacji cen');
 const months=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];const month=months.indexOf(m[2]);if(month<0)throw Error('Nieznana data');
 const utc=Date.UTC(+m[3],month,+m[1],+m[4],+m[5]);
 const tz=new Intl.DateTimeFormat('en',{timeZone:'Europe/Warsaw',timeZoneName:'longOffset'}).formatToParts(utc).find(x=>x.type==='timeZoneName').value;
 const offset=Number(tz.match(/GMT([+-]\d+)/)?.[1]||0);const sourceAt=utc/1000-offset*3600;
 if(t-sourceAt>36*3600||sourceAt>t+300)throw Error('Ceny starsze niż 36h albo data z przyszłości');
 const offers=[].concat(p.offers?.offers||[]).filter(o=>o['@type']==='Offer'&&o.priceCurrency==='PLN'&&+o.price>0&&Number.isFinite(+o.price)&&/\/InStock$/.test(o.availability||'')&&/\/NewCondition$/.test(o.itemCondition||'')&&o.seller?.name&&!/amazon|allegro|outlet|używan/i.test(o.seller.name));
 const groups=new Map(),shops=new Set();
 for(const o of offers){const k=shopGroup(o.seller.name);groups.set(k,Math.min(groups.get(k)??Infinity,+o.price));shops.add(o.seller.name)}
 if(groups.size<minGroups)throw Error('Za małe pokrycie: mniej niż '+minGroups+' grup sklepów');
 return {mpn:p.mpn,gtin:p.gtin14||p.gtin13,name:p.name,price:roundPLN(median([...groups.values()])),sourceAt,shops:[...shops],groups:[...groups.keys()],offers:offers.map(o=>({shop:o.seller.name,price:+o.price,url:o.url,sourceAt})),t,error:null};
}
const normGtin=v=>String(v||'').replace(/^0+/,'');
export function parseDirect(html,spec,gtin,t){
 const products=[];const visit=x=>{if(Array.isArray(x))x.forEach(visit);else if(x&&typeof x==='object'){if([].concat(x['@type']).includes('Product'))products.push(x);if(x['@graph'])visit(x['@graph'])}};
 for(const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{visit(JSON.parse(m[1]))}catch{}}
 const prop=k=>{const re=new RegExp('<(meta|link|span|strong)\\b[^>]*itemprop="'+k+'"[^>]*>(?:([^<]*)(?:<\\/\\1>)?)','gi');const values=[];for(const m of html.matchAll(re)){const attr=m[0].match(/(?:content|href)="([^"]+)"/);values.push(attr?.[1]||m[2]?.trim())}return values.filter(Boolean)};
 let price,actualGtin,availability,currency,name;
 if(spec.parser==='jsonld'){
  if(products.length!==1)throw Error('Niejednoznaczny produkt sklepu');const p=products[0],o=p.offers;actualGtin=p.gtin13||p.gtin14;price=+o?.price;availability=o?.availability;currency=o?.priceCurrency;name=p.name;
  if(o?.priceValidUntil&&Date.parse(o.priceValidUntil+'T23:59:59Z')<t*1000)throw Error('Cena wygasła');
 }else if(spec.parser==='hardpc-visible'){
  if(products.length!==1)throw Error('Niejednoznaczny produkt sklepu');const p=products[0];actualGtin=prop('gtin13')[0];price=+p.offers?.price;currency=p.offers?.priceCurrency;availability=prop('availability')[0];name=p.name;
  const visible=html.match(/class="prices"\s+rawPrice="([\d.]+)"/);if(!visible||+visible[1]!==price)throw Error('Widoczna cena i JSON-LD różnią się');
 }else if(spec.parser==='cti-microdata'){
  actualGtin=prop('gtin13')[0];price=+prop('price')[0];availability=prop('availability')[0];currency=prop('priceCurrency')[0];name=html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g,'').trim();
 }else throw Error('Nieznany parser sklepu');
 if(normGtin(actualGtin)!==normGtin(gtin))throw Error('Inny EAN/GTIN');
 if(!Number.isFinite(price)||price<=0||currency!=='PLN'||!/\/InStock$/.test(availability||''))throw Error('Brak dostępnej oferty PLN');
 if(/outlet|używan|refurbish/i.test(name||''))throw Error('Oferta poza nowymi produktami');
 return {shop:spec.shop,price,url:spec.url,sourceAt:t,observedAt:t,observationKind:'odczyt strony sklepu',gtin:actualGtin};
}
