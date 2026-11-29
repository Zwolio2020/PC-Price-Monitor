import test from 'node:test';import assert from 'node:assert/strict';
import {kwgtPayload} from '../lib/kwgt-v8.mjs';import {fastPayload,FRAME} from '../lib/kwgt-fast.mjs';
test('packed frames preserve actual prices and points, with separated clock ticks for clustered dates',()=>{
 const t=1795975800,c={my:['cpu'],categories:{},periods:{'1H':3600,'1D':86400,'7D':604800,'1M':2592000,'6M':15552000}},state={series:{my_cpu:[{t:t-60,v:1324.03},{t,v:1324.03}],my_total:[{t,v:1324.03}]}},data={generated:t,updated:'date',my_cpu_valid:1,my_cpu_value:'1 324,03 zł',my_cpu_observed:'date',my_cpu_coverage:'3 sklepy',my_total_valid:1,my_total_value:'1 324,03 zł'};
 const native=kwgtPayload(c,state,data,'my'),fast=fastPayload(c,state,native,'my');
 assert.equal(fast.summary.split('|')[1],data.my_cpu_value);
 for(const period of Object.keys(c.periods))for(let w=0;w<3;w++){
  const f=fast['cpu_'+period+'_w'+w].split('|');assert.equal(f.length,FRAME.length);assert.equal(f[FRAME.value],data.my_cpu_value);assert.equal(Number(f[FRAME.n]),native['my_cpu_'+period+'_w'+w+'_n']);
  if(w!==2){assert.equal(new Set(f.slice(FRAME.tick,FRAME.tick+4)).size,4);assert.deepEqual(f.slice(FRAME.tickX,FRAME.tickX+4).map(Number),[0,.333333,.666667,1])}
  else assert.deepEqual(f.slice(FRAME.tick,FRAME.tick+4),['','','','']);
  for(let i=0;i<15;i++){assert.equal(f[FRAME.point+i*3+2],native['my_cpu_'+period+'_w'+w+'_detail'+i]);assert.ok(Math.abs(Number(f[FRAME.point+i*3])-native['my_cpu_'+period+'_w'+w+'_x'+i])<.000001)}
 }
 assert.ok(Math.max(...Object.values(fast).filter(v=>typeof v==='string').map(v=>v.length))<2000);
});
