import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {beforeMySsd,migrateMySsd} from '../lib/migrate-my-ssd.mjs';
import {emptyState,signature,periodView} from '../lib/model.mjs';
import {intervalPayload,intervalWindow,segmentPaths} from '../lib/kwgt-v9.mjs';

const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const c=read('config.json'),previous=read('archive/before-my-ssd-config.json');
const changeAt=1796868000;
const record=(t,v)=>({t,v,basis:'same',token:String(t),observedMin:t});
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-my-ssd-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.mkdirSync(path.join(dir,'archive'));
 const write=(p,v)=>fs.writeFileSync(path.join(dir,p),JSON.stringify(v));
 const old=emptyState(beforeMySsd(c,previous));
 old.series={my_ssd:[record(changeAt-3600,699)],my_cpu:[record(changeAt-3600,1200)],
  my_total:[record(changeAt-3600,11000)],market_ssd:[record(changeAt-3600,102)]};
 old.initialMyPrices={my_ssd:{t:changeAt-3600,v:699},my_total:{t:changeAt-3600,v:11000}};
 old.bases.ssd=[800];old.sources.untouched={offers:[{shop:'A',price:1000}]};
 write('config.json',c);write('archive/before-my-ssd-config.json',previous);write('state.json',old);
 return {dir,old,write,load:p=>JSON.parse(fs.readFileSync(path.join(dir,p)))};
}
test('new SSD starts clean, archives Lexar exactly and preserves other MY PC and market history',t=>{
 const {dir,old,load}=fixture(t);
 assert.equal(old.signature,previous.signature);
 assert.equal(migrateMySsd(dir,()=>changeAt),true);
 const state=load('state.json');
 assert.equal(state.signature,signature(c));
 assert.equal(state.mySsdChange.at,changeAt);
 assert.deepEqual(load(state.mySsdChange.archive).initial,old.initialMyPrices.my_ssd);
 assert.deepEqual(load(state.mySsdChange.archive).series,old.series.my_ssd);
 for(const id of ['my_cpu','my_total','market_ssd'])assert.deepEqual(state.series[id],old.series[id]);
 assert.deepEqual(state.bases,old.bases);
 assert.deepEqual(state.sources,old.sources);
 assert.equal(state.initialMyPrices.my_ssd,undefined);
 assert.equal(state.series.my_ssd,undefined);
 assert.deepEqual(state.initialMyPrices.my_total,old.initialMyPrices.my_total);
 assert.equal(migrateMySsd(dir,()=>changeAt+500),false);
});
test('migration rejects changes to other parts and indices',t=>{
 const {dir,old,load,write}=fixture(t);
 const wrong=structuredClone(c);wrong.categories.ssd.members.reverse();
 write('config.json',wrong);
 assert.throws(()=>migrateMySsd(dir,()=>changeAt),/nie może zmieniać/);
 assert.deepEqual(load('state.json'),old);
});
test('total keeps both price histories but never joins or compares different configurations',()=>{
 const series=[record(changeAt-3600,11000),record(changeAt,11400),record(changeAt+3600,11500)];
 const view=intervalWindow(series,changeAt+3600,'1H',0,changeAt);
 assert.equal(view.points.length,3);
 assert.equal(view.delta,null);
 assert.equal(view.compositionChanged,true);
 assert.equal((segmentPaths(view.points,view.low,view.high,changeAt).up.match(/M/g)||[]).length,1);
 const delta=periodView(series,changeAt+3600,7200,changeAt);
 assert.equal(delta.delta,null);assert.equal(delta.points.length,3);
 const state={series:{my_total:series,my_ssd:[record(changeAt,1100)]},mySsdChange:{at:changeAt}};
 const feed=intervalPayload(c,state,{generated:changeAt+3600},'my');
 assert.equal(feed.total_1H_w0.split('|')[2],'—');
 assert.match(feed.total_1H_w0,/Zmieniono SSD w zestawie/);
 assert.match(feed.ssd_1H_w0,/Samsung 990 PRO 1TB/);
 assert.equal(feed.ssd_1H_w0.split('|')[5],'1');
});
