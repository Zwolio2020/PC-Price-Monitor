import {parseMarket,parseDirect} from './source-readers.mjs';
export const normalizedGtin=v=>String(v||'').replace(/^0+/,'');
export const normalizedMpn=v=>String(v||'').trim().toUpperCase().replace(/\s+/g,' ');
export function shopGroup(shop){
 const name=shop.toLowerCase().replace(/[^a-z0-9]/g,'');
 if(/^(mediaexpert|avans|electro)$/.test(name))return 'TERG';
 if(/^(xkom|alto|neonet)$/.test(name))return 'XKOM';
 if(/^(rtveuroagd|oleole)$/.test(name))return 'EURO';
 if(/^(alsen|kakto)$/.test(name))return 'AB';
 return name;
}
export function productsFromHtml(html){
 const products=[];const visit=x=>{if(Array.isArray(x))x.forEach(visit);else if(x&&typeof x==='object'){if([].concat(x['@type']).includes('Product'))products.push(x);if(x['@graph'])visit(x['@graph'])}};
 for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{visit(JSON.parse(m[1]))}catch{}}
 return products;
}
export function parseSource(html,source,product,t){
 if(source.parser==='cenypc'){
  const p=parseMarket(html,product.mpn,t,1);
  if(product.gtin&&normalizedGtin(p.gtin)!==normalizedGtin(product.gtin))throw Error('Inny EAN porównywarki');
  return p.offers.map(o=>({...o,via:'CenyPC',sourceUrl:source.url,checkedAt:t}));
 }
 // ProductGroup pages also contain Product references with only @id. They are not offers.
 const p=productsFromHtml(html).filter(p=>p.offers);
 if(p.length!==1&&source.parser!=='cti-microdata')throw Error('Niejednoznaczny produkt sklepu');
 if(p[0]?.mpn&&normalizedMpn(p[0].mpn)!==normalizedMpn(product.mpn)&&source.parser!=='cti-microdata')throw Error('Inny MPN sklepu');
 const offer=p[0]?.offers;
 if(offer?.itemCondition&&!/\/NewCondition$/.test(offer.itemCondition))throw Error('Produkt nie jest nowy');
 if(offer?.availability&&!/\/InStock$/.test(offer.availability)){const e=Error('Produkt niedostępny');e.code='UNAVAILABLE';throw e}
 if(source.shop==='Morele.net'&&!/^Morele\.net(?: Sp\.)?/i.test(offer?.seller?.name||''))throw Error('Inny sprzedawca marketplace');
 let direct;
 if(source.parser==='jsonld'){
  if(normalizedGtin(p[0].gtin13||p[0].gtin14)!==normalizedGtin(product.gtin))throw Error('Inny EAN sklepu');
  if(!Number.isFinite(+offer?.price)||+offer.price<=0||offer.priceCurrency!=='PLN'||!/\/InStock$/.test(offer.availability||''))throw Error('Brak dostępnej oferty PLN');
  if(offer.priceValidUntil){const until=Date.parse(offer.priceValidUntil+'T23:59:59Z');if(!Number.isFinite(until)||until<t*1000)throw Error('Cena wygasła lub brak poprawnej daty');}
  if(/outlet|używan|refurbish/i.test(p[0].name||''))throw Error('Produkt poza nowymi ofertami');
  direct={shop:source.shop,price:+offer.price,url:source.url,sourceAt:t,observedAt:t,gtin:p[0].gtin13||p[0].gtin14};
 }else direct=parseDirect(html,source,product.gtin,t);
 return [{...direct,via:'direct',sourceUrl:source.url,checkedAt:t}];
}
export function aggregate(product,states,t){
 const candidates=[],errors=[];const unavailable=new Map();
 for(const source of product.sources){const state=states[source.url];
  if(state?.error){errors.push({shop:source.shop,error:state.error,lastAttempt:state.lastAttempt});if(state.code==='UNAVAILABLE')unavailable.set(shopGroup(source.shop),state.lastAttempt);continue}
  for(const offer of state?.offers||[]){if(offer.sourceAt>t+300||offer.sourceAt<t-source.staleSeconds||offer.checkedAt<t-source.staleSeconds)continue;if(!(offer.price>0)||!Number.isFinite(offer.price))continue;candidates.push(offer)}
 }
 const shops=new Map();
 for(const offer of candidates){const group=shopGroup(offer.shop);if(product.panel&&!product.panel.includes(group))continue;if(unavailable.get(group)>=offer.sourceAt)continue;const key=offer.shop.toLowerCase().replace(/[^a-z0-9]/g,'');const prev=shops.get(key);
  if(!prev||offer.sourceAt>prev.sourceAt||offer.sourceAt===prev.sourceAt&&offer.via==='direct')shops.set(key,offer);
 }
 const groups=new Map();for(const offer of shops.values()){const key=shopGroup(offer.shop),prev=groups.get(key);if(!prev||offer.price<prev.price)groups.set(key,offer)}
 const selected=[...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
 return {valid:groups.size>=product.minGroups,price:groups.size>=product.minGroups?Math.round((selected.reduce((s,[,o])=>s+o.price,0)/groups.size+Number.EPSILON)*100)/100:null,groups:selected.map(([g])=>g),shops:[...shops.values()].map(o=>o.shop),selected:selected.map(([group,o])=>({...o,group})),offers:[...shops.values()],errors,sourceAt:selected.length?Math.min(...selected.map(([,o])=>o.sourceAt)):null};
}
