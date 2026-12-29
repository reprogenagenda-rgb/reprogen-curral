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
ctx.sample={animals:[],h:{fazenda:'A'},sheets:Array.from({length:12},(_,i)=>({id:'X'+i,date:i===11?'2026-12-04':'2026-11-05',bull:i===10?'—':'A',dg:i<6?1:i===6?'0D':i===7?'':i===8?'FALTOU NO DG':i===9?'REAVALIAR':null}))}
let R=run("rpModel(sample,{today:'2026-12-28'})")
// Prenhas ÷ inseminadas (regra de Tomaz, 20/12/2026): seis em dez. SDG, faltou e reavaliar ficam na conta e em Pendências.
// X10 não tem touro: não foi inseminada. X11 é de outra IATF, ainda sem DG.
assert.equal(R.first.display,'60,0%');assert.equal(R.first.done.length,10)
assert.equal(R.wait.length,1);assert.equal(R.pending.length,3);assert.equal(R.unique.length,11);assert.equal(R.events.find(e=>e.id==='X10'),undefined)
assert.equal(run("dgClass(0)"),'vazia')
assert.equal(run('metrics(rpModel(sample).wait).display'),'Aguardando DG em 03/01')
assert.equal(R.fertility,'54,5%')
ctx.names=['VACAS PARIDAS MES 09/26 ROT COLONHÃO','VACAS PARIDAS MÊS 09/26 ROT COLONHÃO','VACAS PARIDAS MÊS 09 COLONHÃO RESSINCRONIZAÇÃO']
assert(run("names.every(n=>normalizarLote(n).lot==='Paridas 09/26 · Colonhão')"))
assert(run("normalizarLote('SOLTEIRAS PRIMÍPARAS RET DURO II','IATF 05.11.26 R').ress"))
run("sample.sheets.push({id:'X7',date:'2026-12-10',bull:'44 SET APART',raw:names[2]})")
assert.equal(run('rpModel(sample).a.at(-1).round'),2)
assert.equal(run('rpModel(sample).a.at(-1).bull'),'SET APART')
ctx.book={'IATF 16.12.26':[...Array(8),['Nº','Nº da Fêmea','DG','','','3º manejo','Touro','Inseminador'],[1,'001B',0,'','','','SET APART','Teste']]}
assert.equal(run("parseIATF(book,'2026-12-20').entries[0].id"),'001B')
assert.equal(run("parseIATF(book,'2026-12-20').entries[0].bull"),'SET APART')
assert.equal(run("normalizarLote(names[0],'','26','','D I - ROT. 1').ret"),'Duro I')
assert.equal(run("rpModel(sample,{bull:'SET APART'}).a.length"),1)
run("packages=[{farm:'A',base:'b',ops:['IATF'],date:'2026-11-05',records:[{id:'X1',time:'2026-11-06T12:00:00Z',values:{Touro:'B'}}]}]")
assert.equal(run("rpModel(sample).a.find(e=>e.id==='X1').bull"),'B')
ctx.sample.sheets[1].updated='2026-12-01T12:00:00Z'
assert.equal(run("rpModel(sample).a.find(e=>e.id==='X1').bull"),'A')
assert.equal(run("rpModel(sample).a.filter(e=>e.id==='X1').length"),1)
assert.equal(run('mergeFichas(sample.sheets,sample.sheets).length'),ctx.sample.sheets.length)
assert.equal(run("mergeFichas(sample.sheets,[{...sample.sheets[1],bull:'OLD',updated:'2025-01-01'}]).some(e=>e.bull==='OLD')"),false)
run("inspected=sample;herdOptions=[sample.h];reproPanel()")
for(const topic of ['date','status','lot','bull','cat','ret','month','round','tech'])
 assert(el('repro').innerHTML.includes('id="chart-'+topic+'"'))
run("inspected={animals:[],h:{fazenda:'B'}};reproPanel()")
assert.match(el('repro').innerHTML,/animais no rebanho/)
assert.doesNotMatch(el('repro').innerHTML,/0 de 0 fêmeas/)
async function testCloud(){
 run("profile={user:{id:'u'}};currentSession=async()=>({user:profile.user,access_token:'mock'});deskData=async()=>{}")
 ctx.fetch=async url=>({ok:true,json:async()=>[{fazenda:'A',fichas:ctx.sample.sheets}]})
 const first=await run("loadFichas('A','u',null)")
 assert.equal(first.sheets.length,ctx.sample.sheets.length)
 assert.equal((await run("loadFichas('B','u',null)")).sheets.length,0)
 ctx.navigator.onLine=false
 ctx.cacheIA=first
 assert.equal((await run("loadFichas('A','u',cacheIA)")).sheets.length,first.sheets.length)
}
testCloud().catch(e=>{console.error(e.message);process.exitCode=1})

// Uma gestação independente não é uma IATF e não altera seu denominador.
run(`globalThis.gestFarm={h:{fazenda:'Teste'},animals:[Object.assign(Array(72).fill(''),{0:'Teste',1:'FÊMEA',8:'A01',14:'Nelore'})],sheets:[]}
packages=[{base:'ficticio',farm:'Teste',envio:'dg1',date:'2026-09-25',end:'2026-09-25',ops:['DG final'],records:[{id:'A01',iaRef:'natural',values:{Resultado:'1 · Prenhe','Idade gestacional':'50','Unidade gestacional':'dias','Duração gestacional':'290'}}]}]`)
assert.equal(run("pregnancyList(gestFarm,'2026/27','2026-12-28').length"),1)
assert.equal(run("pregnancyList(gestFarm,'2026/27','2026-12-28')[0].g.previsao"),Date.UTC(2027,4,23))
assert.equal(run("rpEvents(gestFarm).length"),0)
assert.equal(run("pregnancyList(gestFarm,'2025/26','2026-12-28').length"),0)
assert.equal(run("pregnancyList({...gestFarm,h:{fazenda:'Outra'}},'','2026-12-28').length"),0)
ctx.shifted={'IATF 06.08.26':[['Ordem','Fêmea','DG','1º manejo','Touro','Inseminador'],[1,'A','1','MONO','Touro fictício','Equipe'],[0,'B','PRENHA','3 meses','','']]}
assert.equal(run("parseIATF(shifted,'').entries[0].bull"),'Touro fictício')
assert.equal(run("parseIATF(shifted,'').entries[1].annotation"),true)
assert.equal(run("fieldCycles('Teste',[],parseIATF(shifted,'').entries)[0].records.length"),1)
