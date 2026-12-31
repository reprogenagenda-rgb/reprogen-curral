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
test('idade: carimbo vira 1º de janeiro, meses viram o primeiro dia do mês e em branco passa',()=>{
 const {run}=app(),ano=+run('localDay()').slice(0,4)
 const le=(modo,v)=>{run("$('tAgeMode').value='"+modo+"';for(const k of ['Year','Months','Birth'])$('t'+k).value='"+v+"'");return JSON.parse(run("JSON.stringify(lerIdade('t'))"))}
 assert.deepEqual(le('ano',''),{birth:'',estimado:false})
 assert.deepEqual(le('ano',String(ano-3)),{birth:ano-3+'-01-01',estimado:true})
 assert.deepEqual(le('ano',String(ano-3).slice(2)),{birth:ano-3+'-01-01',estimado:true})
 for(const v of [String(ano+1),'1890','3','abcd'])assert.ok(le('ano',v).erro,v)
 const m=le('meses','18');assert.match(m.birth,/-01$/);assert.equal(m.estimado,true);assert.equal(run("ageText('"+m.birth+"')"),'18 meses')
 assert.ok(le('meses','999').erro)
 assert.deepEqual(le('data',ano-1+'-05-20'),{birth:ano-1+'-05-20',estimado:false});assert.ok(le('data',ano+1+'-05-20').erro)
})
test('lote que já existe mantém a grafia do rebanho, e o novo entra em caixa alta',()=>{
 const {run}=app();run(linha)
 run("activate({envio:'e1',dados:[cols,[nova('1',{42:'Vazias Pasto 2'}),nova('2')]]})")
 assert.equal(run("loteEscrito('VAZIAS pasto 2')"),'Vazias Pasto 2');assert.equal(run("loteEscrito('novilhas')"),'NOVILHAS')
})
test('município: sem acento, pelo começo e só do estado escolhido',()=>{
 const {run}=app();run('municipios='+fs.readFileSync('dist/municipios.json','utf8'))
 const acha=(u,t)=>JSON.parse(run("JSON.stringify(acharMunicipios('"+u+"','"+t+"'))"))
 assert.equal(acha('PA','igarape acu')[0],'Igarapé-Açu');assert.deepEqual(acha('SP','igarape-acu'),[]);assert.deepEqual(acha('PA','i'),[])
 assert.equal(acha('PA','para').length,5);assert.equal(acha('SP','sao paulo')[0],'São Paulo')
 const l=JSON.parse(run('JSON.stringify(municipios)'));assert.equal(Object.keys(l).length,27);assert.equal(Object.values(l).flat().length,5571);assert.equal(l.PA.length,144)
})
