import test from 'node:test';import assert from 'node:assert/strict';
import {bucketStart,shiftBucket,intervalWindow,intervalPayload,segmentPaths,INTERVALS} from '../lib/kwgt-v9.mjs';
const sec=s=>Date.parse(s)/1000;
test('native line polygons are green on decrease, red on increase, gray unchanged; break at gaps and source changes without adding points',()=>{
 const points=[{slot:0,v:100,basis:'a'},{slot:1,v:90,basis:'a'},{slot:2,v:95,basis:'a'},{slot:3,v:95,basis:'a'},{slot:5,v:90,basis:'a'},{slot:6,v:80,basis:'b'}],paths=segmentPaths(points,70,110);
 for(const kind of ['down','up','flat']){assert.equal((paths[kind].match(/Z/g)||[]).length,1);assert.match(paths[kind],/^M[-\d.]+ [-\d.]+L/);}
 assert.deepEqual(segmentPaths([points[0]],70,110),{down:'M0 0',up:'M0 0',flat:'M0 0'});
});
test('Warsaw calendar buckets respect DST, Monday weeks, varying month lengths',()=>{
 const spring=bucketStart(sec('2026-03-29T12:00Z'),'1D');assert.equal(new Date(spring*1000).toISOString(),'2026-03-28T23:00:00.000Z');assert.equal(shiftBucket(spring,'1D',1)-spring,23*3600);
 const fall=bucketStart(sec('2026-10-25T12:00Z'),'1D');assert.equal(shiftBucket(fall,'1D',1)-fall,25*3600);
 assert.equal(new Date(bucketStart(sec('2026-11-29T20:00Z'),'7D')*1000).toISOString(),'2026-11-22T23:00:00.000Z');
 assert.equal(new Date(shiftBucket(bucketStart(sec('2026-03-20T12:00Z'),'1M'),'1M',-1)*1000).toISOString(),'2026-01-31T23:00:00.000Z');
 const hour1=bucketStart(sec('2026-10-25T00:30Z'),'1H'),hour2=bucketStart(sec('2026-10-25T01:30Z'),'1H');assert.notEqual(hour1,hour2);
});
test('one last real observation per bucket, no invented empty days, current point may update, older pages do not overlap',()=>{
 const now=sec('2026-11-30T12:00Z'),series=[{t:now-4*86400,v:100,basis:'a'},{t:now-4*86400+3600,v:99,basis:'a'},{t:now-2*86400,v:98,basis:'a'},{t:now,v:97,basis:'a'},{t:now+1,v:1,basis:'a'}];
 const v=intervalWindow(series,now,'1D');assert.equal(v.points.length,3);assert.equal(v.points[0].v,99);assert.equal(v.points.at(-1).v,97);assert.deepEqual(v.points.map(p=>p.slot),[10,12,14]);assert.equal(v.delta,100*(97/99-1));
 assert.equal(intervalWindow(series,now,'1D',1).points.length,0);assert.equal(intervalWindow(series,now,'1D',0).start,intervalWindow(series,now,'1D',1).finish);
 assert.equal(intervalWindow([...series,{t:now-1,v:1,basis:'b'}].filter(p=>p.t!==now),now,'1D').sameBasis,false);
});
test('monthly chart never pads history and v9 feed preserves raw series, exposes all selectors and fixed frame fields',()=>{
 const t=sec('2026-11-30T12:00Z'),c={my:['cpu'],categories:{ram4:{members:['x']}}},state={series:{my_cpu:[{t,v:100,basis:'a'}],my_total:[{t,v:100,basis:'a'}],market_ram4:[{t,v:100,basis:'a'}]}},before=structuredClone(state),data={generated:t,my_cpu_valid:1,my_cpu_value:'100 zł',my_cpu_observed:'date',my_total_valid:1,my_total_value:'100 zł',market_ram4_valid:1,market_ram4_value:'100 pkt'};
 for(const group of ['my','market']){const out=intervalPayload(c,state,data,group);assert.equal(out.feed_version,9);for(const item of group==='my'?['cpu','total']:['ram4'])for(const interval of INTERVALS)for(let w=0;w<3;w++){const f=out[item+'_'+interval+'_w'+w].split('|');assert.equal(f.length,70);assert.equal(+f[5],w===0?1:0);assert.equal(f[18],w===0?'1':'0');assert.ok(f.every(Boolean));if(w===0){assert.equal(f[2],'1 pomiar');assert.match(f[64],/Bieżący/);}else{assert.equal(f[2],'Koniec');assert.match(f[64],/Brak starszych/);assert.match(f[65],/Wróć/);}for(let i=0;i<15;i++){assert.ok(+f[18+i*3]>=0&&+f[18+i*3]<=1);assert.ok(+f[19+i*3]>=0&&+f[19+i*3]<=1);}}}
 assert.deepEqual(state,before);
});

