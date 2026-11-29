import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {run} from '../collect.mjs';
const t=2000000000;
test('complete collector: persist, restart, hourly baseline, failure and basket guard',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-monitor-test-'));
 const product={name:'Exact model',mpn:'EXACT',gtin:'12345',minGroups:2,sources:[{shop:'A',url:'https://example.test/a',parser:'jsonld',intervalSeconds:900,staleSeconds:7200},{shop:'B',url:'https://example.test/b',parser:'jsonld',intervalSeconds:900,staleSeconds:7200}]};
 const c={schema:2,periods:{'1H':3600,'1D':86400,'7D':604800,'1M':2592000,'6M':15552000},my:['cpu'],parts:{cpu:{name:'Exact model',priceKey:'model'}},categories:{cpuamd:{members:['model']}},products:{model:product}};
 fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify(c));
 let calls=0,failing=false,time=t;
 const request=async url=>{calls++;const bad=failing&&url.endsWith('/b');return {ok:!bad,status:bad?503:200,url,text:async()=>'<script type="application/ld+json">'+JSON.stringify({'@type':'Product',name:'Exact model',mpn:'EXACT',gtin13:'12345',offers:{'@type':'Offer',price:url.endsWith('/a')?100:200,priceCurrency:'PLN',availability:'https://schema.org/InStock',itemCondition:'https://schema.org/NewCondition'}})+'</script>'}};
 const options={dir,request,clock:()=>time,delay:0};
 const first=await run(options);assert.equal(first.data.my_total_price,150);assert.equal(first.state.series.my_cpu.length,1);assert.equal(first.data.my_total_1H_pct,'brak historii');assert.equal(calls,2);
 time=t+60;const restart=await run(options);assert.equal(calls,2);assert.equal(restart.state.series.my_cpu.length,1);assert.equal(restart.state.lastSuccess,t);assert.equal(restart.data.last_success,first.data.last_success);
 time=t+3600;const hour=await run(options);assert.equal(hour.state.series.my_cpu.length,2);assert.equal(hour.data.my_cpu_1H_pct,'0,00%');assert.equal(hour.data.my_cpu_1H_end,time);assert.equal(hour.data.my_cpu_7D_pct,'brak historii');
 const bytes=fs.readFileSync(path.join(dir,'public/chart/my_cpu/1H.png'));assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 failing=true;time+=900;const broken=await run(options);assert.equal(broken.data.my_total_valid,0);assert.equal(broken.data.my_cpu_value,'brak danych');assert.equal(broken.state.series.my_cpu.length,2);assert.equal(broken.data.collector_status,'partial');
 const before=fs.readFileSync(path.join(dir,'state.json'),'utf8');c.method='changed';fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify(c));await assert.rejects(()=>run(options),/Zmieniono metodę/);assert.equal(fs.readFileSync(path.join(dir,'state.json'),'utf8'),before);
});
test('shared source URLs cannot silently bind to two different model identities',()=>{
 const c=JSON.parse(fs.readFileSync(new URL('../config.json',import.meta.url))),seen=new Map();
 for(const p of Object.values(c.products))for(const s of p.sources){const identity=JSON.stringify([p.mpn,String(p.gtin).replace(/^0+/, '')]);if(seen.has(s.url))assert.equal(seen.get(s.url),identity,s.url);seen.set(s.url,identity)}
});
