import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {migrateGroupFix} from '../migrate.mjs';import {emptyState} from '../lib/model.mjs';
test('group fix archives old calculations, retains real reads, starts a clean baseline and is idempotent',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-monitor-migrate-'));const c={method:'mean-group-min-v1',products:{}};
 const old=emptyState(c);old.series.my_cpu=[{t:100,v:100}];old.sources.test={offers:[{price:100,sourceAt:100}]};old.bases.cpu=[100];old.lastSuccess=100;
 fs.writeFileSync(path.join(dir,'state.json'),JSON.stringify(old));c.method='mean-group-min-v2-exact-shop-names';fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify(c));
 assert.equal(migrateGroupFix(dir),true);const next=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));assert.deepEqual(next.series,{});assert.deepEqual(next.bases,{});assert.deepEqual(next.sources,old.sources);assert.equal(next.lastSuccess,100);assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'archive/before-exact-shop-group-fix.json'))),old);assert.equal(migrateGroupFix(dir),false);
});
test('the targeted correction does not silently accept arbitrary basket changes',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pc-monitor-migrate-'));const c={method:'mean-group-min-v1',products:{}};const old=emptyState(c);fs.writeFileSync(path.join(dir,'state.json'),JSON.stringify(old));c.method='mean-group-min-v2-exact-shop-names';c.products={different:1};fs.writeFileSync(path.join(dir,'config.json'),JSON.stringify(c));assert.throws(()=>migrateGroupFix(dir),/nie pasuje/);assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'state.json'))),old);
});