test('published v9 renders last verified figures and suppresses unmatched comparisons without inventing new samples',()=>{
 const t=sec('2026-12-07T21:40Z'),old=t-3*86400,c={my:['board'],categories:{}},state={series:{my_board:[{t:old-86400,v:100,basis:'a'},{t:old,v:110,basis:'b'}],my_total:[{t:old,v:440,basis:'a'}]}};
 const original=structuredClone(state),out=intervalPayload(c,state,{generated:t,my_board_valid:0,my_total_valid:0},'my');
 const f=out.board_1D_w0.split('|'),summary=out.summary.split('|');
 assert.equal(summary[1],'110,00 zł*');assert.equal(summary[4],'440,00 zł*');
 assert.match(summary.at(-1),/1\/1 części • 1 z historii/);
 assert.equal(f.length,70);assert.equal(f[1],'110,00 zł*');assert.equal(f[2],'—');
 assert.equal(f[5],'2');assert.match(f[63],/Ostatni pomiar/);assert.match(f[64],/zmieniły się źródła/);
 assert.equal(f[68],'M0 0');assert.deepEqual(state,original);
 const hour=out.board_1H_w0.split('|');assert.equal(hour[2],'Inny zakres');assert.match(hour[64],/^Pokazano 04\.12/);assert.equal(hour[5],'1');assert.match(hour[20],/^04\.12\.2026/);
});

test('both installed widgets show the fixed start in caption field 63 without changing window deltas or the frame layout',()=>{
 const t=sec('2026-12-07T21:40Z'),c={my:['gpu','missing'],categories:{ram4:{},ssd:{}}};
 const state={initialMyPrices:{my_gpu:{t:t-200*86400,v:2250.5}},bases:{ram4:[10,20]},series:{my_gpu:[{t:t-7200,v:3000,basis:'a'},{t,v:3300,basis:'a'}],my_total:[{t:t-7200,v:6000,basis:'a'}],market_ram4:[{t,v:105,basis:'a'}]}};
 const data={generated:t,my_gpu_valid:1,my_gpu_value:'3300,00 zł',my_gpu_coverage:'3 sklepy',market_ram4_valid:1,market_ram4_value:'105 pkt',market_ram4_coverage:'15/15 modeli'};
 const my=intervalPayload(c,state,data,'my'),market=intervalPayload(c,state,data,'market');
 for(let w=0;w<3;w++){assert.match(my['gpu_1H_w'+w].split('|')[63],/^Start: 2250,50 zł · 3 sklepy$/);assert.match(market['ram4_1H_w'+w].split('|')[63],/^Start: 100 pkt · 15\/15 modeli$/);}
 const f=my.gpu_1H_w0.split('|');assert.equal(f.length,70);assert.equal(f[2],'+10,00%');
 assert.match(my.total_1D_w0.split('|')[63],/^Start: 6000,00 zł · \* Ostatni pomiar/);
 assert.equal(my.missing_1D_w0.split('|')[63],'—');assert.equal(market.ssd_1D_w0.split('|')[63],'—');
});

