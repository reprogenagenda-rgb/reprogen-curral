// Brinco visual e chip: vínculo, troca, renumeração, conflitos entre aparelhos e continuidade do histórico.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:'',focus(){},setAttribute(){},firstChild:{}}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{};for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
const plain=x=>JSON.parse(JSON.stringify(x))
const row=(id,chip)=>{const r=Array(72).fill(null);r[0]='F';r[1]='FÊMEA';r[8]=id;r[4]=chip;return r}
let n=0
const chip=k=>'076'+String(k).padStart(12,'0')
const ev=(tipo,a,b,day,extra={})=>({uid:'e'+(++n),tipo,antes:a&&{id:a[0],rfid:a[1]},depois:{id:b[0],rfid:b[1]},motivo:'x',time:'2026-12-'+String(day).padStart(2,'0')+'T10:00:00.000Z',date:'2026-12-'+String(day).padStart(2,'0'),team:'T',...extra})
function plan(base,events){ctx.b=base;ctx.e=events;run('p=identityPlan(b,e)');return {ids:plain(run('p.rows.map(r=>[r[8],r[4]])')),st:events.map(e=>ctx.p.status.get(e.uid))}}
run('var p')
const base=[row('100',null),row('50',chip(5)),row('7',null)]
// Vínculo, queda do chip e renumeração do mesmo animal, fora de ordem no recebimento.
const seq=[ev('chip',['100',null],['100',chip(1)],1),ev('chip',['100',chip(1)],['100',chip(2)],5),ev('numero',['100',chip(2)],['200',chip(2)],9)]
let r=plan(base,[seq[2],seq[0],seq[1],seq[0]])
assert.deepEqual(r.ids[0],['200',chip(2)]);assert.deepEqual(plain(base[0][8]),'100')
const now=(id,c,t)=>plain(run(`currentIdentity(p,${JSON.stringify(id)},${JSON.stringify(c)},${JSON.stringify(t)})`))
assert.deepEqual(now('100',null,'2026-11-01'),{id:'200',rfid:chip(2)})
assert.deepEqual(now('100',chip(1),'2026-12-03T00:00:00.000Z'),{id:'200',rfid:chip(2)})
assert.deepEqual(now('50',chip(5),'2026-11-01'),{id:'50',rfid:chip(5)})
assert.equal(ctx.p.former.get('100').what,'número');assert.equal(ctx.p.former.get(chip(1)).what,'chip')
// Base nova já traz a situação final ou só uma parte dela.
r=plan([row('200',chip(2)),row('50',chip(5))],seq);assert.deepEqual(r.st,['base','base','base']);assert.equal(r.ids.length,2)
assert.deepEqual(now('100',null,'2026-11-01'),{id:'200',rfid:chip(2)})
r=plan([row('100',chip(1))],seq);assert.deepEqual(r.st,['base','novo','novo']);assert.deepEqual(r.ids[0],['200',chip(2)])
r=plan([row('200',null)],seq);assert.deepEqual(r.ids[0],['200',chip(2)])
// Chip da base com espaços é o mesmo chip.
r=plan([row('100','076 000000000001')],[seq[1]]);assert.deepEqual(r.ids[0],['100',chip(2)])
// Dois aparelhos sem rede: vale o primeiro e o segundo fica para conferir.
r=plan(base,[ev('chip',['7',null],['7',chip(8)],2),ev('chip',['7',null],['7',chip(9)],3)]);assert.deepEqual(r.st,['novo','conflito']);assert.deepEqual(r.ids[2],['7',chip(8)])
r=plan(base,[ev('chip',['7',null],['7',chip(8)],2),ev('chip',['7',null],['7',chip(9)],3),ev('chip',['7',chip(8)],['7',chip(9)],4)]);assert.deepEqual(r.st,['novo','resolvido','novo']);assert.deepEqual(r.ids[2],['7',chip(9)])
r=plan(base,[ev('chip',['7',null],['7',chip(5)],2)]);assert.deepEqual(r.st,['conflito'])
r=plan(base,[ev('numero',['7',null],['50',null],2)]);assert.deepEqual(r.st,['conflito'])
// Chip no animal errado: sai de um e entra no outro. Não vira chip antigo.
r=plan(base,[ev('retirar',['50',chip(5)],['50',null],2),ev('chip',['7',null],['7',chip(5)],3)]);assert.deepEqual(r.ids.slice(1),[['50',null],['7',chip(5)]]);assert.equal(ctx.p.former.has(chip(5)),false)
// Animal novo e a repetição do mesmo cadastro.
r=plan(base,[ev('novo',null,['9',chip(3)],2,{ficha:row('9',chip(3))}),ev('novo',null,['9',null],3,{ficha:row('9',null)}),ev('chip',['9',chip(3)],['9',chip(4)],4)])
assert.deepEqual(r.st,['novo','conflito','novo']);assert.deepEqual(r.ids[3],['9',chip(4)])
// Correção de dados segue o animal, a cria segue a mãe e a última correção vale.
const cria=row('C1',null);cria[28]='100'
const fix=(id,c,day,campos)=>ev('dados',[id,c],[id,c],day,{campos})
r=plan([...base,cria],[seq[0],seq[1],fix('100',chip(1),3,{14:[null,'NELORE']}),seq[2],fix('200',chip(2),12,{14:['NELORE','ANGUS']}),fix('X',null,12,{14:[null,'Y']})])
assert.deepEqual(r.st,['novo','novo','novo','novo','novo','conflito']);assert.equal(run('p.rows[0][14]'),'ANGUS');assert.equal(run('p.rows[3][28]'),'200')
assert.equal(base[0][14],null);assert.equal(cria[28],'100')
// Fazenda que nunca trocou nada continua igual.
r=plan(base,[]);assert.equal(run('p.rows[0]===b[0]'),true)
for(const [v,ok] of [['076 000000000001',true],['076.000.000.000.001',true],['07600000000001',false],['012-A',false],['0308',false]])assert.equal(run('isChip('+JSON.stringify(v)+')'),ok)

