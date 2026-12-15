// Additional readers may only attach to an existing exact model. Keep the
// signed basket, history, group thresholds and index weights unchanged.
const domains = new Map([
 ['Morele.net','www.morele.net'], ['FoxKomputer','foxkomputer.pl'],
 ['Media Expert','www.mediaexpert.pl'], ['Proline','proline.pl'],
 ['RTV EURO AGD','www.euro.com.pl']
]);

export function withDirectSources(config, entries) {
 const result = structuredClone(config);
 const urls = new Set(Object.values(result.products).flatMap(p=>p.sources.map(s=>s.url)));
 for (const {gtin,mpn,shop,url} of entries) {
  const page = new URL(url);
  const matches = Object.values(result.products).filter(p=>p.gtin===gtin && p.mpn===mpn);
  if (!gtin || !mpn || !matches.length || urls.has(url) ||
      page.protocol!=='https:' || page.host!==domains.get(shop) || page.username || page.password)
   throw Error('Nieprawidłowe źródło produktu: '+url);
  urls.add(url);
  for (const product of matches) {
   if (product.sources.some(s=>s.shop===shop)) throw Error('Powtórzony sklep: '+url);
   product.sources.push({shop,url,parser:'jsonld',intervalSeconds:14400,staleSeconds:28800});
  }
 }
 return result;
}
