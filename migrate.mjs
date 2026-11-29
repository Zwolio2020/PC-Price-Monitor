import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {signature,emptyState} from './lib/model.mjs';
export function migrateGroupFix(dir){
 const stateFile=path.join(dir,'state.json');if(!fs.existsSync(stateFile))return false;
 const c=JSON.parse(fs.readFileSync(path.join(dir,'config.json'))),old=JSON.parse(fs.readFileSync(stateFile));
 if(old.signature===signature(c))return false;
 const oldConfig={...c,method:'mean-group-min-v1'};
 if(c.method!=='mean-group-min-v2-exact-shop-names'||old.signature!==signature(oldConfig))throw Error('Migracja nie pasuje do konfiguracji. Zachowaj historię i sprawdź zmianę koszyka.');
 const archive=path.join(dir,'archive');fs.mkdirSync(archive,{recursive:true});
 const archiveFile=path.join(archive,'before-exact-shop-group-fix.json');if(fs.existsSync(archiveFile))throw Error('Archiwum już istnieje; odmowa nadpisania.');
 fs.copyFileSync(stateFile,archiveFile);
 const next=emptyState(c);next.sources=old.sources;next.lastSuccess=old.lastSuccess;
 next.migration={at:Math.floor(Date.now()/1000),reason:'FoxKomputer incorrectly matched x-kom by substring; all previous calculated series excluded from new baseline',archive:'archive/before-exact-shop-group-fix.json'};
 fs.writeFileSync(stateFile+'.tmp',JSON.stringify(next,null,2));fs.renameSync(stateFile+'.tmp',stateFile);
 console.log('Zachowano surowe odczyty; stare obliczenia w archiwum. Nowe serie z poprawnym grupowaniem.');return true;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv.includes('--group-fix-v2'))throw Error('Wymagane jawne --group-fix-v2');
 migrateGroupFix(path.dirname(fileURLToPath(import.meta.url)));
}
