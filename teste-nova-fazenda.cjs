// Lote e contagem da fazenda iniciada no sistema. Dados fictícios, sem nuvem.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{test}=require('node:test'),{randomUUID}=require('node:crypto')
const [animals,script]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
function app(){
 const nodes=new Map(),storage=new Map(),el=id=>{if(!nodes.has(id))nodes.set(id,{value:'',innerHTML:'',textContent:'',dataset:{},setAttribute(){},focus(){},querySelectorAll(){return []}});return nodes.get(id)}
 el('db').textContent=animals
 const c=vm.createContext({crypto:{randomUUID},AbortSignal,URL,console,setTimeout,clearTimeout,setInterval,clearInterval,document:{getElementById:el,querySelector:s=>s==='.brand small'?el(s):null,body:{classList:{toggle(){}}}},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:false},addEventListener(){},confirm:()=>true,alert(){},localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}})
 const run=s=>vm.runInContext(s,c)
 run(script.split('</script>')[0]);c.window=c;c.scrollTo=()=>{};for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
 run("profile={user:{id:'conta'}};storeKey='rp.curral.conta'")
 return {run,storage}
}
const linha="const nova=(id,x={})=>Object.assign(Array(72).fill(null),{0:'Fazenda Fictícia',1:'FÊMEA',8:id},x);"
test('lote do cadastro vale no manejo, e lote de manejo que já existe não muda',()=>{
 const {run}=app();run(linha)
 assert.equal(run("loteNoManejo(nova('1',{44:'Matrizes'}))[42]"),'Matrizes')
 assert.equal(run("loteNoManejo(nova('1',{44:'Compra',42:'Vazias'}))[42]"),'Vazias')
 assert.equal(run("loteNoManejo(nova('1',{44:'Compra',59:'IA 1'}))[42]"),null)
 assert.equal(run("var o=nova('1',{44:'Compra'});loteNoManejo(o);o[42]"),null)
})
test('base importada não troca Lote de Entrada por lote de manejo',()=>{
 const {run}=app();run(linha)
 run("activate({envio:'e1',dados:[cols,[nova('1',{44:'Compra 2024'}),nova('2',{44:'Compra 2024'})]]})")
 assert.equal(run("rows.map(reproductiveLot).join('|')"),'|')
 run("activate({envio:'e2',dados:[cols,[nova('1',{44:'Matrizes'})]]})")
 assert.equal(run('reproductiveLot(rows[0])'),'Matrizes')
})
test('contagem: total só da mesma base, singular e aviso de base',()=>{
 const {run}=app();run(linha)
 assert.equal(run("animaisTexto({fazenda:'F',envio:'x',animais:1})"),'1 animal na base')
 run("activate({envio:'e1',dados:[cols,[nova('1'),nova('2')]]})")
 assert.equal(run("animaisTexto({fazenda:'Fazenda Fictícia',envio:'e1',animais:2})"),'2 animais')
 assert.equal(run("animaisTexto({fazenda:'Fazenda Fictícia',envio:'e9',animais:5})"),'5 animais na base')
 run("localStorage.setItem(storeKey+'.totais','{quebrado')");assert.equal(run("animaisTexto({fazenda:'F',envio:'x',animais:3})"),'3 animais na base')
})
