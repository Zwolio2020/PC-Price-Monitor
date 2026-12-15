import {bucketStart,shiftBucket} from './kwgt-v9.mjs';
import {hash,snapshot,payload} from './model.mjs';

// Each model keeps the same independent retail groups across all intervals.
// Missing groups invalidate the observation instead of changing its weights.
export function panelConfig(config, groups) {
 const c=structuredClone(config);
 for(const [id,p] of Object.entries(c.products)){
  const list=groups[id];
  if(!Array.isArray(list)||list.length<2 && !(id==='pc_cooler'&&list.length===1&&list[0]==='foxkomputer')||
     new Set(list).size!==list.length||list.some(g=>!g))
   throw Error('Nieprawidłowe grupy sklepów: '+id);
  p.panel=list;
  p.minGroups=list.length;
 }
 return c;
}

export function panelSnapshot(config, state, groups, t) {
 const c=panelConfig(config,groups);
 const signature=hash([state.signature,groups]);
 const history=state.widgetPanel??={signature,series:{},bases:{}};
 if(history.signature!==signature)throw Error('Zmiana panelu wymaga ponownego przeliczenia historii KWGT');
 const view={...state,...history,initialMyPrices:history.initialMyPrices??={}};
 const items=snapshot(c,view,t);
 return {items,view,config:c};
}

export function widgetData(config,state,groups,t) {
 const {items,view,config:c}=panelSnapshot(config,state,groups,t);
 const data=payload(c,view,items,t);
 for(const [id,series] of Object.entries(view.series)){
  const delta=data[id+'_valid']?calendarWeek(series,t):null;
  data[id+'_7D_pct']=delta===null?'—':(delta>0?'+':'')+delta.toFixed(2).replace('.',',')+'%';
  data[id+'_7D_color']=!delta?'#FF8B98AE':delta<0?'#FF53D69A':'#FFFF727D';
 }
 return {items,state:view,data};
}

// A daily comparison feed can arrive at different hours. Match the closest
// actual quote on the same weekday last week, in the Warsaw calendar.
export function calendarWeek(series,t) {
 const last=series.at(-1);
 if(!last||last.t>t)return null;
 const target=shiftBucket(bucketStart(last.t,'1D'),'1D',-7);
 const end=shiftBucket(target,'1D',1);
 let base;
 const distance=p=>Math.abs(last.t-p.t-604800);
 for(const p of series){
  if(p.t>=target&&p.t<end&&p.basis===last.basis&&p.v>0&&(!base||distance(p)<distance(base)))base=p;
 }
 return base?Number((100*(last.v/base.v-1)).toFixed(2)):null;
}
