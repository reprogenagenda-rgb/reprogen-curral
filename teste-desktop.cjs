const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={setAttribute(){},value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{};for(let f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
const cache=new Map()
ctx.disk=cache
ctx.ready=()=>{}
ctx.source=JSON.parse(fs.readFileSync(process.argv[2]||'exemplo.json'))
ctx.payload=[{farm:ctx.source[1][0][0],ops:['DG final'],base:'demo',date:'2026-01-01',records:[]}]
ctx.mode=true
run(`
 profile={user:{id:'test-a'}}
 storeKey='rp.curral.test-a'
 central=true
 deskData=async (slot,data)=>{
 const k=[userId(),slot].join('/')
 if(data)disk.set(k,data)
 return disk.get(k)
 }
 cloud=async q=>{
 if(!mode)throw Error()
 if(q.startsWith('?select=envio,fazenda'))return [{fazenda:source[1][0][0],envio:'demo',animais:source[1].length,criado:'2026-12-19'}]
 if(q.includes('tipo=eq.rebanho'))return [{envio:'demo',dados:source}]
 return payload.map(dados=>({dados}))
 }
`)
async function check(){
 await run('dashboard()')
 await run('listHerds()')
 assert.equal(run('inspected.animals.length'),ctx.source[1].length)
 assert.equal(cache.size,2)
 ctx.mode=false;ctx.navigator.onLine=false
 await run('dashboard()')
 await run('listHerds()')
 assert.equal(run('packages.length'),1)
 assert.equal(run('inspected.h.envio'),'demo')
 assert.match(el('deskTime').textContent,/Cópia local/)
 run("profile={user:{id:'test-b'}};storeKey='rp.curral.test-b'")
 await run('dashboard()')
 await run('listHerds()')
 assert.equal(run('inspected'),null)
 assert.equal(run('packages.length'),0)
 const manifest=JSON.parse(fs.readFileSync('dist/central.webmanifest'))
 assert.notEqual(manifest.id,JSON.parse(fs.readFileSync('dist/manifest.webmanifest')).id)
 assert.ok(fs.existsSync('dist/'+manifest.start_url))
 console.log('OK · Central, carga online e consulta offline simuladas, isolamento e manifesto')
}
check().catch(e=>{console.error(e.stack);process.exitCode=1})
