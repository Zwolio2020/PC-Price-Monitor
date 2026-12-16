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
export function intervalWindow(series,now,interval,window=0,changeAt){
 if(!INTERVALS.includes(interval)||!Number.isInteger(window)||window<0||window>2)throw Error('Nieprawidłowe okno pomiarów');
 const current=bucketStart(now,interval),last=shiftBucket(current,interval,-window*15),start=shiftBucket(last,interval,-14),finish=shiftBucket(last,interval,1),buckets=new Map();
 for(const p of series){if(p.t>now||p.t<start||p.t>=finish||!Number.isFinite(p.v)||p.v<=0)continue;const b=bucketStart(p.t,interval),previous=buckets.get(b);if(!previous||p.t>previous.t)buckets.set(b,p);}
 const points=[...buckets].sort((a,b)=>a[0]-b[0]).map(([bucket,p])=>({bucket,slot:Math.round(interval==='1H'?(bucket-start)/3600:0),...p}));
 const starts=Array.from({length:15},(_,i)=>shiftBucket(start,interval,i));for(const p of points)p.slot=starts.indexOf(p.bucket);
 const first=points[0],end=points.at(-1),compositionChanged=!!changeAt&&first?.t<changeAt&&end?.t>=changeAt;
 const sameBasis=points.length>=2&&first.basis===end.basis;
 const delta=sameBasis&&!compositionChanged?100*(end.v/first.v-1):null;
 let low=points.length?Math.min(...points.map(p=>p.v)):0,high=points.length?Math.max(...points.map(p=>p.v)):1;
 const pad=Math.max(.02,high===low?high*.005:(high-low)*.12);low-=pad;high+=pad;
 return {points,start,finish,starts,delta,sameBasis,low,high,compositionChanged};
}
// Keep the newest calendar window intact. Each older window ends at the
// first plotted observation of the previous one, including that same quote.
function chartPages(series,now,interval,changeAt){
 const latest=intervalWindow(series,now,interval,0,changeAt);
 const lastBefore=t=>series.reduce((last,p)=>p.t<t&&(!last||p.t>last.t)?p:last,null);
 const archive=!latest.points.length&&lastBefore(now);
 const pages=[archive?{...intervalWindow(series,archive.t,interval,0,changeAt),archive:true}:latest];
 for(let i=1;i<=2;i++){
  const first=pages.at(-1).points[0];
  const older=first&&lastBefore(first.bucket);
  if(!older){
   pages.push({...intervalWindow([],now,interval,i),exhausted:series.length>0});
   continue;
  }
  // Jump over a completely empty interval without drawing a bridge.
  const gap=older.t<shiftBucket(first.bucket,interval,-14);
  const page=intervalWindow(series,gap?older.t:first.t,interval,0,changeAt);
  page.gap=gap;
  const offset=page.points[0].slot;
  if(offset>0&&page.points.length>1){
   page.starts=page.starts.slice(offset);
   page.start=page.starts[0];
   for(const p of page.points)p.slot-=offset;
  }
  pages.push(page);
 }
 return pages;
}
const clean=v=>String(v??'').replaceAll('|',' / ').replaceAll('$','').replace(/[\r\n]/g,' ');
const format=(group,value)=>group==='my'?money(value):value.toFixed(2).replace('.',',')+' pkt';
const color=d=>d===null||d===0?'#FF94A3B8':d<0?'#FF5CE0AC':'#FFFF808C';
export function segmentPaths(points,low,high,changeAt,span=14){
 const paths={down:[],up:[],flat:[]},coord=n=>+n.toFixed(3);
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];if(b.slot!==a.slot+1||a.basis!==b.basis||changeAt&&a.t<changeAt&&b.t>=changeAt)continue;
  const x1=a.slot/span*430,y1=(high-a.v)/(high-low)*87,x2=b.slot/span*430,y2=(high-b.v)/(high-low)*87;
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len; // polygon is exactly 2 Kustom units thick
  const xy=(x,y)=>coord(x/430*100)+' '+coord(y/87*100);
  const path='M'+xy(x1+nx,y1+ny)+'L'+xy(x2+nx,y2+ny)+'L'+xy(x2-nx,y2-ny)+'L'+xy(x1-nx,y1-ny)+'Z';
  paths[b.v<a.v?'down':b.v>a.v?'up':'flat'].push(path);
 }
 return Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,v.join('')||'M0 0']));
}
export function intervalPayload(c,state,data,group){
 const items=group==='my'?[...c.my]:Object.keys(c.categories),ids=group==='my'?['total',...items]:items;
 const out={schema:1,feed_version:9,generated:data.generated,interval_semantics:'last actual observation per Europe/Warsaw hour/day/ISO week/calendar month; older pages share one boundary observation when within 14 intervals; no carry-forward; current bucket provisional',retention_days:190};
 const hasFresh=id=>data[id+'_valid']===1;
 const history=id=>(state.series[id]||[]).filter(p=>p.t<=data.generated&&Number.isFinite(p.v)&&p.v>0);
 const last=id=>history(id).at(-1);
 // Append the baseline to the existing caption, which both installed v9 widgets already read.
 const startLabel=(id,item)=>{
  const first=state.initialMyPrices?.[id]??history(id)[0];
  if(group==='market')return state.bases?.[item]||first?'Start: 100 pkt':'';
  return first&&first.t<=data.generated&&Number.isFinite(first.v)&&first.v>0?'Start: '+money(first.v):'';
 };
 const fallback=id=>!hasFresh(id)&&last(id);
 const value=(id,kind)=>hasFresh(id)?data[id+'_value']:fallback(id)?format(kind,last(id).v)+'*':'Brak danych';
 const pct=(view)=>view.compositionChanged||view.points.length>=2&&!view.sameBasis?'—':view.delta===null?(view.points.length?'1 pomiar':'0 pom.'):
  (+view.delta.toFixed(2)>0?'+':'')+Number(view.delta.toFixed(2)).toFixed(2).replace('.',',')+'%';
 const seriesIds=items.map(item=>group+'_'+item);
 const backupCount=seriesIds.filter(id=>fallback(id)).length;
 const summaryBackup=backupCount>0||group==='my'&&fallback('my_total');
 const sumRow=(id,kind)=>[value(id,kind),data[id+'_7D_pct']==='brak historii'?'—':data[id+'_7D_pct'],data[id+'_7D_color']];
 const count=seriesIds.filter(id=>hasFresh(id)||last(id)).length;
 // Preserve split-field positions used by both installed presets.
 out.summary=[data.generated,...seriesIds.flatMap(id=>sumRow(id,group)),...sumRow('my_total','my'),
  summaryBackup?('* ostatni potwierdzony odczyt'+(group==='my'&&state.mySsdChange&&fallback('my_total')?.t<state.mySsdChange.at?' · suma z Lexarem':'')):data.last_success,data.market_coverage,
  count+'/'+items.length+(group==='my'?' części':' indeksów')+(backupCount?' • '+backupCount+' z historii':'')].map(clean).join('|');
 for(const item of ids)for(const interval of INTERVALS){
  const id=group+'_'+item,changeAt=id==='my_total'?state.mySsdChange?.at:undefined;
  const windows=chartPages(history(id),data.generated,interval,changeAt);
  const label=t=>new Date(t*1000).toLocaleString('pl-PL',{timeZone:tz,...(interval==='1H'?{hour:'2-digit',minute:'2-digit'}:interval==='1M'?{month:'short',year:'2-digit'}:{day:'2-digit',month:'2-digit'})});
  const detailLabel=interval==='1H'?t=>new Date(t*1000).toLocaleString('pl-PL',{timeZone:tz,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):label;
  for(let w=0;w<3;w++){
   const view=windows[w],span=view.starts.length-1,substituted=view.archive;
   const {points,low,high,delta,sameBasis,compositionChanged}=view,n=points.length,old=fallback(id);
   const fields=[data.generated,value(id,group),view.exhausted?'Koniec':substituted?'Inny zakres':pct(view),color(substituted||delta===null?null:+delta.toFixed(2)),old?stamp(old.t):data[id+'_observed'],n];
   for(let i=0;i<4;i++)fields.push(n?(high-(high-low)*i/3).toLocaleString('pl-PL',{maximumFractionDigits:group==='market'||high-low<4?2:0}):'—');
   // The installed preset fixes the four X labels at 0, 5/14, 9/14, 1.
   // Hide inexact ticks on short pages. Empty split tokens would break KWGT.
   for(const slot of [0,5,9,14]){
    const tick=slot*span/14;
    fields.push(view.exhausted||!Number.isInteger(tick)?'\u200b':label(view.starts[tick]));
   }
   for(const slot of [0,5,9,14])fields.push(slot/14);
   for(let i=0;i<15;i++){
    const p=points[i];fields.push(p?+(p.slot/span).toFixed(6):0,p?+((high-p.v)/(high-low)).toFixed(6):.5,p?stamp(p.t)+' • '+(group==='my'?money(p.v):p.v.toFixed(2).replace('.',',')+' pkt'):'Brak pomiaru');
   }
   const caption=[id==='my_ssd'&&state.mySsdChange?c.parts.ssd.name:null,startLabel(id,item),old?'* Ostatni pomiar '+stamp(old.t):data[id+'_coverage']].filter(Boolean).join(' · ');
   const range=detailLabel(view.start)+' – '+detailLabel(view.starts[span]);
   const status=view.exhausted?'Brak starszych pomiarów':compositionChanged?'Zmieniono SSD w zestawie':changeAt&&old&&old.t<changeAt?'* Suma z poprzednim SSD':n>=2&&!sameBasis?'zmieniły się źródła':n===0?'Brak pomiarów w tym oknie':points.at(-1).bucket===bucketStart(data.generated,interval)?'Bieżący przedział • punkt może się zmienić':'Zakończone przedziały';
   const replacement=[changeAt&&old&&old.t<changeAt?'* Suma z poprzednim SSD':null,'Pokazano '+range].filter(Boolean).join(' · ');
   const pageStatus=w&&n&&!compositionChanged&&(n===1||sameBasis)?(view.gap?'Po przerwie · ':'')+range:'';
   fields.push(caption,substituted?replacement:pageStatus||status,
    view.exhausted?'Wróć do najnowszych':compositionChanged?'Nie porównujemy dwóch konfiguracji':n>=2&&!sameBasis?'Inne grupy sklepów':substituted?'Brak pomiarów w wybranym zakresie':n<2?'Za mało danych do porównania':'Zmiana: pierwszy → ostatni punkt',view.exhausted?'Brak starszych pomiarów':substituted||w?range:label(view.start)+' – '+label(view.starts[span]));
   const paths=segmentPaths(points,low,high,changeAt,span);fields.push(paths.down,paths.up,paths.flat);
   // Empty tokens are skipped by the installed KWGT splitter and shift every field after them.
   out[item+'_'+interval+'_w'+w]=fields.map(v=>clean(v)||'—').join('|');
  }
 }
 return out;
}