// Parto: cria entra ligada à mãe, a edição não duplica e a natimorta não entra.
run("central=false;profile={user:{id:'u',email:'t@t'}};storeKey='ident';activate({envio:'b1',dados:db});rows.length")
const before=run('rows.length')
run("setup();toggle(op.indexOf('Parto'))");el('date').value='2026-12-20';el('team').value='T';run('start()')
const birth=(tag,cond='Viva')=>{run("openRow(find('A001'))");const keys=run('fieldNames(sessions[0])');keys.forEach((k,i)=>el('v'+i).value={'Brinco da cria':tag,'Sexo da cria':'Fêmea','Condição':cond}[k]||'');run('saveRow()')}
birth('C900');assert.equal(run('rows.length'),before+1);assert.equal(run("rows[find('C900')][28]"),'A001');assert.equal(run("rows[find('C900')][10]"),'20/12/2026')
birth('C901');assert.equal(run('rows.length'),before+1);assert.equal(run("find('C900')"),undefined)
birth('A002');assert.equal(run('rows.length'),before);assert(run("sessions[0].records[0].issues.includes('Conferir brinco da cria')"))
birth('C902','Natimorta');assert.equal(run('rows.length'),before)
birth('C903');ctx.confirm=()=>true;run('var sendReal=sendPending;sendPending=async()=>{};finish()')

