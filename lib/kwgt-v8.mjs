// Compact, flat JSON for the native v8 chart. No synthetic observations.
import {samplePoints,stamp,money} from './model.mjs';
export function nativeWindow(series,end,seconds,window){
 const finish=end-(window===2?seconds:0),duration=window===1?seconds/4:seconds,start=finish-duration;
 const points=samplePoints(series.filter(p=>p.t>=start&&(window===2?p.t<finish:p.t<=finish)&&Number.isFinite(p.v)&&p.v>0),15);
 let low=points.length?Math.min(...points.map(p=>p.v)):0,high=points.length?Math.max(...points.map(p=>p.v)):1;
 const padding=high===low?Math.max(high*.005,.01):(high-low)*.08;low-=padding;high+=padding;
 return {points,start,finish,low,high};
}
export function kwgtPayload(c,state,data,group){
 const out={schema:1,feed_version:3,generated:data.generated,updated_label:data.updated,method:data.method};
 const ids=new Set([...Object.keys(state.series),...(c.my||[]).map(k=>'my_'+k),...(c.my?['my_total']:[]),...Object.keys(c.categories||{}).map(k=>'market_'+k)]);
 for(const id of [...ids].filter(k=>k.startsWith(group+'_'))){
  const valid=data[id+'_valid']===1,series=(state.series[id]||[]).filter(p=>p.t<=data.generated),end=series.at(-1)?.t||data.generated;
  out[id+'_value']=valid?data[id+'_value']:'—';out[id+'_observed']=data[id+'_observed']||'brak pomiaru';out[id+'_coverage']=data[id+'_coverage']||'brak danych';
  for(const [period,seconds]of Object.entries(c.periods)){
   const prefix=id+'_'+period,pct=data[prefix+'_pct'];out[prefix+'_pct']=!pct||pct==='brak historii'?'—':pct;out[prefix+'_color']=data[prefix+'_color']||'#FF8B98AE';
   for(let window=0;window<3;window++){
    const {points,start,finish,low,high}=nativeWindow(valid?series:[],end,seconds,window),key=prefix+'_w'+window+'_';
    out[key+'n']=points.length;
    for(let axis=0;axis<4;axis++)out[key+'axis'+axis]=points.length?(high-(high-low)*axis/3).toLocaleString('pl-PL',{maximumFractionDigits:group==='market'?2:0}):'';
    const ticks=[0,4,9,14];
    for(let j=0;j<4;j++){
     const at=Math.round(j*(points.length-1)/3),p=points[at],duplicate=j>0&&at===Math.round((j-1)*(points.length-1)/3);
     out[key+'t'+ticks[j]]=p&&!duplicate?new Date(p.t*1000).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',...(seconds<=86400?{hour:'2-digit',minute:'2-digit'}:{day:'2-digit',month:'2-digit'})}):'';
     out[key+'tx'+ticks[j]]=p?(p.t-start)/(finish-start):0;
    }
    for(let i=0;i<15;i++){
     const p=points[i];out[key+'x'+i]=p?(p.t-start)/(finish-start):0;out[key+'y'+i]=p?(high-p.v)/(high-low):.5;
     out[key+'detail'+i]=p?stamp(p.t)+' • '+(group==='my'?money(p.v):p.v.toFixed(2).replace('.',',')+' pkt'):'Brak pomiaru';
    }
   }
  }
 }
 return out;
}
