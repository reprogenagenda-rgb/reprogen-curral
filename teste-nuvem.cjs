const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{};for(let f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
assert.match(el('app').innerHTML,/Entrar no Curral/)
run('validateHerd(db)')
assert.throws(()=>run('validateHerd([cols,[rows[0],rows[0]]])'))
const profile={user:{id:'abc'},access_token:'mock',expires_at:9999999999}
storage.set('rp.auth.1',JSON.stringify(profile))
async function test(){
 await run('profile=JSON.parse(localStorage.getItem(authKey));boot()')
 assert.match(el('app').innerHTML,/Iniciar manejo/)
 run('sessions=[{end:true,envio:crypto.randomUUID(),farm:"Teste",ops:["DG"],records:[{id:"A1",values:{Resultado:"1 · Prenhe"},issues:[]}]}]')
 ctx.fetch=async()=>({ok:false,status:500})
 await run('sendPending()')
 assert.equal(run('queue().length'),1)
 ctx.fetch=async(u,o)=>{assert.equal(o.headers.Authorization,'Bearer mock');return {ok:true}}
 await run('sendPending()')
 assert.equal(run('queue().length'),0)
 run('packages=sessions;renderReport()')
 assert.match(el('totals').innerHTML,/100%/)
 console.log('OK · login, importação, duplicidade, fila, reenvio e DG em ambiente simulado')
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
