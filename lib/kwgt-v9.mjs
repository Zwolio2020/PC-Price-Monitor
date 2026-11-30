// One last genuine observation per Warsaw calendar bucket. Empty buckets stay empty.
import {stamp,money} from './model.mjs';
export const INTERVALS=['1H','1D','7D','1M'];
const tz='Europe/Warsaw',fmt=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
function local(t){return Object.fromEntries(fmt.formatToParts(t*1000).filter(p=>p.type!=='literal').map(p=>[p.type,+p.value]));}
function midnight(year,month,day){
 const nominal=Date.UTC(year,month-1,day)/1000;let guess=nominal;
 for(let i=0;i<3;i++){const p=local(guess),rendered=Date.UTC(p.year,p.month-1,p.day,p.hour)/1000;guess+=nominal-rendered;}
 return guess;
}
export function bucketStart(t,interval){
 if(interval==='1H')return Math.floor(t/3600)*3600;
 const p=local(t);if(interval==='1M')return midnight(p.year,p.month,1);
 if(interval==='1D')return midnight(p.year,p.month,p.day);
 if(interval==='7D'){const day=new Date(Date.UTC(p.year,p.month-1,p.day)).getUTCDay();return midnight(p.year,p.month,p.day-(day+6)%7);}
 throw Error('Nieznany odstęp pomiarów');
}
export function shiftBucket(start,interval,count){
 if(interval==='1H')return start+count*3600;
 const p=local(start),d=new Date(Date.UTC(p.year,p.month-1+(interval==='1M'?count:0),p.day+(interval==='1M'?0:count*(interval==='7D'?7:1))));
 return midnight(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate());
}
export function intervalWindow(series,now,interval,window=0){
 if(!INTERVALS.includes(interval)||!Number.isInteger(window)||window<0||window>2)throw Error('Nieprawidłowe okno pomiarów');
 const current=bucketStart(now,interval),last=shiftBucket(current,interval,-window*15),start=shiftBucket(last,interval,-14),finish=shiftBucket(last,interval,1),buckets=new Map();
 for(const p of series){if(p.t>now||p.t<start||p.t>=finish||!Number.isFinite(p.v)||p.v<=0)continue;const b=bucketStart(p.t,interval),previous=buckets.get(b);if(!previous||p.t>previous.t)buckets.set(b,p);}
 const points=[...buckets].sort((a,b)=>a[0]-b[0]).map(([bucket,p])=>({bucket,slot:Math.round(interval==='1H'?(bucket-start)/3600:0),...p}));
 const starts=Array.from({length:15},(_,i)=>shiftBucket(start,interval,i));for(const p of points)p.slot=starts.indexOf(p.bucket);
 const first=points[0],end=points.at(-1),delta=points.length>=2&&first.basis===end.basis?100*(end.v/first.v-1):null;
 let low=points.length?Math.min(...points.map(p=>p.v)):0,high=points.length?Math.max(...points.map(p=>p.v)):1;
 const pad=high===low?Math.max(high*.005,.01):(high-low)*.12;low-=pad;high+=pad;
 return {points,start,finish,starts,delta,low,high};
}
const clean=v=>String(v??'').replaceAll('|',' / ').replaceAll('$','').replace(/[\r\n]/g,' ');
const color=d=>d===null||d===0?'#FF94A3B8':d<0?'#FF5CE0AC':'#FFFF808C';
export function segmentPaths(points,low,high){
 const paths={down:[],up:[],flat:[]},coord=n=>+n.toFixed(3);
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];if(b.slot!==a.slot+1||a.basis!==b.basis)continue;
  const x1=a.slot/14*430,y1=(high-a.v)/(high-low)*87,x2=b.slot/14*430,y2=(high-b.v)/(high-low)*87;
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len; // polygon is exactly 2 Kustom units thick
  const xy=(x,y)=>coord(x/430*100)+' '+coord(y/87*100);
  const path='M'+xy(x1+nx,y1+ny)+'L'+xy(x2+nx,y2+ny)+'L'+xy(x2-nx,y2-ny)+'L'+xy(x1-nx,y1-ny)+'Z';
  paths[b.v<a.v?'down':b.v>a.v?'up':'flat'].push(path);
 }
 return Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,v.join('')||'M0 0']));
}
export function intervalPayload(c,state,data,group){
 const items=group==='my'?[...c.my]:Object.keys(c.categories),ids=group==='my'?['total',...items]:items;
 const out={schema:1,feed_version:9,generated:data.generated,interval_semantics:'last actual observation per Europe/Warsaw hour/day/ISO week/calendar month; no carry-forward; current bucket provisional',retention_days:190};
 // First 25 fields stay compatible with the old summary; extra metadata has fixed positions.
 out.summary=[data.generated,...items.flatMap(item=>[data[group+'_'+item+'_value'],data[group+'_'+item+'_7D_pct']==='brak historii'?'—':data[group+'_'+item+'_7D_pct'],data[group+'_'+item+'_7D_color']]),data.my_total_value,data.my_total_7D_pct==='brak historii'?'—':data.my_total_7D_pct,data.my_total_7D_color,data.last_success,data.market_coverage,data.my_total_coverage].map(clean).join('|');
 for(const item of ids)for(const interval of INTERVALS)for(let w=0;w<3;w++){
  const id=group+'_'+item,view=intervalWindow(data[id+'_valid']===1?state.series[id]||[]:[],data.generated,interval,w),{points,low,high,delta}=view,n=points.length;
  const fields=[data.generated,data[id+'_valid']?data[id+'_value']:'—',delta===null?'—':(delta>0?'+':'')+delta.toFixed(2).replace('.',',')+'%',color(delta),data[id+'_observed'],n];
  for(let i=0;i<4;i++)fields.push(n?(high-(high-low)*i/3).toLocaleString('pl-PL',{maximumFractionDigits:group==='market'?2:0}):'');
  const label=t=>new Date(t*1000).toLocaleString('pl-PL',{timeZone:tz,...(interval==='1H'?{hour:'2-digit',minute:'2-digit'}:interval==='1M'?{month:'short',year:'2-digit'}:{day:'2-digit',month:'2-digit'})});
  for(const slot of [0,5,9,14])fields.push(label(view.starts[slot]));
  for(const slot of [0,5,9,14])fields.push(slot/14);
  for(let i=0;i<15;i++){
   const p=points[i];fields.push(p?+(p.slot/14).toFixed(6):0,p?+((high-p.v)/(high-low)).toFixed(6):.5,p?stamp(p.t)+' • '+(group==='my'?money(p.v):p.v.toFixed(2).replace('.',',')+' pkt'):'Brak pomiaru');
  }
  // Explicit coverage and current-bucket status; not interpreted as additional observations.
  fields.push(data[id+'_coverage'],n===0?'Brak pomiarów w tym oknie':points.at(-1).bucket===bucketStart(data.generated,interval)?'Bieżący przedział • punkt może się zmienić':'Zakończone przedziały',n<2?'Za mało danych do porównania':'Zmiana: pierwszy → ostatni punkt',label(view.start)+' – '+label(view.starts[14]));
  const paths=segmentPaths(points,low,high);fields.push(paths.down,paths.up,paths.flat);
  out[item+'_'+interval+'_w'+w]=fields.map(clean).join('|');
 }
 return out;
}
