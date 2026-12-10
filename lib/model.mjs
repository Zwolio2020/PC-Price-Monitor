import crypto from 'node:crypto';
import {aggregate} from './providers.mjs';
export const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const stamp=t=>t?new Date(t*1000).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'brak pomiaru';
export const money=v=>v.toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł';
const paint=d=>d===null||d===0?'#FF8B98AE':d<0?'#FF53D69A':'#FFFF727D';
export function signature(c){return hash(c)};
export function emptyState(c){return {schema:2,signature:signature(c),sources:{},series:{},bases:{},run:null,lastSuccess:null};}
export function append(state,id,record,t){
 const series=state.series[id]??=[];const last=series.at(-1);
 if(last?.token===record.token)return false;
 if(last&&last.t>=t)return false;
 series.push({t,v:record.price,basis:record.basis,token:record.token,observedMin:record.sourceAt});
 return true;
}
export function snapshot(c,state,t){
 const products=Object.fromEntries(Object.entries(c.products).map(([id,p])=>[id,aggregate(p,state.sources,t)]));
 const items={};
 for(const key of c.my){const p=products[c.parts[key].priceKey];items['my_'+key]={...p,name:c.parts[key].name,basis:hash(p.groups),token:hash(p.selected.map(o=>[o.group,o.price,o.sourceAt]))};}
 const parts=c.my.map(k=>items['my_'+k]);const valid=parts.every(p=>p.valid);
 items.my_total={valid,price:valid?parts.reduce((s,p)=>s+Math.round(p.price*100),0)/100:null,name:'Cały zestaw',groups:[...new Set(parts.flatMap(p=>p.groups))],shops:[...new Set(parts.flatMap(p=>p.shops))],selected:parts.flatMap(p=>p.selected),errors:parts.flatMap(p=>p.errors),sourceAt:valid?Math.min(...parts.map(p=>p.sourceAt)):null,basis:hash(parts.map(p=>p.basis)),token:hash(parts.map(p=>p.token))};
 for(const [key,cat]of Object.entries(c.categories)){
  const parts=cat.members.map(id=>products[id]),valid=parts.every(p=>p.valid);
  if(valid)state.bases[key]??=parts.map(p=>p.price);
  items['market_'+key]={valid,price:valid?100*parts.reduce((s,p,i)=>s+p.price/state.bases[key][i],0)/parts.length:null,name:cat.name||key,groups:[...new Set(parts.flatMap(p=>p.groups))],shops:[...new Set(parts.flatMap(p=>p.shops))],selected:parts.flatMap(p=>p.selected),errors:parts.flatMap(p=>p.errors),sourceAt:valid?Math.min(...parts.map(p=>p.sourceAt)):null,basis:hash(parts.map(p=>p.groups)),token:hash(parts.map(p=>p.selected.map(o=>[o.group,o.price,o.sourceAt]))),modelCount:parts.filter(p=>p.valid).length,modelTotal:parts.length};
 }
 for(const [id,item]of Object.entries(items)){if(item.valid)append(state,id,item,t)}
 // Keep the first real MY PC quote even after the rolling chart history is trimmed.
 const initial=state.initialMyPrices??={};
 for(const id of ['my_total',...c.my.map(key=>'my_'+key)]){
  const first=(state.series[id]||[]).find(p=>p.t<=t&&Number.isFinite(p.v)&&p.v>0);
  if(first)initial[id]??={t:first.t,v:first.v};
 }
 for(const [id,series]of Object.entries(state.series))state.series[id]=series.filter(p=>p.t>=t-190*86400);
 return items;
}
export function periodView(series,t,seconds,changeAt){
 const accepted=series.filter(p=>p.t<=t&&Number.isFinite(p.v)&&p.v>0),last=accepted.at(-1);
 if(!last||t-last.t>129600)return {end:null,delta:null,points:[],comparable:false};
 const target=last.t-seconds,tolerance=Math.min(7200,seconds/10),base=accepted.filter(p=>p.t<=target&&target-p.t<=tolerance).at(-1);
 const points=accepted.filter(p=>p.t>=target);if(base&&base.t<target)points.unshift(base);
 const compositionChanged=!!changeAt&&(points[0]?.t<changeAt&&last.t>=changeAt||!!base&&base.t<changeAt&&last.t>=changeAt);
 const comparable=!!base&&base.basis===last.basis&&!compositionChanged;
 return {end:last.t,delta:comparable?100*(last.v/base.v-1):null,points,comparable,compositionChanged};
}
export function samplePoints(points,limit=60){
 if(points.length<=limit)return points;
 const chosen=new Set([0,points.length-1]);
 let min=0,max=0;points.forEach((p,i)=>{if(p.v<points[min].v)min=i;if(p.v>points[max].v)max=i});chosen.add(min);chosen.add(max);
 for(let i=1;chosen.size<limit&&i<limit*2;i++)chosen.add(Math.round(i*(points.length-1)/(limit-1)));
 return [...chosen].sort((a,b)=>a-b).slice(0,limit).map(i=>points[i]);
}
export function payload(c,state,items,t){
 const historyStarted=Object.values(state.series).reduce((min,series)=>series.reduce((m,p)=>Math.min(m,p.t),min),Infinity);
 const data={schema:1,feed_version:2,generated:t,attempt:state.run?.at||0,updated:stamp(state.lastSuccess),market_updated:stamp(state.lastSuccess),collector_status:state.run?.status||'not_started',last_attempt:stamp(state.run?.at),last_success:stamp(state.lastSuccess),method:'Średnia grup sklepów',source:'CenyPC + bezpośrednie strony sklepów',history_started:historyStarted,source_report:'source-status.json'};
 if(!Number.isFinite(data.history_started))data.history_started=null;
 data.method_version=c.method;
 const activeSources=new Set(Object.values(c.products).flatMap(p=>p.sources.map(s=>s.url)));
 const sourceStates=Object.entries(state.sources).filter(([url])=>activeSources.has(url));
 if(sourceStates.some(([,s])=>s.error)&&data.collector_status!=='error')data.collector_status='partial';
 const marketReads=sourceStates.filter(([url,s])=>new URL(url).hostname==='cenypc.pl'&&!s.error).map(([,s])=>s.lastAttempt);
 data.market_updated=stamp(marketReads.length?Math.max(...marketReads):null);
 for(const [id,item]of Object.entries(items)){
  const series=state.series[id]||[],last=series.filter(p=>p.t<=t).at(-1),valid=item.valid&&!!last&&t-last.t<=129600;
  const fmt=v=>id.startsWith('market_')?v.toFixed(2).replace('.',',')+' pkt':money(v);
  data[id+'_valid']=valid?1:0;data[id+'_value']=valid?fmt(item.price):'brak danych';data[id+'_price']=valid?item.price:null;
  data[id+'_observed']=stamp(item.sourceAt);data[id+'_coverage']=id==='my_total'?c.my.filter(k=>items['my_'+k].valid).length+'/'+c.my.length+' części':id.startsWith('market_')?item.modelCount+'/'+item.modelTotal+' modeli • '+item.shops.length+' sklepów':item.shops.length+' sklepów • '+item.groups.length+' grup';
  if(id==='my_cooler'&&valid&&item.groups.length===1){data[id+'_coverage']='1 sklep • FoxKomputer';data[id+'_basis_label']='Cena jednej oferty FoxKomputer';}
  if(id==='my_total'&&valid&&items.my_cooler?.groups.length===1){data[id+'_coverage']+=' • chłodzenie: 1 sklep';data[id+'_basis_label']='Suma części; chłodzenie z jednej oferty';}
  for(const [period,seconds]of Object.entries(c.periods)){
   const view=periodView(series,t,seconds,id==='my_total'?state.mySsdChange?.at:undefined),delta=valid?view.delta:null,prefix=id+'_'+period;
   data[prefix+'_pct']=delta===null?'brak historii':(delta>0?'+':'')+delta.toFixed(2).replace('.',',')+'%';data[prefix+'_color']=paint(delta);
   data[prefix+'_end']=view.end;data[prefix+'_chart']=valid&&view.points.length>=2?1:0;
   data[prefix+'_note']=!valid?'Brak aktualnych danych':view.points.length<2?'Za mało pomiarów':view.compositionChanged?'Zmieniono SSD w zestawie':!view.comparable?'Brak porównywalnej bazy okresu':'Rzeczywiste pomiary • luki = przerwy';
   data[prefix+'_scale']=valid&&view.points.length>=2?'MIN '+fmt(Math.min(...view.points.map(p=>p.v)))+'   MAX '+fmt(Math.max(...view.points.map(p=>p.v))):'Brak skali — za mało pomiarów';
   data[prefix+'_range']=valid&&view.points.length?stamp(view.points[0].t)+' — '+stamp(view.end):'Brak aktualnych pomiarów';
   data[prefix+'_points']=valid?samplePoints(view.points).map(p=>({t:p.t,v:p.v,label:stamp(p.t)})):[];
  }
 }
 data.my_coverage=data.my_total_coverage;
 data.market_coverage=Object.values(c.categories).reduce((n,cat)=>n+cat.members.length,0)+' modeli • wiele sklepów • średnia ofert';
 data.status=Object.values(items).filter(p=>p.valid).length+'/'+Object.keys(items).length+' serii dostępnych';
 return data;
}
