// Run from the repository root with full Git history, before first deployment.
// Use the last saved collector state in each UTC hour and its own observation time.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {panelSnapshot} from './lib/widget-panel.mjs';
import {signature} from './lib/model.mjs';
const read=file=>JSON.parse(fs.readFileSync(file));
const config=read('config.json'), state=read('state.json'), groups=read('widget-groups.json');
const previous=read('archive/before-my-ssd-config.json');
if(state.signature!==signature(config)||state.widgetPanel)throw Error('Nieoczekiwany stan historii');
const hours=new Map();
for(const line of execFileSync('git',['log','--format=%ct %H','--','state.json']).toString().trim().split('\n')){
 const [time,sha]=line.split(' '),hour=Math.floor(time/3600);
 if(!hours.has(hour))hours.set(hour,sha);
}
const input={signature:state.signature};
for(const sha of [...hours.values()].reverse()){
 const st=JSON.parse(execFileSync('git',['show',sha+':state.json'],{maxBuffer:16000000}));
 if(![previous.signature,state.signature].includes(st.signature))continue;
 input.sources=st.sources;
 // Never mix the old Lexar with the current Samsung or the new total.
 if(st.signature===previous.signature)for(const source of config.products.pc_ssd.sources)delete input.sources[source.url];
 panelSnapshot(config,input,groups,st.run.at);
}
if(!input.widgetPanel?.series.my_total?.length)throw Error('Brak zweryfikowanej sumy');
state.widgetPanel=input.widgetPanel;
fs.writeFileSync('state.json.tmp',JSON.stringify(state,null,2));
fs.renameSync('state.json.tmp','state.json');
