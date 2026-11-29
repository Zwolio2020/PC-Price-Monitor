import test from 'node:test';import assert from 'node:assert/strict';
import {aggregate,shopGroup} from '../lib/providers.mjs';import {periodView,append,samplePoints,emptyState} from '../lib/model.mjs';import {nextDue} from '../collect.mjs';
import {chart} from '../lib/chart.mjs';
const t=2000000000;
test('average is arithmetic mean of group minima, not median',()=>{
 const sources=[{url:'a',staleSeconds:129600},{url:'b',staleSeconds:7200}];
 const offer=(shop,price,sourceAt=t,via='CenyPC')=>({shop,price,sourceAt,checkedAt:t,via});
 const states={a:{offers:[offer('Morele.net',100),offer('Komputronik',200),offer('x-kom',500),offer('al.to',550),offer('Neonet',510)]},b:{offers:[offer('Morele.net',130,t+1,'direct')]}};
 const p=aggregate({sources,minGroups:3},states,t+1);assert.equal(p.price,276.67);assert.equal(p.groups.length,3);assert.equal(p.selected.filter(x=>x.shop==='Morele.net')[0].price,130);
});
test('related brands have a single group weight',()=>{assert.equal(shopGroup('x-kom'),shopGroup('Neonet'));assert.equal(shopGroup('Media Expert'),shopGroup('Avans'));assert.equal(shopGroup('RTV EURO AGD'),shopGroup('OleOle'));assert.equal(shopGroup('Alsen'),shopGroup('Kakto'))});
test('similar substrings do not merge unrelated retailers',()=>{assert.notEqual(shopGroup('FoxKomputer'),shopGroup('x-kom'));assert.notEqual(shopGroup('Electrocity'),shopGroup('Electro'));assert.equal(shopGroup('FoxKomputer'),'foxkomputer')});
test('no price with insufficient, stale or failed sources',()=>{
 const p={minGroups:2,sources:[{url:'a',staleSeconds:7200}]};for(const state of [{offers:[]},{offers:[{shop:'A',price:1,sourceAt:t-8000,checkedAt:t}]},{error:'503',offers:[{shop:'A',price:1,sourceAt:t,checkedAt:t}]}])assert.equal(aggregate(p,{a:state},t).valid,false);
});
test('confirmed direct stock outage suppresses that group in an older comparison',()=>{
 const p={minGroups:2,sources:[{shop:'CenyPC',url:'a',staleSeconds:129600},{shop:'Morele.net',url:'b',staleSeconds:7200}]};const a={offers:[{shop:'Morele.net',price:100,sourceAt:t-60,checkedAt:t},{shop:'Komputronik',price:200,sourceAt:t-60,checkedAt:t}]};assert.equal(aggregate(p,{a},t).valid,true);
 assert.equal(aggregate(p,{a,b:{error:'Produkt niedostępny',code:'UNAVAILABLE',lastAttempt:t}},t).valid,false);
});
test('restart cannot create a synthetic historical observation',()=>{const state=emptyState({});const p={price:100,basis:'same',token:'observation-1',sourceAt:t};assert.equal(append(state,'a',p,t),true);assert.equal(append(state,'a',p,t+3600),false);assert.equal(state.series.a.length,1)});
for(const seconds of [3600,86400,604800,2592000,15552000])test(seconds+' period uses real last measurement and comparable baseline',()=>{
 const s=[{t:t-seconds,v:100,basis:'same'},{t,v:80,basis:'same'}];const v=periodView(s,t+4*3600,seconds);assert.ok(Math.abs(v.delta+20)<1e-8);assert.equal(v.end,t);assert.equal(periodView([{...s[0],basis:'different'},s[1]],t,seconds).delta,null);
});
test('empty, short and future-only histories have no made-up percentage',()=>{for(const s of [[],[{t,v:100}],[{t:t+1,v:100}]])assert.equal(periodView(s,t,86400).delta,null)});
test('downsampling preserves actual timestamps, endpoints and extrema',()=>{const s=Array.from({length:1000},(_,i)=>({t:i,v:i===431?-10:i===79?9000:100+i%17})),r=samplePoints(s);assert.ok(r.length<=60);assert.equal(r[0],s[0]);assert.equal(r.at(-1),s.at(-1));assert.ok(r.includes(s[431])&&r.includes(s[79]));assert.ok(r.every(p=>s.includes(p)))});
test('source scheduling distinguishes 15 min reads, daily comparisons and block backoff',()=>{const source={intervalSeconds:900,staleSeconds:7200},s={lastAttempt:t,offers:[{sourceAt:t}]};assert.equal(nextDue(source,s),t+900);assert.equal(nextDue({...source,intervalSeconds:86400,staleSeconds:129600},s),t+86400);assert.equal(nextDue(source,{...s,error:'HTTP 403',status:403}),t+21600);assert.equal(nextDue(source,{...s,error:'HTTP 503',status:503}),t+3600)});
test('hourly PNG excludes an older out-of-window baseline and shows the real first dot',()=>{
 const series=[{t:t-4000,v:9000,basis:'same'},{t,v:100,basis:'same'}];
 assert.equal(periodView(series,t,3600).delta,null);
 assert.deepEqual(chart(series,t,3600,null),chart([series[1]],t,3600,null));
 assert.notDeepEqual(chart([series[1]],t,3600,null),chart([],t,3600,null));
});
