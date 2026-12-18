import { DurableObject } from 'cloudflare:workers'
import { contact } from '../lib/contact-handler.ts'

export class ContactWindow extends DurableObject {
  async limited(){
    return this.ctx.blockConcurrencyWhile(async()=>{
      const now=Date.now()
      const times=(await this.ctx.storage.get("times")||[]).filter(t=>now-t<600000)
      if(times.length>=5)return true
      await this.ctx.storage.setAlarm(now+600000)
      await this.ctx.storage.put("times",[...times,now])
      return false
    })
  }
  async alarm(){
    const times=await this.ctx.storage.get("times")
    if(times?.length && times.at(-1)+600000>Date.now())await this.ctx.storage.setAlarm(times.at(-1)+600000)
    else await this.ctx.storage.delete("times")
  }
}
async function hash(s){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))
 return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')
}
export async function serve(req,env,transport=fetch){
 const u=new URL(req.url)
 if(['/archive','/archive/'].includes(u.pathname)){
   const args=new URLSearchParams({year:u.searchParams.get('year')||'all'})
   for(const key of ['team','q']){
     const value=u.searchParams.get(key)
     if(value)args.set(key,key==='q'?value.slice(0,200):value)
   }
   return Response.redirect(new URL('/?'+args+'#works',u),307)
 }
 if(u.pathname!=='/api/contact')return env.ASSETS.fetch(req)
 if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}})
 const ip=req.headers.get('CF-Connecting-IP')
 try{
   return await contact(req,env,transport,async()=>{
      if(!ip||!env.WINDOW)throw Error('no limiter')
      const id=env.WINDOW.idFromName(await hash(ip))
      return env.WINDOW.get(id).limited()
   })
 }catch{
   return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}})
 }
}
const handler = {async fetch(req,env){
 if(env.USI_STAGE!=='production'||new URL(req.url).hostname!=='yosakoi.united-studio.com')return new Response(null,{status:404})
 return serve(req,env)
}}
export default handler
