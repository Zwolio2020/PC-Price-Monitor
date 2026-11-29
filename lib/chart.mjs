import zlib from 'node:zlib';
export function windowPoints(series,t,secs){const start=t-secs,inside=series.filter(x=>x.t>=start&&x.t<=t),base=series.filter(x=>x.t<start&&start-x.t<=Math.min(7200,secs/10)).at(-1);return base?[base,...inside]:inside}
function crc(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function chunk(type,data){const b=Buffer.from(type),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc(Buffer.concat([b,data])));return Buffer.concat([n,b,data,c])}
export function chart(series,t,secs,delta,maxGap=93600){
 const w=600,h=144,p=Buffer.alloc(w*h*4),points=windowPoints(series,t,secs);
 const pixel=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<w&&y>=0&&y<h){const i=(y*w+x)*4;p[i]=c[0];p[i+1]=c[1];p[i+2]=c[2];p[i+3]=255}};
 const line=(x,y,a,b,c)=>{const steps=Math.ceil(Math.max(Math.abs(a-x),Math.abs(b-y)));for(let j=0;j<=steps;j++){const f=steps?j/steps:0;for(let k=-1;k<=1;k++)pixel(x+(a-x)*f,y+(b-y)*f+k,c)}};
 for(let y=10;y<h;y+=32)line(0,y,w-1,y,[37,47,65]);
 if(points.length>=1){const vals=points.map(x=>x.v),lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo||lo*.02||1;
 const xy=o=>[(o.t-(t-secs))/secs*(w-20)+10,hi===lo?h/2:20+(hi-o.v)/span*(h-40)];
 const c=delta===null?[139,152,174]:delta<0?[83,214,154]:delta>0?[255,114,125]:[139,152,174];
 for(let j=0;j<points.length;j++){const[x,y]=xy(points[j]);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)pixel(x+a,y+b,c);if(j&&points[j].t-points[j-1].t<=maxGap&&points[j].basis===points[j-1].basis){const[a,b]=xy(points[j-1]);line(a,b,x,y,c)}}}
 const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)p.copy(raw,y*(w*4+1)+1,y*w*4,(y+1)*w*4);
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
