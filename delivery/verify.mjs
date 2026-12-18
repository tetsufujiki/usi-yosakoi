import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const stage=process.env.USI_STAGE
const pointer=process.argv[2]?null:JSON.parse(readFileSync('work/'+stage+'.json'))
const dir=process.argv[2]||pointer.dir
assert(/^work\/yosa-[a-zA-Z0-9]+$/.test(dir))
const buf=readFileSync(dir+'/manifest.json')
if(pointer)assert.equal(sha(buf),pointer.manifest)
const m=JSON.parse(buf)
assert.equal(m.stage,stage)
assert.equal(m.dir,dir)
const out=dir+'/out/'
const seen={}
for(const f of readdirSync(dir+"/out",{recursive:true,withFileTypes:true})){
 if(f.isDirectory())continue
 assert(f.isFile())
 const file=f.parentPath+'/'+f.name
 seen[file.slice(out.length)]=sha(readFileSync(file))
}
assert.deepEqual(seen,m.hashes)
assert.equal(Boolean(seen._headers),stage==='production')
const domain='https://yosakoi.united-studio.com'
for(const path of ['','contact','process']){
 const h=readFileSync(out+(path||'index')+'.html','utf8')
 assert(h.includes('rel="canonical" href="'+domain+(path?'/'+path:'')+'"'))
 assert(h.includes('property="og:'))
 assert.equal(h.includes('googletagmanager.com/gtag/js'),stage==='production')
 assert(!h.includes('/_next/image?'))
 for(const [,json] of h.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs))JSON.parse(json)
 for(const [,img] of h.matchAll(/\/(optimized\/[a-f0-9]+-\d+\.webp)/g))assert(seen[img])
 assert(readFileSync(out+'sitemap.xml','utf8').includes(domain+'/'+path))
}
assert(readFileSync(out+'robots.txt','utf8').includes(domain+'/sitemap.xml'))
assert(!seen['preview.html']&&!seen['top-preview.html']&&seen['404.html'])
console.log('verified',stage,dir)
