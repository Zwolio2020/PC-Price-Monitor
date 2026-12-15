import test from 'node:test';
import assert from 'node:assert/strict';
import {panelConfig,panelSnapshot} from '../lib/widget-panel.mjs';
import {withDirectSources} from '../lib/direct-sources.mjs';
import {emptyState} from '../lib/model.mjs';
import {intervalPayload} from '../lib/kwgt-v9.mjs';
import config from '../config.json' with {type:'json'};
import groups from '../widget-groups.json' with {type:'json'};
import direct from '../direct-sources.json' with {type:'json'};

test('fixed panels include all models and only the cooler has one group',()=>{
 const full=withDirectSources(config,direct);
 const c=panelConfig(full,groups);
 assert.equal(Object.keys(c.products).length,128);
 for(const [id,p] of Object.entries(c.products)){
  assert.ok(p.minGroups>=(id==='pc_cooler'?1:2));
  assert.equal(p.minGroups,new Set(p.panel).size);
 }
 assert.throws(()=>panelConfig(config,{...groups,pc_board:['EURO','EURO']}));
 assert.throws(()=>panelConfig(config,{...groups,pc_board:['EURO']}));
 assert.throws(()=>withDirectSources(config,[{...direct[0],gtin:'wrong'}]));
 assert.throws(()=>withDirectSources(config,[direct[0],direct[0]]));
 assert.throws(()=>withDirectSources(config,[{...direct[0],url:'https://example.org/'}]));
 assert.equal(config.products.pc_board.minGroups,3);
});

test('same groups give stable prices, unrelated sellers cannot move the chart or fill missing data',()=>{
 const t=1797351083;
 const c={my:['cpu'],parts:{cpu:{priceKey:'p'}},categories:{test:{members:['p']}},
  products:{p:{minGroups:3,sources:[{url:'a',staleSeconds:7200}]}}};
 const state=emptyState(c),panel={p:['EURO','morelenet']};
 const offer=(shop,price,at=t)=>({shop,price,sourceAt:at,checkedAt:at});
 const offers=[offer('RTV EURO AGD',120),offer('OleOle',100),offer('Morele.net',140)];
 state.sources.a={offers};
 const first=panelSnapshot(c,state,panel,t);
 assert.equal(first.items.my_total.price,120);
 assert.equal(first.items.market_test.price,100);
 offers.push(offer('Other',500,t+1));
 panelSnapshot(c,state,panel,t+1);
 assert.equal(state.widgetPanel.series.my_total.length,1);
 offers.pop(); offers.pop();
 assert.equal(panelSnapshot(c,state,panel,t+2).items.my_total.valid,false);
 offers.push(offer('Morele.net',164,t+3600));
 const next=panelSnapshot(c,state,panel,t+3600);
 assert.equal(next.items.my_total.price,132);
 assert.equal(Math.round(next.items.market_test.price),110);
 assert.deepEqual(state.series,{});
 const frame=intervalPayload(c,next.view,{generated:t+3600},'my').total_1H_w0.split('|');
 assert.equal(frame[2],'+10,00%');
 assert.notEqual(frame[68],'M0 0');
 assert.throws(()=>panelSnapshot(c,state,{p:['EURO','other']},t+3601));
});

test('small moves have distinct axis values and neutral rounded zero',()=>{
 const t=1797351083,c={my:[],categories:{}};
 const series={my_total:[{t:t-3600,v:11000,basis:'a'},{t,v:11000.01,basis:'a'}]};
 const f=intervalPayload(c,{series},{generated:t},'my').total_1H_w0.split('|');
 assert.equal(new Set(f.slice(6,10)).size,4);
 assert.equal(f[2],'0,00%');
 assert.equal(f[3],'#FF94A3B8');
});

test('7D compares real quotes on the right Warsaw date despite a different collection hour',async()=>{
 const {calendarWeek}=await import('../lib/widget-panel.mjs');
 const t=Date.parse('2026-12-15T16:00Z')/1000;
 const quote=(hours,v,basis='a')=>({t:t-hours*3600,v,basis});
 assert.equal(calendarWeek([quote(162,100),quote(0,110)],t),10);
 assert.equal(calendarWeek([quote(161,100),quote(0,110)],t),null);
 assert.equal(calendarWeek([quote(162,100,'b'),quote(0,110)],t),null);
});
