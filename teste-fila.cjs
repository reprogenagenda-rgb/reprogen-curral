// Fila de envio: manejo recusado não segura os outros, nada se apaga e a conta de consulta avisa antes.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},setTimeout,clearTimeout,setInterval,clearInterval,URL,Blob,console,confirm:()=>true,alert(){}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{}
for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
storage.set('rp.auth.1',JSON.stringify({user:{id:'conta-a'},access_token:'mock',expires_at:9999999999}))
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',C='33333333-3333-4333-8333-333333333333'
let tentou=[]
// resposta: envio -> status, ou 'rede' para queda de conexão
const servidor=r=>{tentou=[];ctx.fetch=async(u,o)=>{
 if(o?.method!=='POST')return {ok:true,status:200,json:async()=>[]}
 const e=JSON.parse(o.body).envio,s=r[e]??201;tentou.push(e)
 if(s==='rede')throw TypeError('Failed to fetch')
 return {ok:s<300,status:s,json:async()=>({}),text:async()=>''}
}}
const naFila=()=>JSON.parse(run('JSON.stringify(queue().map(s=>s.envio))')).sort()
const guardadas=()=>run('allSessions().length')
const monta=()=>{
 for(const e of [A,B,C])for(const k of [...storage.keys()])if(k.endsWith(e))storage.delete(k)
 run(`put([${[A,B,C].map(e=>`{farm:db[1][0][0],base:'',end:true,envio:'${e}',date:'2026-12-20',ops:['Peso'],records:[{id:'A1',values:{},issues:[]}]}`).join()}])`)
}
async function test(){
 await run('profile=JSON.parse(localStorage.getItem(authKey));boot()');await run('selectHerd(-1)')
 const falhas=[],caso=async(nome,f)=>{try{await f();console.log('✓ '+nome)}catch(e){falhas.push(nome);console.log('✗ '+nome+' · '+e.message.split('\n')[0])}}
 for(const s of [400,403,413,422])await caso('recusa '+s+' não segura os outros manejos',async()=>{
  monta();const primeiro=run('queue()[0].envio');servidor({[primeiro]:s});await run('sendPending()')
  assert.equal(tentou.length,3,'tentou só '+tentou.length+' de 3')
  assert.deepEqual(naFila(),[primeiro]);assert.equal(guardadas(),3)
  assert.match(el('status').textContent,/recusad/i);assert.doesNotMatch(el('status').textContent,/falha no envio/i)
 })
 await caso('recusado continua no aparelho e entra quando a permissão muda',async()=>{
  monta();const primeiro=run('queue()[0].envio');servidor({[primeiro]:403});await run('sendPending()')
  servidor({});await run('sendPending()')
  assert.deepEqual(tentou,[primeiro],'só o recusado é reenviado');assert.deepEqual(naFila(),[]);assert.equal(guardadas(),3)
  assert.doesNotMatch(el('status').textContent,/recusad/i)
 })
 for(const s of ['rede',401,429,500,503])await caso('problema passageiro ('+s+') para a fila e não vira recusa',async()=>{
  monta();servidor({[A]:s,[B]:s,[C]:s});await run('sendPending()')
  assert.equal(tentou.length,1);assert.equal(naFila().length,3);assert.equal(guardadas(),3)
  assert.doesNotMatch(el('status').textContent,/recusad/i)
 })
 await caso('recusa seguida de queda de rede mostra as duas coisas sem perder nada',async()=>{
  monta();const f=JSON.parse(run('JSON.stringify(queue().map(s=>s.envio))'));servidor({[f[0]]:403,[f[1]]:'rede'});await run('sendPending()')
  assert.equal(tentou.length,2);assert.equal(naFila().length,3);assert.equal(guardadas(),3)
 })
 await caso('conta de consulta é reconhecida pelo dono do rebanho',async()=>{
  run(`var outro=JSON.parse(JSON.stringify(db));outro[1].forEach(r=>r[0]='Teste B')`)
  const consulta=t=>run(`activate({envio:'b',dados:outro${t===undefined?'':`,titular:'${t}'`}});somenteConsulta()`)
  assert.equal(consulta('conta-b'),true,'rebanho de outra conta');assert.equal(consulta('conta-a'),false,'rebanho da própria conta')
  assert.equal(consulta(undefined),false,'rebanho guardado antes desta versão, sem o dono')
 })
 if(falhas.length)throw Error(falhas.length+' caso(s) sem passar')
 console.log('OK · fila com recusa, rede, permissão nova e conta de consulta em ambiente simulado')
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
