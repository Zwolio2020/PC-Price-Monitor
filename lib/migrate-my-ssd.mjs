import fs from 'node:fs';
import path from 'node:path';
import {signature} from './model.mjs';

export function beforeMySsd(config,previous){
 const before=structuredClone(config);
 before.parts.ssd=previous.part;
 before.products[previous.part.priceKey]=previous.product;
 return before;
}

export function migrateMySsd(dir,clock=()=>Math.floor(Date.now()/1000)){
 const read=p=>JSON.parse(fs.readFileSync(path.join(dir,p)));
 const stateFile=path.join(dir,'state.json'),beforeFile='archive/before-my-ssd-config.json';
 if(!fs.existsSync(stateFile)||!fs.existsSync(path.join(dir,beforeFile)))return false;
 const old=read('state.json'),c=read('config.json'),previous=read(beforeFile),target=signature(c);
 if(old.signature===target||old.signature!==previous.signature)return false;
 const key=previous.part.priceKey,p=c.products[key];
 if(signature(beforeMySsd(c,previous))!==previous.signature||
    c.parts.ssd.priceKey!==key||c.parts.ssd.name!=='Samsung 990 PRO 1TB'||
    p?.mpn!=='MZ-V9P1T0BW'||p.gtin!=='08806094215021'||p.minGroups!==previous.product.minGroups)
  throw Error('Migracja SSD nie może zmieniać innych części ani PC MARKET.');
 const series=old.series.my_ssd??[],initial=old.initialMyPrices?.my_ssd??null;
 const archive='archive/my-ssd-lexar-nq790-1tb.json',file=path.join(dir,archive);
 const archived=JSON.stringify({name:previous.part.name,mpn:previous.product.mpn,initial,series},null,2);
 if(fs.existsSync(file)){
  if(fs.readFileSync(file,'utf8')!==archived)throw Error('Archiwum Lexara różni się od historii wejściowej.');
 }else{
  fs.writeFileSync(file+'.tmp',archived);
  fs.renameSync(file+'.tmp',file);
 }
 const at=Math.max(clock(),(old.series.my_total?.at(-1)?.t??0)+1,(series.at(-1)?.t??0)+1);
 delete old.series.my_ssd;
 if(old.initialMyPrices)delete old.initialMyPrices.my_ssd;
 old.mySsdChange={at,from:previous.product.mpn,to:p.mpn,archive};
 old.signature=target;
 fs.writeFileSync(stateFile+'.tmp',JSON.stringify(old,null,2));
 fs.renameSync(stateFile+'.tmp',stateFile);
 console.log('MY PC: Samsung 990 PRO 1 TB; zachowano archiwum Lexara i pozostałe serie.');
 return true;
}
