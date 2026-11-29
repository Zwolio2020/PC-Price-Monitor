// Two cached string reads per widget, with local tc(split) for all visible fields.
// Keeps the legacy feed intact. Frame layout is versioned and tested.
export const FRAME={generated:0,value:1,pct:2,color:3,observed:4,n:5,axis:6,tick:10,tickX:14,point:18,length:63};
export function fastPayload(c,state,flat,group){
 const items=group==='my'?[...c.my]:Object.keys(c.categories);
 const clean=v=>String(v??'').replaceAll('|',' / ').replaceAll('$','').replace(/[\r\n]/g,' ');
 const out={schema:1,feed_version:4,generated:flat.generated};
 out.summary=[flat.generated,...items.flatMap(item=>[flat[group+'_'+item+'_value'],flat[group+'_'+item+'_7D_pct'],flat[group+'_'+item+'_7D_color']])].map(clean).join('|');
 for(const item of group==='my'?['total',...items]:items)for(const [period,seconds]of Object.entries(c.periods))for(let window=0;window<3;window++){
  const id=group+'_'+item,k=id+'_'+period+'_w'+window+'_',n=flat[k+'n'],end=(state.series[id]||[]).filter(p=>p.t<=flat.generated).at(-1)?.t||flat.generated;
  const finish=end-(window===2?seconds:0),duration=window===1?seconds/4:seconds,start=finish-duration;
  const fields=[flat.generated,flat[id+'_value'],flat[id+'_'+period+'_pct'],flat[id+'_'+period+'_color'],flat[id+'_observed'],n];
  for(let i=0;i<4;i++)fields.push(flat[k+'axis'+i]);
  // Clock ticks describe the window, not clustered measurement timestamps.
  for(let i=0;i<4;i++)fields.push(n?new Date((start+duration*i/3)*1000).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',...(seconds<=3600?{hour:'2-digit',minute:'2-digit'}:duration<3*86400?{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}:{day:'2-digit',month:'2-digit'})}):'');
  for(let i=0;i<4;i++)fields.push(Number((i/3).toFixed(6)));
  for(let i=0;i<15;i++)fields.push(Number(flat[k+'x'+i].toFixed(6)),Number(flat[k+'y'+i].toFixed(6)),flat[k+'detail'+i]);
  out[item+'_'+period+'_w'+window]=fields.map(clean).join('|');
 }
 return out;
}
