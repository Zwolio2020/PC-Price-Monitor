import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {parseSource} from './lib/providers.mjs';import {emptyState,signature,snapshot,payload,periodView,stamp} from './lib/model.mjs';import {chart} from './lib/chart.mjs';
import {kwgtPayload} from './lib/kwgt-v8.mjs';
import {fastPayload} from './lib/kwgt-fast.mjs';
import {intervalPayload} from './lib/kwgt-v9.mjs';
import {migrateMySsd} from './lib/migrate-my-ssd.mjs';
import {withDirectSources} from './lib/direct-sources.mjs';
import {widgetData} from './lib/widget-panel.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
export function nextDue(source,state){if(!state)return 0;if(state.error)return state.lastAttempt+(state.status===403||state.status===429?21600:3600);const oldest=state.offers?.length?Math.min(...state.offers.map(o=>o.sourceAt)):state.lastAttempt;return Math.max(state.lastAttempt+60,Math.min(state.lastAttempt+source.intervalSeconds,oldest+source.staleSeconds*5/6))}
const save=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2));fs.renameSync(file+'.tmp',file)};
export async function run({dir=root,request=fetch,force=false,clock=()=>Math.floor(Date.now()/1000),delay=1200,limit=Infinity,maxDuration=420}={}){
 const basket=JSON.parse(fs.readFileSync(path.join(dir,'config.json'))),statePath=path.join(dir,'state.json');
 migrateMySsd(dir,clock);
 const state=fs.existsSync(statePath)?JSON.parse(fs.readFileSync(statePath)):emptyState(basket);if(state.signature!==signature(basket))throw Error('Zmieniono metodę lub koszyk: zachowaj state.json i rozpocznij nową historię.');
 const extra=path.join(dir,'direct-sources.json');
 const c=fs.existsSync(extra)?withDirectSources(basket,JSON.parse(fs.readFileSync(extra))):basket;
 let attempted=0,success=0;const known=new Set(),details=[],started=clock();
 for(const [id,product]of Object.entries(c.products))for(const source of product.sources){
  if(clock()-started>=maxDuration)break;
  if(known.has(source.url))continue;known.add(source.url);const t=clock();if(!force&&t<nextDue(source,state.sources[source.url])||attempted>=limit)continue;attempted++;
  try{
   const r=await request(source.url,{signal:AbortSignal.timeout(20000),headers:{'User-Agent':'PCWidgets-personal-price-monitor/8.0'}});const code=r.status;
   if(!r.ok){const e=Error('HTTP '+code);e.status=code;throw e}
   if(new URL(r.url).hostname!==new URL(source.url).hostname)throw Error('Nieoczekiwana zmiana domeny');
   const html=await r.text();if(Buffer.byteLength(html)>6*1024*1024)throw Error('Strona przekracza limit rozmiaru');
   const checkedAt=clock(),offers=parseSource(html,source,product,checkedAt);
   state.sources[source.url]={lastAttempt:checkedAt,status:code,error:null,offers};state.lastSuccess=checkedAt;success++;
   details.push({model:id,shop:source.shop,status:code,offers:offers.length});console.log('OK',id,source.shop,offers.length+' ofert');
  }catch(e){state.sources[source.url]={lastAttempt:clock(),status:e.status||null,error:e.message,code:e.code||null,offers:[]};details.push({model:id,shop:source.shop,error:e.message});console.log('BRAK',id,source.shop,e.message)}
  if(delay)await new Promise(r=>setTimeout(r,delay));
 }
 const t=clock();state.run={at:t,attempted,success,status:attempted===0?'cached':success===0?'error':success<attempted?'partial':'ok'};
 const items=snapshot(c,state,t),data=payload(c,state,items,t),pub=path.join(dir,'public');
 // Each Git commit publishes the complete state + payload + images together.
 for(const [id,item]of Object.entries(items))for(const [period,seconds]of Object.entries(c.periods)){
  const view=periodView(state.series[id]||[],t,seconds),file=path.join(pub,'chart',id,period+'.png');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,chart(data[id+'_valid']?state.series[id]||[]:[],view.end??t,seconds,data[id+'_valid']?view.delta:null,seconds<=3600?1800:93600));
 }
 save(path.join(pub,'source-status.json'),{generated:t,lastSuccess:stamp(state.lastSuccess),run:state.run,checks:details,models:Object.fromEntries(Object.entries(items).map(([id,p])=>[id,{valid:p.valid,price:p.price,groups:p.groups,shops:p.shops,sourceAt:p.sourceAt,selected:p.selected,errors:p.errors}]))});
 save(path.join(pub,'data.json'),data);
 const groupFile=path.join(dir,'widget-groups.json');
 const widget=fs.existsSync(groupFile)?widgetData(c,state,JSON.parse(fs.readFileSync(groupFile)),t):{state,data};
 if(widget.items)save(path.join(pub,'widget-sources.json'),{generated:t,models:widget.items});
 for(const group of ['my','market']){
  const native=kwgtPayload(c,state,data,group);
  save(path.join(pub,'kwgt-'+group+'.json'),native);
  // Minified file; the phone extracts only a small string for the visible frame.
  fs.writeFileSync(path.join(pub,'kwgt-fast-'+group+'.json'),JSON.stringify(fastPayload(c,state,native,group)));
  fs.writeFileSync(path.join(pub,'kwgt-v9-'+group+'.json'),JSON.stringify(intervalPayload(c,widget.state,widget.data,group)));
 }
 save(statePath,state);
 console.log(data.status,JSON.stringify(state.run));return {state,data,items};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))run({force:process.argv.includes('--force'),limit:process.argv.includes('--export-only')?0:Infinity}).catch(e=>{console.error(e);process.exitCode=1});