// Consulta sem manejo aberto: vale na hora, vai para a fila e o pacote enviado não recebe mais nada.
;(async()=>{
run('sessions[0].end||finish()')
const inicial=run('sessions.length')
run("home();readOnly()");el('q').value='A001';run('search()')
assert.match(el('result').innerHTML,/Chip eletrônico/);assert.match(el('result').innerHTML,/Corrigir ou completar cadastro/)
el('idReason').value='Caiu ou perdido';el('idChip').value='076 000000000777';await run('saveChip()')
assert.equal(run("rows[active][4]"),chip(777));assert.equal(run('sessions.length'),inicial+1);assert.deepEqual(plain(run('sessions[0].ops')),['Cadastro'])
el('idNumber').value='Z001';await run('saveNumber()');assert.equal(run('sessions[0].ident.length'),2);assert.equal(run("rows[find('Z001')][4]"),chip(777))
for(const [k] of plain(run('registryFields')))el('cad'+k).value=run('rows[active]['+k+']')??''
el('cad10').value='2020-05-10';el('cad16').value='Branca';await run('saveData()')
assert.equal(run('rows[active][10]'),'10/05/2020');assert.equal(run('rows[active][16]'),'Branca');assert.deepEqual(plain(run('sessions[0].ident[2].campos')),{10:[null,'10/05/2020'],16:[null,'Branca']})
ctx.sentPacks=[];run("cloud=async(q,b)=>{sentPacks.push(JSON.parse(JSON.stringify(b.dados)))};sending=false")
run("sendPending=sendReal");await run('sendPending()')
const pack=ctx.sentPacks.find(s=>s.ops[0]==='Cadastro');assert.equal(pack.ident.length,3);assert.equal(run('queue().length'),0)
el('cad38').value='Estrela';await run('saveData()');assert.equal(run('sessions[0].ident.length'),1);assert.equal(run('sessions[0].lacre'),undefined);assert.equal(run('sessions[1].ident.length'),3)
assert.match(run("historyPage();$('app').innerHTML"),/Atualizações de cadastro · 4/)
// Com manejo aberto, a mudança vai na própria sessão.
run("sendPending=async()=>{};home();setup();toggle(op.indexOf('Pesagem'))");el('date').value='2026-12-21';el('team').value='T';run('start()')
el('q').value='A002';run('search()');el('idChip').value=chip(778);await run('saveChip()');assert.equal(run('sessions[0].ident.length'),1);assert.deepEqual(plain(run('sessions[0].ops')),['Pesagem']);run('finish()')

// Central: IATF antes da troca, DG depois, peso e exportação no mesmo animal.
const farm=run('rows[0][0]'),A=chip(11),B=chip(12)
ctx.pack=[
 {envio:'ia',base:'b1',farm,date:'2026-10-01',end:'x',team:'T',ops:['IATF'],records:[{id:'M1',rfid:null,loteIA:'L',values:{Touro:'Touro A',Inseminador:'I'},issues:[],time:'2026-10-01T10:00:00.000Z'}]},
 {envio:'tr',base:'b1',farm,date:'2026-10-20',end:'x',team:'T',ops:['Brinco e chip'],records:[],ident:[
  {uid:'c1',tipo:'chip',antes:{id:'M1',rfid:null},depois:{id:'M1',rfid:A},motivo:'Chip colocado',time:'2026-10-20T10:00:00.000Z',date:'2026-10-20',team:'T'},
  {uid:'c2',tipo:'chip',antes:{id:'M1',rfid:A},depois:{id:'M1',rfid:B},motivo:'Caiu ou perdido',time:'2026-10-20T11:00:00.000Z',date:'2026-10-20',team:'T'},
  {uid:'c3',tipo:'numero',antes:{id:'M1',rfid:B},depois:{id:'M9',rfid:B},motivo:'Renumeração da fazenda',time:'2026-10-20T12:00:00.000Z',date:'2026-10-20',team:'T'}]},
 {envio:'dg',base:'b1',farm,date:'2026-11-05',end:'x',team:'T',ops:['DG 30–60','Pesagem'],records:[{id:'M9',rfid:B,loteIA:'L',iaRef:'ia',dgStage:'initial',values:{Resultado:'1 · Prenhe','Peso (kg)':'450'},issues:[],time:'2026-11-05T10:00:00.000Z'}]}]
ctx.herd=[row('M1',null),row('M2',null)].map(r=>{r[0]=farm;r[50]='01/09/2026';r[51]='430';return r})
run("central=true;deskPage='ident';inspected={h:{envio:'b1',fazenda:rows[0][0],criado:'2026-12-19'},base:herd,animals:herd,sheets:[]};packages=received=pack;syncIdentity();herdDashboard();drawIdentity()")
const events=plain(run('rpEvents(inspected).map(e=>[e.id,e.result,!!e.r])'))
assert.deepEqual(events,[['M9','prenhe',true]])
assert.equal(run('inspected.hist.get(inspected.animals[0]).length'),2)
assert.equal(run("conceptRows(packages[0],packages)[7][7]"),'M9');assert.equal(run("conceptRows(packages[0],packages)[7][31]"),'1')
assert.equal(run('received[0].records[0].id'),'M1')
for(const q of ['M1',A,B,'M9']){el('animalSearch').value=q;run('searchHerd()');assert.equal(run('inspected.matches[0][8]'),'M9',q);assert.match(el('animalFile').innerHTML,/Nº M1 → M9/);assert.match(el('animalFile').innerHTML,/registryGo/)}
assert.match(el('identPanel').innerHTML,/A incluir na base oficial/)
// A Central também altera pela ficha: grava na nuvem ou avisa que não gravou.
run("reproPanel=()=>{};cloud=async()=>{throw Error()}");el('animalSearch').value='M2';run('searchHerd()');el('idChip').value=chip(20);await run('saveChip()')
assert.match(el('idMsg').innerHTML,/Não foi gravado/);assert.equal(run("inspected.animals[1][4]"),null)
ctx.up=[];run("cloud=async(q,b)=>{up.push(b)}");await run('saveChip()')
assert.equal(ctx.up[0].tipo,'sessao');assert.deepEqual(plain(ctx.up[0].dados.records),[]);assert.equal(run("inspected.animals[1][4]"),chip(20));assert.match(el('animalFile').innerHTML,/ligado ao brinco M2/)
ctx.herd2=plain(run('inspected.animals'))
run('inspected={...inspected,base:herd2};syncIdentity();herdDashboard();drawIdentity()')
assert.doesNotMatch(el('identPanel').innerHTML,/publishIdentity/);assert.equal(run('rpEvents(inspected)[0].id'),'M9');assert.equal(run('rpEvents(inspected)[0].result'),'prenhe')
// Outro celular baixa as trocas junto com o histórico da fazenda.
run("central=false;activate({envio:'b1',dados:[cols,herd],history:fieldCycles(rows[0][0],pack,[{id:'M1',date:'2026-09-01',bull:'Touro B',raw:'L',dg:'0'}])})")
assert.equal(run("rows[find('"+B+"')][8]"),'M9');assert.equal(run("cycles().filter(t=>t.ops.includes('IATF')&&t.records.some(z=>z.id==='M9')).length"),2)
console.log('OK · ficha no Curral e na Central, vínculo, chip caído, novo número, conflito, base reimportada, parto, IATF, DG, peso e Concept Plus')
})().catch(e=>{console.error(e.stack);process.exitCode=1})
