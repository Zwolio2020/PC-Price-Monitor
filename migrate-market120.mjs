import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {signature} from './lib/model.mjs';
import {migrateMySsd} from './lib/migrate-my-ssd.mjs';
export function migrateMarket120(dir){
 const stateFile=path.join(dir,'state.json');if(!fs.existsSync(stateFile))return false;
 const read=p=>JSON.parse(fs.readFileSync(path.join(dir,p))),c=read('config.json'),old=read('state.json');
 if(old.signature===signature(c))return false;
 const before=read('archive/before-market120-config.json'),expected=structuredClone(before);
 if(old.signature!==signature(before))throw Error('Historia nie odpowiada zatwierdzonemu koszykowi 31 modeli.');
 if(Object.keys(c.categories).length!==8||Object.keys(c.products).length!==128)throw Error('Oczekiwano 8 kategorii i 120 + 8 modeli.');
 const added=[],members=[];
 for(const [key,cat]of Object.entries(before.categories)){
  const next=c.categories[key];if(next?.members.length!==15||JSON.stringify(next.members.slice(0,cat.members.length))!==JSON.stringify(cat.members))throw Error('Nieprawidłowe rozszerzenie kategorii.');
  expected.categories[key].members=next.members;
  for(const id of next.members.slice(cat.members.length)){
   const p=c.products[id];if(before.products[id]||!p?.mpn||!p.gtin||p.minGroups!==3||p.sources.length!==1||p.sources[0].parser!=='cenypc'||p.sources[0].shop!=='CenyPC'||new URL(p.sources[0].url).hostname!=='cenypc.pl'||p.sources[0].intervalSeconds!==86400||p.sources[0].staleSeconds!==129600)throw Error('Nieprawidłowy nowy model.');
   expected.products[id]=p;added.push(id);
  }
  members.push(...next.members);
 }
 // Recreate insertion order too: signature deliberately covers the exact configuration.
 if(added.length!==89||new Set(members).size!==120||signature(c)!==signature(expected))throw Error('Zmiana wykracza poza rozszerzenie PC MARKET; MY PC musi pozostać bez zmian.');
 const archive='archive/before-market120-state.json',archiveFile=path.join(dir,archive);
 if(fs.existsSync(archiveFile))throw Error('Archiwum istnieje; odmowa nadpisania historii.');
 fs.copyFileSync(stateFile,archiveFile);
 const next=structuredClone(old);next.signature=signature(c);
 for(const id of Object.keys(next.series))if(id.startsWith('market_'))delete next.series[id];
 for(const key of Object.keys(before.categories))delete next.bases[key];
 (next.policyChanges??=[]).push({at:Math.floor(Date.now()/1000),scope:'market',policy:'120 fixed models, 15 per category, equal weights; new market bases only; MY PC and raw observations preserved',archive});
 fs.writeFileSync(stateFile+'.tmp',JSON.stringify(next,null,2));fs.renameSync(stateFile+'.tmp',stateFile);
 console.log('PC MARKET: nowy koszyk 120 modeli. Zachowano MY PC, surowe odczyty i archiwum starego rynku.');return true;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=path.dirname(fileURLToPath(import.meta.url));
 if(!migrateMySsd(dir))migrateMarket120(dir);
}
