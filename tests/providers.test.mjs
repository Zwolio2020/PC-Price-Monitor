import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {parseSource} from '../lib/providers.mjs';
const c=JSON.parse(fs.readFileSync(new URL('../config.json',import.meta.url))),t=1795968000;
const fixture=name=>JSON.parse(fs.readFileSync(new URL('fixtures/'+name+'.json',import.meta.url)));
const html=products=>products.map(p=>'<script type="application/ld+json">'+JSON.stringify(p)+'</script>').join('');
for(const [name,id,shop,price]of [['gpu_morele','pc_gpu','Morele.net',4746.88],['gpu_komputronik','pc_gpu','Komputronik',4557],['cpu_morele','pc_cpu','Morele.net',1263.41],['ram_morele','pc_ram','Morele.net',2299],['ssd_morele','pc_ssd','Morele.net',699],['psu_morele','pc_psu','Morele.net',369]])test('saved real public product data: '+name,()=>{
 const source=c.products[id].sources.find(s=>s.shop===shop);assert.equal(parseSource(html(fixture(name).products),source,c.products[id],t)[0].price,price);
});
test('rejects different SKU/EAN, foreign currency, used stock, other seller and expired price',()=>{
 const product=c.products.pc_gpu,source=product.sources.find(s=>s.shop==='Morele.net'),original=fixture('gpu_morele').products[0];
 for(const edit of [p=>p.gtin13='999',p=>p.mpn='OTHER',p=>p.offers.priceCurrency='EUR',p=>p.offers.itemCondition='https://schema.org/UsedCondition',p=>p.offers.seller.name='Other shop',p=>p.offers.priceValidUntil='2020-01-01',p=>p.offers.price=0]){
  const p=structuredClone(original);edit(p);assert.throws(()=>parseSource(html([p]),source,product,t));
 }
});
test('out-of-stock is classified explicitly instead of retaining stale comparison stock',()=>{
 const product=c.products.pc_gpu,source=product.sources.find(s=>s.shop==='Morele.net'),p=fixture('gpu_morele').products[0];p.offers.availability='https://schema.org/OutOfStock';assert.throws(()=>parseSource(html([p]),source,product,t),e=>e.code==='UNAVAILABLE');
});
