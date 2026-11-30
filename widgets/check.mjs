import fs from 'node:fs';import assert from 'node:assert/strict';import {parse,run} from './kode-subset.mjs';
let evaluations=0,actions=0,offlineActions=0;
for(const name of ['MyPC','PCMarket']){
 const p=JSON.parse(fs.readFileSync(`widgets/${name}-v9.preset.json`)),g=p.preset_root.globals_list,mods=p.preset_root.viewgroup_items,group=name==='MyPC'?'my':'market';
 assert.equal(p.preset_info.release,382619510);assert.equal(p.preset_root.internal_type,'RootLayerModule');assert.ok(!mods.some(m=>JSON.stringify(m).includes('wg(')));assert.equal(Object.values(g).filter(v=>v.value.includes('wg(')).length,2);
 const data=JSON.parse(fs.readFileSync(`public/kwgt-v9-${group}.json`)),items=group==='my'?['total','cpu','gpu','ram','board','ssd','cooler','psu','case']:['ram4','ram5','gpuamd','gpunv','cpuamd','cpuintel','ssd','boards'];
 const formulas=mods.flatMap(m=>Object.entries(m.internal_formulas||{}).map(([key,value])=>({key,ast:parse(value)})));
 for(const page of ['1','2'])for(const item of items)for(const period of ['1H','1D','7D','1M'])for(const window of ['0','1','2'])for(let point=0;point<15;point++){
  g.view.value=page+':'+item+':'+point;g.range.value=period+':'+window;const cache=new Map();
  for(const {key,ast}of formulas){const v=run(ast,g,data,[],cache);assert.notEqual(v,undefined);if(key.startsWith('position_')||key.startsWith('shape_')&&key!=='shape_path')assert.ok(Number.isFinite(Number(v)));evaluations++;}
  const visible=[];
  for(const m of mods.filter(m=>m.internal_events)){
   const resolved=k=>m.internal_formulas?.[k]?run(parse(m.internal_formulas[k]),g,data,[],cache):m[k];const w=+resolved('shape_width'),h=+resolved('shape_height');if(w<=0||h<=0)continue;
   const x=+resolved('position_offset_x'),y=+resolved('position_offset_y');assert.ok(x-w/2>=-280&&x+w/2<=280&&y-h/2>=-280&&y+h/2<=280);visible.push({x,y,w,h});
   for(const e of m.internal_events){const next=e.switch_text.startsWith('$')?String(run(parse(e.switch_text),g,data,[],cache)):e.switch_text;assert.ok(['view','range'].includes(e.switch));if(e.switch==='view')assert.match(next,/^[12]:(total|cpu|gpu|ram|board|ssd|cooler|psu|case|ram4|ram5|gpuamd|gpunv|cpuamd|cpuintel|boards):-?\d+$/);else assert.match(next,/^(1H|1D|7D|1M):[012]$/);actions++;}
  }
  for(let a=0;a<visible.length;a++)for(let b=a+1;b<visible.length;b++){const A=visible[a],B=visible[b];assert.ok(Math.abs(A.x-B.x)>=(A.w+B.w)/2||Math.abs(A.y-B.y)>=(A.h+B.h)/2,'Overlapping touch areas');}
 }
 g.view.value='2:'+items[0]+':14';g.range.value='1D:0';
 for(const error of ['HTTP 503','Not found!','',String(data.generated-21601),String(data.generated+301)]){
  const offline={...data,summary:error,[items[0]+'_1D_w0']:error};
  for(const page of ['1','2']){
   g.view.value=page+':'+items[0]+':14';const cache=new Map();
   for(const {key,ast}of formulas){const v=run(ast,g,offline,[],cache);assert.notEqual(v,undefined);if(key.startsWith('position_'))assert.ok(Number.isFinite(Number(v)));}
   assert.equal(+cache.get('fresh'),0,error);
   for(const m of mods.filter(m=>m.internal_events))for(const e of m.internal_events){const next=e.switch_text.startsWith('$')?String(run(parse(e.switch_text),g,offline,[],cache)):e.switch_text;assert.ok(!/NaN|undefined|Infinity/.test(next),next);if(e.switch==='view')assert.match(next,/^[12]:[a-z0-9]+:(\d|1[0-4])$/);offlineActions++;}
  }
 }
 console.log(name,'formulas, actions, non-overlapping hitboxes and offline fallback OK');
}
fs.writeFileSync('widgets/local-check.json',JSON.stringify({evaluations,actions,offlineActions,nativeAndroidTest:false,release:382619510},null,2));console.log({evaluations,actions,offlineActions});