test('older page skips a gap without replaying recent history or inventing a connecting line',()=>{
 const now=sec('2026-12-11T01:47Z'),old=now-31*86400,c={my:['cpu'],categories:{gpuamd:{}}};
 const series=[{t:old,v:100,basis:'a'},{t:now-86400,v:200,basis:'a'},{t:now,v:210,basis:'a'}];
 const state={series:{my_cpu:series,market_gpuamd:series}},before=structuredClone(state);
 for(const [group,key] of [['my','cpu'],['market','gpuamd']]){
  const out=intervalPayload(c,state,{generated:now},group);
  const frames=[0,1,2].map(w=>out[key+'_1D_w'+w].split('|'));
  assert.equal(frames[0][2],'+5,00%');
  assert.equal(frames[1][2],'1 pomiar');
  assert.match(frames[1][64],/^Po przerwie/);
  assert.match(frames[1][20],/^10\.11\.2026/);
  assert.deepEqual(frames[1].slice(67),['M0 0','M0 0','M0 0']);
  assert.equal(frames[2][2],'Koniec');
  assert.equal(frames[2][5],'0');
 }
 assert.deepEqual(state,before);
});

test('with no recent points the hour range can show explicitly dated archive observations only',()=>{
 const now=sec('2026-12-11T01:47Z'),older=now-4*86400;
 const c={my:['ssd','empty'],categories:{}},state={series:{my_ssd:[{t:older-3600,v:100,basis:'old'},{t:older,v:101,basis:'old'},{t:now+1,v:200,basis:'bad'}],my_empty:[{t:now+1,v:150,basis:'bad'},{t:now,v:0,basis:'bad'}]}};
 const out=intervalPayload(c,state,{generated:now},'my');
 const archive=out.ssd_1H_w0.split('|');
 assert.equal(archive[2],'Inny zakres');assert.equal(archive[5],'2');
 assert.match(archive[64],/Pokazano 06\.12, \d\d:\d\d – 07\.12/);
 assert.match(archive[20],/^07\.12\.2026/);assert.match(archive[23],/^07\.12\.2026/);
 assert.equal(archive[1],'101,00 zł*');
 assert.notEqual(archive[68],'M0 0');
 for(let w=0;w<3;w++){
  const empty=out['empty_1D_w'+w].split('|');
  assert.equal(empty.length,70);assert.ok(empty.every(Boolean));
  assert.equal(empty[2],'0 pom.');assert.equal(empty[5],'0');
  assert.deepEqual(empty.slice(6,10),['—','—','—','—']);
  assert.deepEqual(empty.slice(67),['M0 0','M0 0','M0 0']);
  assert.equal(empty[64],'Brak pomiarów w tym oknie');
 }
});

test('older GPU and DDR4 history fills the plot, joining the newest page at its first point',()=>{
 const now=sec('2026-12-16T01:55Z'), c={my:['gpu'],categories:{ram4:{}}};
 const series=Array.from({length:17},(_,i)=>({t:now-(16-i)*86400,v:i===1?98:100+i,basis:'a'}));
 const state={series:{my_gpu:series,market_ram4:series}};
 for(const [group,item] of [['my','gpu'],['market','ram4']]){
  const out=intervalPayload(c,state,{generated:now},group);
  const [latest,older,end]=[0,1,2].map(w=>out[item+'_1D_w'+w].split('|'));
  assert.equal(latest[5],'15');
  assert.equal(older[5],'3');
  assert.equal(older[26],latest[20]);
  assert.equal(older[10],'30.11');
  assert.equal(older[13],'02.12');
  assert.deepEqual([older[18],older[21],older[24]],['0','0.5','1']);
  assert.equal(older[2],'+2,00%');
  assert.match(older[67],/L50\./);
  assert.match(older[68],/L100\./);
  assert.equal(end[5],'0');
  assert.equal(end[2],'Koniec');
 }
});

test('both older pages share exactly one boundary across a DST change and keep internal gaps',()=>{
 const now=sec('2026-04-03T10:00Z'),c={my:['gpu'],categories:{}};
 const series=Array.from({length:33},(_,i)=>({t:now-(32-i)*86400,v:200+i,basis:'a'})).filter((_,i)=>i!==2);
 const out=intervalPayload(c,{series:{my_gpu:series}},{generated:now},'my');
 const [a,b,d]=[0,1,2].map(w=>out['gpu_1D_w'+w].split('|'));
 assert.deepEqual([a[5],b[5],d[5]],['15','15','4']);
 assert.equal(a[20],b[62]);
 assert.equal(b[20],d[29]);
 assert.deepEqual([d[18],d[21],d[24],d[27]],['0','0.25','0.75','1']);
 assert.equal(d[68].split('Z').length-1,2);
});
