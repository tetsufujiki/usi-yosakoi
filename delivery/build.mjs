import {cpSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const stage=process.env.USI_STAGE
const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
if(stage==='production')assert(siteKey?.startsWith('0x') && siteKey.length>=20,'production site key required')
else assert.equal(siteKey,'1x00000000000000000000AA')
assert(['production','validation','preview','local'].includes(stage))
const sha=b=>createHash('sha256').update(b).digest('hex')
mkdirSync('work',{recursive:true})
const dir=mkdtempSync('work/yosa-')
const out=dir+'/out'
for(const name of ['app','components','data','lib','public','tsconfig.json','package.json','postcss.config.mjs','next.config.ts']){
 cpSync(name,dir+'/'+name,{recursive:true,filter:p=>!['app/api','app/archive','app/preview','app/top-preview/page.tsx'].includes(p)})
}
mkdirSync(dir+'/app/preview',{recursive:true})
copyFileSync('app/preview/v2.css',dir+'/app/preview/v2.css')
const photo='/images/yosakoi/kokushimusou-journey.webp'
const bytes=readFileSync('public'+photo)
const prefix='/optimized/'+sha(bytes).slice(0,20)
writeFileSync(dir+'/loader.js',`"use client";
export default function loader({src,width}) {
 if(src!==${JSON.stringify(photo)}) return src
 return ${JSON.stringify(prefix)}+'-'+width+'.webp'
}`)
execFileSync(process.execPath,['../..'+'/node_modules/next/dist/bin/next','build','--turbopack'],{
 cwd:dir,stdio:'inherit',env:{...process.env,USI_STATIC:'1',NEXT_TELEMETRY_DISABLED:'1'}
})
const html=readFileSync(out+'/index.html','utf8')
mkdirSync(out+'/optimized',{recursive:true})
const widths=new Set([...html.matchAll(/\/optimized\/[a-f0-9]+-(\d+)\.webp/g)].map(m=>Number(m[1])))
assert(widths.size)
const meta=await sharp(bytes).metadata()
for(const width of widths){
 const dest=out+prefix+'-'+width+'.webp'
 if(width>=meta.width)writeFileSync(dest,bytes)
 else await sharp(bytes).resize({width,withoutEnlargement:true}).webp({lossless:true}).toFile(dest)
}
if(stage==='production')copyFileSync('delivery/headers.txt',out+'/_headers')
const hashes={}
for(const file of readdirSync(out,{recursive:true,withFileTypes:true})){
 if(file.isDirectory())continue
 assert(file.isFile())
 const name=(file.parentPath+'/'+file.name).slice(out.length+1)
 const data=readFileSync(out+'/'+name)
 assert(!/(^|\/)\.|\.map$/.test(name)&&data.length<=25*1024**2)
 hashes[name]=sha(data)
}
const manifest={stage,dir,hashes}
writeFileSync(dir+'/manifest.json',JSON.stringify(manifest,null,2))
execFileSync(process.execPath,['delivery/verify.mjs',dir],{stdio:'inherit'})
writeFileSync('work/'+stage+'.json',JSON.stringify({dir,manifest:sha(readFileSync(dir+'/manifest.json'))}))
console.log(dir,widths.size,'responsive variants',Object.keys(hashes).length,'files')
