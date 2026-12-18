import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const stage=process.env.USI_STAGE
assert(['validation','production'].includes(stage))
execFileSync(process.execPath,['delivery/verify.mjs'],{stdio:'inherit'})
const {dir}=JSON.parse(readFileSync('work/'+stage+'.json'))
const test=stage==='validation'
const config={
 name:test?'usi-yosakoi-check-cb0cf2e':'usi-yosakoi-static',
 main:'../delivery/'+stage+'.mjs',compatibility_date:'2026-08-01',
 workers_dev:test,preview_urls:false,observability:{enabled:false},
 vars:{USI_STAGE:stage},
 assets:{directory:dir.slice(5)+'/out',binding:'ASSETS',run_worker_first:test?true:['/api/contact','/archive','/archive/'],not_found_handling:'404-page'},
 durable_objects:{bindings:[{name:'WINDOW',class_name:'ContactWindow'}]},
 migrations:[{tag:'window-v1',new_sqlite_classes:['ContactWindow']}]
}
if(!test)config.main='../delivery/worker.mjs'
writeFileSync('work/'+stage+'.jsonc',JSON.stringify(config,null,2))
