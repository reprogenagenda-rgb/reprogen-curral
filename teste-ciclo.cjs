const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={firstChild:{},focus(){},setAttribute(){},value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{};for(let f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
Object.assign(ctx,{URL,Blob,TextEncoder,clearTimeout,setTimeout,curralBulls:JSON.parse(fs.readFileSync('dist/catalogo.json','utf8'))})
ctx.confirm=()=>true;ctx.alert=m=>{throw Error(m)}
ctx.sent=[]
run("storeKey='audit';activeBase='base1';profile={user:{id:'user'}};cloud=async(q,body)=>{sent.push(JSON.parse(JSON.stringify(body.dados)))}")
async function go(ops,date,values){
 run('setup()')
 for(let op of ops)run('toggle('+op+')')
 el("date").value=date;el("team").value='Responsável teste'
 ;['2026','Pará','Irituia','Norte','L1'].forEach((x,i)=>el('svc'+i).value=x)
 run('start();openRow(0)')
 el('d0Ref').value=values.d0Ref||''
 el('iaRef').value=values.iaRef||''
 const keys=run('fieldNames(sessions[0])')
 for(const [n,k] of keys.entries())el('v'+n).value=values[k]||''
 if(ops.includes(1)){
 el('v0Source').dataset={}
 run("bullChoices=curralBulls.filter(b=>b[3]==='011AN02233');chooseBull('v0',0)")
 }
 run('saveRow();finish()')
 await new Promise(r=>setTimeout(r,0))
 assert.equal(run('sessions[0].records.length'),1)
}
;(async()=>{

const d0={Protocolo:'5P','Uso do dispositivo':'Novo',Ciclicidade:'Cíclica',ECC:'3,25',Fabricante:'Teste',Categoria:'Primípara','Indução':'SIM','Protocolo de indução':'P4INJ','Último parto':'01/04/2026','Ordem IATF':'IATF1','Raça':'Nelore','Lote IATF':'L1'}
await go([0],'2026-08-01',d0)
const d0Ref=ctx.sent[0].envio
await go([12],'2026-08-09',{d0Ref,'Dispositivo retirado':'SIM'})
const ia={Cio:'CIO',GnRH:'SIM',Inseminador:'Teste',Partida:'0003',d0Ref}
await go([1],'2026-08-11',ia)
const iaRef=ctx.sent[2].envio
await go([2],'2026-09-20',{iaRef,Resultado:'1 · Prenhe'})
await go([3],'2026-11-19',{iaRef,Resultado:'0 · Vazia','Ciclicidade DG':'NÃO'})
await go([0],'2026-11-22',{...d0,'Ordem IATF':'IATF2','Ressincronização':'R30'})
await go([1],'2026-12-02',{...ia,d0Ref:ctx.sent[5].envio})
await go([3],'2027-03-01',{iaRef:ctx.sent[6].envio,Resultado:'1 · Prenhe','Origem da prenhez':'IATF2'})
assert.equal(ctx.sent.length,8)
assert.equal(run('allSessions().length'),8)
run("packages=sent.slice().reverse();const ev=rpEvents({h:{fazenda:rows[0][0]},animals:rows,sheets:[]})")
assert.equal(run("ev[0].status"),'vazia')
assert.equal(run("ev[0].initialDG.value"),'1 · Prenhe')
assert.equal(run("ev[1].status"),'prenhe')
assert.equal(run("ev[0].ecc"),'3,25')
assert.equal(run("packages=[{...sent[2],records:[{...sent[2].records[0],d0Ref:''}]}];rpEvents({h:{fazenda:rows[0][0]},animals:rows,sheets:[]}).length"),1)
assert.equal(run("packages[0].records[0].issues=['Retificação reprodutiva a revisar'];rpEvents({h:{fazenda:rows[0][0]},animals:rows,sheets:[]}).length"),0)
assert.equal(run("packages[0].records[0].issues=[];rpEvents({h:{fazenda:rows[0][0]},animals:rows,sheets:[]}).length"),1)
console.log('OK Central: pendência excluída dos indicadores e IA novamente contabilizada após revisão')
run("packages=sent.slice().reverse()")
const line=run("conceptRows(sent[2],packages)[7]")
assert.deepEqual(Array.from(line),['2026','PARA','IRITUIA','RESPONSAVEL TESTE','NORTE','FAZENDA MODELO','L1','A001','NELORE','PRIMIPARA','SIM','P4INJ','01/04/2026','IATF1','3,25','SIM','01/08/2026','5P','TESTE','NOVO','11/08/2026','CIO','SIM','POWERBALL','19786225','ABERDEEN ANGUS','ALTA GENETICS','0003','TESTE','NAO','20/09/2026','1','19/11/2026','0',''])
assert.deepEqual(run("conceptRows(sent[0],packages)[7]"),line)
assert.deepEqual(run("conceptRows(sent[2])[7]"),line)
const second=run("conceptRows(sent[5],packages)[7]")
assert.equal(second[13],'IATF2 R30')
assert.equal(second[31],'')
assert.equal(second[34],'IATF2')
assert.equal(run("conceptRows(sent[2],packages.map(s=>s===sent[0]?{...s,farm:'B'}:s))[7][16]"),'')
assert.equal(run("conceptRows(sent[2],[])[7][33]"),'')
if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(await run("excelBook(conceptRows(sent[2],packages),'CONCEPT PLUS')").arrayBuffer()))
console.log('OK · D0, retirada, IA, dois DG, duas rodadas, fazendas e 35 colunas')
// Morte, venda, peso e parto lançados em outro aparelho chegam junto com a fazenda.
run(`{
 const farm='MODELO',base='ref',row=(id,sexo='FÊMEA')=>{const r=Array(72).fill(null);r[0]=farm;r[1]=sexo;r[8]=id;return r}
 const pack=(op,id,values,o={})=>({farm,base,envio:'fora-'+op+id,date:'2026-12-24',start:'2026-12-24T10:00:00.000Z',end:'2026-12-24T10:00:00.000Z',team:'Outro celular',ops:[op],filters:{},records:id?[{id,rfid:null,time:'2026-12-24T10:00:00.000Z',issues:[],values}]:[],...o})
 const remote=[pack('Morte','M1',{'Causa da morte':'Cobra'}),pack('Venda','M2',{'Destino da venda':'Abate','Preço':'3.500','Preço por':'cabeça'}),pack('Pesagem','M3',{'Peso (kg)':'452'}),pack('Parto','M4',{'Sexo da cria':'Fêmea'}),pack('Aborto','M5',{}),pack('Pesagem','',{}),pack('Morte','M3',{},{farm:'OUTRA'})]
 activate({envio:base,dados:[cols,['M1','M2','M3','M4','M5'].map(id=>row(id))],history:fieldCycles(farm,remote,[])})
 globalThis.fora=[farmHistory.map(t=>t.ops[0]).join(),rows.filter(alive).map(r=>r[8]).join(),goneText(goneOf(rows[0])),goneText(goneOf(rows[1])),rows.length]
}`)
assert.deepEqual(Array.from(ctx.fora),['Morte,Venda,Pesagem,Parto,Aborto','M3,M4,M5','Morte em 24/12/2026','Vendido em 24/12/2026',5])
console.log('OK · lançamentos de outro aparelho no Curral')
})().catch(e=>{console.error(e);process.exitCode=1})
for(const op of ['D0','IATF']){
 const sample={farm:'Simulação',date:'2026-01-02',ops:[op],envio:'',records:[{id:'A10',d0Ref:'',values:{}}]}
 ctx.sample=sample
 const row=run('conceptRows(sample,[sample])[7]')
 assert.equal(row[7],'A10')
 assert.equal(row[op==='D0'?20:16],'')
}
// Sessão mista com DG importado, confirmação, vazia e reimplante.
run(`{
 const farm='MODELO',base='ref',date='2026-12-22'
 const sheets=['A','B','C'].map(id=>({id,date:'2026-09-01',bull:'TOURO',tech:'Equipe',dg:''}))
 const imported=fieldCycles(farm,[{farm:'OUTRA',base,envio:'old',ops:['IATF'],end:date}],sheets)
 const ia=imported[0]
 const mixed={farm,base,envio:'dg',ops:['DG 30–60','D0'],date,end:date,records:sheets.map(({id},i)=>({id,iaRef:ia.envio,dgStage:'initial',newD0:i===2,values:{Resultado:i?'0 · Vazia':'1 · Prenhe',...(i===2?{Protocolo:'5P','Ordem IATF':'IATF2'}:{})}}))}
 const second={...mixed,date:'2027-01-01',envio:'next',ops:['IATF'],records:[{id:'C',d0Ref:'dg',values:{Touro:'OUTRO'}}]}
 const again={...mixed,envio:'again',date:'2027-01-10',records:[{...mixed.records[0],dgStage:'final'}]}
 const confirm={...again,envio:'confirm',date:'2027-02-20'}
 const all=[confirm,again,second,mixed,ia]
 const report=conceptRows(mixed,all)
 const result=examBook(mixed,all)
 const old=packages
 packages=[mixed,second,again,confirm]
 const evts=rpEvents({h:{fazenda:farm},animals:[],sheets})
 packages=old
 globalThis.checks=[imported.length,report.length,report[7][7],report[7][20],result.length,result[7][31],result[7][32],result[8][31],evts.length,evts.find(e=>e.id==='A').exams.length,evts.filter(e=>e.id==='C').map(e=>e.status).join(','),fieldCycles(farm,[],[sheets[0],sheets[0]])[0].records.length]
}`)
assert.deepEqual(Array.from(ctx.checks),[1,8,'C','01/01/2027',10,'1','20/02/2027','0',4,3,'vazia,aguarda',0])
console.log('OK · histórico por fazenda, IATF importada, três DG, D0 individual e segunda rodada')
