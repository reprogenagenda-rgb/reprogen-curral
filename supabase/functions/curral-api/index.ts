// Auth valida as credenciais. O PostgREST verifica o JWT do usuário e aplica RLS.
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'authorization, content-type','Cache-Control':'no-store','Content-Type':'application/json'}
const table='/rest/v1/rp_curral_pacotes'
Deno.serve(async req=>{
 const reply=(status:number,data:BodyInit|null=null)=>new Response(data,{status,headers:cors})
 if(req.method==='OPTIONS')return reply(204)
 const url=new URL(req.url)
 const path=url.pathname.replace(/^\/curral-api/,'')
 const route=path+url.search
 const post=req.method==='POST'
 const headers:Record<string,string>={'Content-Type':'application/json',apikey:Deno.env.get('SUPABASE_ANON_KEY')!}
 const farms=route==='/rest/v1/rp_curral_fazendas?select=envio,fazenda,animais,criado&order=fazenda.asc'
 if(farms||path===table||route==='/auth/v1/logout?scope=local'){
 const auth=req.headers.get('Authorization')
 if(!auth?.startsWith('Bearer '))return reply(401)
 headers.Authorization=auth
 if(farms){if(req.method!=='GET')return reply(405)}else if(path===table){
 if(post?!!url.search:req.method!=='GET'||!/^\?(tipo=eq.sessao&select=dados&order=criado\.desc,envio\.desc&limit=100&offset=\d+|select=envio&envio=eq\.[a-f0-9-]{36}|tipo=eq\.rebanho&select=envio,dados&order=criado\.desc&limit=1|tipo=eq\.rebanho&select=envio,dados&envio=eq\.[a-f0-9-]{36})$/.test(url.search))return reply(400)
 }else if(!post)return reply(405)
 }else if(!post||!['/auth/v1/signup','/auth/v1/token?grant_type=password','/auth/v1/token?grant_type=refresh_token'].includes(route))return reply(404)
 try{
 let body
 if(post){
 let a=await req.json()
 if(path!==table)a=route.endsWith('refresh_token')?{refresh_token:a.refresh_token}:{email:a.email,password:a.password}
 body=JSON.stringify(a)
 }
 const res=await fetch(Deno.env.get('SUPABASE_URL')+route,{method:req.method,headers,body,redirect:'error'})
 return reply(res.status,res.body)
 }catch{return reply(400)}
})
