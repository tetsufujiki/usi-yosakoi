import { serve } from './worker.mjs'
export { ContactWindow } from './worker.mjs'
const denied=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
const handler = {async fetch(req,env){
 if(env.USI_STAGE!=='validation'||!(Date.now()<Number(env.EXPIRES)))return denied()
 const auth=req.headers.get('authorization')
 if(!auth?.startsWith('Bearer '))return denied()
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth.slice(7)))
 if([...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')!==env.DIGEST)return denied()
 const h=new Headers(req.headers)
 h.delete('authorization')
 const clean=new Request(req,{headers:h})
 const hostname=new URL(req.url).hostname
 let label='none'
 const mock=async(url,options)=>{
   const data=JSON.parse(options.body)
   if(url==='https://challenges.cloudflare.com/turnstile/v0/siteverify')return Response.json({success:data.response==='synthetic-ok',hostname,action:'contact'})
   if(url!=='https://api.resend.com/emails'||data.to?.[0]!=='admin@example.test'||!data.text||!data.reply_to)throw Error()
   label=data.subject.startsWith('【営業疑い・要確認】')?'sales':'normal'
   return Response.json({id:'mock'})
 }
 const response=await serve(clean,{ASSETS:env.ASSETS,WINDOW:env.WINDOW,CONTACT_FROM_EMAIL:'test@example.test',CONTACT_TO_EMAIL:'admin@example.test',RESEND_API_KEY:'mock',TURNSTILE_SECRET_KEY:'mock',TURNSTILE_ALLOWED_HOSTNAMES:hostname},mock)
 const res=new Response(response.body,response)
 res.headers.set('Cache-Control','private,no-store')
 res.headers.set('X-Robots-Tag','noindex,nofollow')
 res.headers.set('X-Mock',label)
 return res
}}
export default handler
