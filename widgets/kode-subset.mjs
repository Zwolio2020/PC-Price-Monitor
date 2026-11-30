// Checks the Kode subset used by these two files; this is not an Android renderer.
import fs from 'node:fs';import assert from 'node:assert/strict';
export function parse(s){
 const tokens=s.slice(1,-1).match(/"[^"\\]*(?:\\.[^"\\]*)*"|\d+(?:\.\d+)?|!=|>=|<=|[a-zA-Z_.][a-zA-Z_0-9.]*|[()+*,=<>|&/-]/g)||[];let at=0;
 const rank={'|':1,'&':2,'=':3,'!=':3,'<':3,'>':3,'<=':3,'>=':3,'+':4,'-':4,'*':5,'/':5};
 function atom(){let t=tokens[at++];if(t==='-')return {op:'neg',a:atom()};if(t==='('){const n=expr();assert.equal(tokens[at++],')');return n}assert.notEqual(t,undefined,s);if(tokens[at]==='('){at++;const args=[];if(tokens[at]!==')'){do{args.push(expr())}while(tokens[at++]===',');at--}assert.equal(tokens[at++],')',s);return {fn:t,args}}return {v:t.startsWith('"')?JSON.parse(t):/^\d/.test(t)?Number(t):t}}
 function expr(min=0){let a=atom();while(rank[tokens[at]]>=min){const op=tokens[at++],b=expr(rank[op]+1);a={op,a,b}}return a}
 const n=expr();assert.equal(at,tokens.length,s);return n;
}
const numeric=x=>x!==''&&Number.isFinite(Number(x)),truth=x=>numeric(x)?Number(x)!==0:!!x;
export function run(n,globals,data,stack=[],cache=new Map()){
 const ev=a=>run(a,globals,data,stack,cache);
 if('v'in n)return n.v;
 if(n.op){const a=ev(n.a);if(n.op==='neg')return -Number(a);const b=ev(n.b);switch(n.op){case '+':return numeric(a)&&numeric(b)?Number(a)+Number(b):String(a)+String(b);case '-':return a-b;case '*':return a*b;case '/':return a/b;case '=':return String(a)===String(b);case '!=':return String(a)!==String(b);case '>':return Number(a)>Number(b);case '<':return Number(a)<Number(b);case '>=':return Number(a)>=Number(b);case '<=':return Number(a)<=Number(b);case '&':return truth(a)&&truth(b);case '|':return truth(a)||truth(b)}}
 const args=n.args;if(n.fn==='if')return truth(ev(args[0]))?ev(args[1]):ev(args[2]);
 const a=args.map(ev);
 if(n.fn==='gv'){assert.ok(!stack.includes(a[0]),'recursive global');if(cache.has(a[0]))return cache.get(a[0]);const value=globals[a[0]].value;const result=value.startsWith('$')?run(parse(value),globals,data,[...stack,a[0]],cache):value;cache.set(a[0],result);return result}
 if(n.fn==='wg'){assert.equal(a[1],'json');const key=String(a[2]).slice(1);assert.ok(Object.hasOwn(data,key),'Missing JSON key '+key);return data[key]}
 if(n.fn==='tc'){if(a[0]==='split')return String(a[1]).split(String(a[2]))[Number(a[3])];if(a[0]==='len')return String(a[1]).length;if(a[0]==='cut')return String(a[1]).slice(Number(a[2]),Number(a[2])+Number(a[3]));if(a[0]==='reg')return String(a[1]).replace(new RegExp(String(a[2]),'g'),String(a[3]??''))}
 if(n.fn==='mu')return a[0]==='min'?Math.min(...a.slice(1)):a[0]==='floor'?Math.floor(a[1]):Math.max(...a.slice(1));
 if(n.fn==='df')return a[0]==='S'?data.generated:a[0]==='mm'?'24':'2026112920';
 throw Error('Unsupported '+n.fn);
}
