import test from 'node:test';import assert from 'node:assert/strict';
import {nativeWindow,kwgtPayload} from '../lib/kwgt-v8.mjs';
test('native v8 windows retain real observations, extrema and time spacing',()=>{
 const end=2000000000,series=Array.from({length:100},(_,i)=>({t:end-9900+i*100,v:i===25?50:i===40?500:100+i}));
 const r=nativeWindow(series,end,10000,0);assert.equal(r.points.length,15);assert.equal(r.points[0],series[0]);assert.equal(r.points.at(-1),series.at(-1));assert.ok(r.points.includes(series[25])&&r.points.includes(series[40]));
 assert.ok(nativeWindow(series,end,10000,1).points.every(p=>p.t>=end-2500));
 const older=nativeWindow([{t:end-15000,v:1},...series],end,10000,2);assert.equal(older.points.length,1);assert.equal(older.points[0].t,end-15000);
});
test('native export supplies every selectable point without inventing history',()=>{
 const t=2000000000,c={periods:{'1H':3600,'1D':86400,'7D':604800,'1M':2592000,'6M':15552000}},state={series:{my_cpu:[{t,v:100}],market_ram5:[{t,v:100}]}},data={generated:t,updated:'date',my_cpu_valid:1,my_cpu_value:'100 zł',my_cpu_observed:'date',my_cpu_coverage:'3 sklepy'};
 for(const p of Object.keys(c.periods)){data['my_cpu_'+p+'_pct']='brak historii';data['my_cpu_'+p+'_color']='#FF8B98AE'}
 const out=kwgtPayload(c,state,data,'my');
 for(const period of Object.keys(c.periods))for(let w=0;w<3;w++){
  const k='my_cpu_'+period+'_w'+w+'_';assert.equal(out[k+'n'],w===2?0:1);
  for(let i=0;i<15;i++){assert.ok(out[k+'x'+i]>=0&&out[k+'x'+i]<=1);assert.ok(out[k+'y'+i]>=0&&out[k+'y'+i]<=1);assert.equal(typeof out[k+'detail'+i],'string');if(i>0)assert.equal(out[k+'detail'+i],'Brak pomiaru')}
  assert.equal(out[k+'t4'],'');assert.equal(out[k+'t9'],'');assert.equal(out[k+'t14'],'');
 }
 assert.equal(out.my_cpu_7D_pct,'—');assert.ok(!Object.keys(out).some(k=>k.startsWith('market_')));
 data.my_cpu_valid=0;assert.equal(kwgtPayload(c,state,data,'my').my_cpu_7D_w0_n,0);
});
