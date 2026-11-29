import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {migrateSingleCooler} from '../migrate.mjs';import {emptyState,snapshot,payload} from '../lib/model.mjs';
function migrationFixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-single-cooler-'));fs.mkdirSync(path.join(dir,'archive'));
 const before={products:{pc_cooler:{minGroups:2,sources:[{shop:'Hard-PC',url:'https://hard.test'},{shop:'FoxKomputer',url:'https://fox.test'}]},pc_cpu:{minGroups:3}},categories:{ram4:{members:['ram']}}};
 const after=structuredClone(before);after.products.pc_cooler.minGroups=1;after.products.pc_cooler.sources=after.products.pc_cooler.sources.filter(s=>s.shop==='FoxKomputer');
 const state=emptyState(before);state.series={my_cpu:[{t:100,v:100}],market_ram4:[{t:100,v:100}]};state.bases.ram4=[100];state.sources.test={offers:[]};
 fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify(after));fs.writeFileSync(path.join(dir,'state.json'),JSON.stringify(state));fs.writeFileSync(path.join(dir,'archive/before-single-cooler-config.json'),JSON.stringify(before));
 return {dir,state,after};
}
test('single cooler policy preserves histories, bases and raw reads and is idempotent',()=>{
 const {dir,state}=migrationFixture();assert.equal(migrateSingleCooler(dir),true);const next=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));assert.deepEqual(next.series,state.series);assert.deepEqual(next.bases,state.bases);assert.deepEqual(next.sources,state.sources);assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'archive/before-single-cooler-policy.json'))),state);assert.equal(migrateSingleCooler(dir),false);
});
test('cooler exception cannot silently change CPU or market requirements',()=>{
 const {dir,state,after}=migrationFixture();after.products.pc_cpu.minGroups=1;fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify(after));assert.throws(()=>migrateSingleCooler(dir),/wykracza poza zgodę/);assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'state.json'))),state);
});
test('eight-part total accepts only Fox cooler, labels it and disappears if that source fails',()=>{
 const t=2000000000,my=['cpu','gpu','ram','board','ssd','cooler','psu','case'],c={my,parts:{},products:{},categories:{cpuamd:{members:['cpu']}},periods:{'1H':3600,'7D':604800}},state=emptyState({});
 for(const key of my){const shops=key==='cooler'?['FoxKomputer']:['A','B','C'];c.parts[key]={priceKey:key,name:key};c.products[key]={minGroups:key==='cooler'?1:3,sources:shops.map(shop=>({shop,url:'https://example.test/'+key+'/'+shop,staleSeconds:7200}))};
  for(const source of c.products[key].sources)state.sources[source.url]={offers:[{shop:source.shop,price:key==='cooler'?219.99:100,sourceAt:t,checkedAt:t}]};
 }
 state.sources['https://unused-hard.test']={error:'HTTP 403',offers:[{shop:'Hard-PC',price:1,sourceAt:t,checkedAt:t}]};
 let items=snapshot(c,state,t),data=payload(c,state,items,t);assert.equal(data.my_total_price,919.99);assert.equal(data.my_cooler_price,219.99);assert.equal(data.my_cooler_coverage,'1 sklep • FoxKomputer');assert.ok(data.my_total_coverage.includes('8/8 części'));assert.ok(data.my_total_coverage.includes('chłodzenie: 1 sklep'));assert.notEqual(data.collector_status,'partial');
 state.sources[c.products.cooler.sources[0].url]={error:'HTTP 503',lastAttempt:t+1};items=snapshot(c,state,t+1);data=payload(c,state,items,t+1);assert.equal(data.my_cooler_valid,0);assert.equal(data.my_total_valid,0);
});
