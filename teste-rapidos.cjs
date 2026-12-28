const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{test}=require('node:test'),{randomUUID}=require('node:crypto')
const [animals,script]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
const cloud=['config','nuvem'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8'))
const herdID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',slot='rp.curral.conta-modelo'
const types=['Morte','Venda','Pesagem','Desmama','Vacina','Vermífugo','Aborto','ECC']
function application(storage=new Map()){
 const nodes=new Map(),prompts=[],el=id=>{if(!nodes.has(id))nodes.set(id,{value:'',innerHTML:'',textContent:'',disabled:false,dataset:{},firstChild:{},setAttribute(){},focus(){},select(){},querySelectorAll(){return []}});return nodes.get(id)}
 el('db').textContent=animals
 const c=vm.createContext({crypto:{randomUUID},AbortSignal,URL,Blob,console,setTimeout,clearTimeout,setInterval,clearInterval,document:{getElementById:el,querySelector:s=>s==='.brand small'?el(s):null,body:{classList:{toggle(){}}}},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:false},addEventListener(){},confirm:m=>(prompts.push(m),true),alert(){},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)}})
 const run=s=>vm.runInContext(s,c)
 run(script.split('</script>')[0]);c.window=c;c.scrollTo=()=>{};cloud.forEach(run)
 storage.set('rp.auth.1',JSON.stringify({user:{id:'conta-modelo'},access_token:'simulado',expires_at:9999999999}))
 run("profile=JSON.parse(localStorage.getItem(authKey));storeKey='"+slot+"'")
 run("activate({envio:'"+herdID+"',dados:db,titular:'conta-modelo'});home()")
 const click=name=>{const text=el('app').innerHTML;const m=[...text.matchAll(/onclick="([^"]+)">([^<]+)<\/button>/g)].find(x=>x[2]===name);assert.ok(m,'Botão não encontrado: '+name);run(m[1].replaceAll('&quot;','"'))}
 return {el,run,click,c,storage,prompts}
}
for(const kind of types)test('rota individual: '+kind,()=>{
 const a=application();a.run('quickMenu()');a.click(kind)
 assert.equal(a.run('page'),'quickEvent')
 assert.match(a.el('app').innerHTML,new RegExp('<h1>'+kind+'</h1>'))
 assert.doesNotMatch(a.el('app').innerHTML,/Novo manejo|Iniciar sessão/)
 assert.equal(a.run('sessions.length'),0)
})
test('Nascimento conserva a rota própria',()=>{
 const a=application();a.run('quickMenu()');a.click('Nascimento');assert.equal(a.run('page'),'quickBirth');assert.equal(a.run('sessions.length'),0)
})
const inputs={
 Morte:['Doença'],Venda:['Abate','Comprador fictício','450'],Pesagem:['330,5'],
 Desmama:['180','Recria'],Vacina:['Vacina exemplo','2 ml'],Vermífugo:['Produto exemplo','5 ml'],
 Aborto:['3 meses'],ECC:['3.25']
}
function start(a,kind,id='0023'){
 a.run('quickMenu()');a.click(kind);a.el('qeAnimal').value=id;a.run('quickEventFind()')
 assert.equal(a.run('quickDraft.animal.id'),'0023')
 a.el('qeDate').value=a.run('localDay()');a.el('qeNote').value='Ocorrência de teste';a.el('qeTeam').value='Teste'
 inputs[kind].forEach((v,i)=>a.el('qeV'+i).value=v)
 if(kind==='Venda'){a.el('salePrice').value='150';a.el('saleUnit').value='@';a.el('saleYield').value='50'}
}
for(const kind of types)test('gravação individual e reabertura: '+kind,()=>{
 const a=application();start(a,kind)
 assert.equal(a.run('sessions.length'),0,'Seleção não cria sessão')
 a.run('quickEventSave()');assert.equal(a.run('page'),'quickDone')
 const [s]=JSON.parse(a.storage.get(slot))
 assert.deepEqual(s.ops,[kind]);assert.ok(s.end);assert.equal(s.expected,1)
 assert.equal(s.records.length,1);assert.equal(s.records[0].id,'0023')
 assert.equal(s.records[0].rfid,'000000000000003');assert.equal(s.records[0].values.Observação,'Ocorrência de teste')
 assert.equal(s.base,herdID);assert.equal(s.farm,'Fazenda Modelo')
 assert.equal(a.run('queue().length'),1)
 const re=application(a.storage);assert.equal(re.run('sessions.length'),1)
 assert.equal(re.run('alive(rows[find("0023")])'),!['Morte','Venda'].includes(kind))
 if(kind==='Venda'){assert.equal(s.records[0].values['Preço por'],'@');assert.equal(s.records[0].values['Rendimento (%)'],'50');assert.equal(a.run('saleValue(sessions[0].records[0].values)'),2250)}
 if(['Pesagem','Desmama'].includes(kind))assert.equal(s.records[0].values.Venda,'NÃO')
 a.run('quickEventSave()');assert.equal(a.run('sessions.length'),1,'Duplo toque não duplica')
})
test('cancelar não cria sessão e respeita rascunho',()=>{
 const a=application();start(a,'Morte');a.run('dirty=true');a.c.confirm=()=>false
 a.run('quickMenu()');assert.equal(a.run('page'),'quickEvent')
 a.c.confirm=()=>true;a.run('quickMenu()');assert.equal(a.run('page'),'quick');assert.equal(a.run('sessions.length'),0)
})
test('manejo coletivo permanece separado e bloqueia sessão incompleta sem início',()=>{
 const a=application();a.run('setup();toggle(13)')
 assert.equal(a.run('page'),'setup');assert.equal(a.run('op[selection[0]]'),'Morte')
 a.run("put([{envio:'aberto',base:activeBase,farm:rows[0][0],date:localDay(),ops:['Morte'],filters:{},expected:1,records:[]}]);home()")
 a.run('quickMenu()');assert.equal(a.run('page'),'home');assert.equal(a.run('sessions[0].envio'),'aberto')
})
test('brinco parcial exige seleção explícita; leitura completa do chip preserva zeros',()=>{
 const a=application();a.run('quickMenu()');a.click('Morte');a.el('qeAnimal').value='023';a.run('quickEventFind()')
 assert.equal(a.run('quickDraft.animal'),null)
 assert.match(a.el('qeMatches').innerHTML,/0023/)
 a.run('deliverChip("000000000000003",()=>{})');assert.equal(a.run('quickDraft.animal.id'),'0023')
})
test('outro chip impede confirmação e não altera o animal',()=>{
 const a=application();start(a,'Pesagem')
 a.run('deliverChip("000000000000004",()=>{})');a.run('quickEventSave()')
 assert.equal(a.run('sessions.length'),0);assert.equal(a.run('quickDraft.animal.id'),'0023')
 a.run('quickKeepAnimal();quickEventSave()');assert.equal(a.run('sessions[0].records[0].id'),'0023')
})
test('peso contendo chip ou data inválida não grava',()=>{
 const a=application();start(a,'Pesagem')
 a.el('qeV0').value='000000000000003';a.run('quickEventSave()');assert.equal(a.run('sessions.length'),0)
 a.el('qeV0').value='450';a.el('qeDate').value='9999-12-31';a.run('quickEventSave()');assert.equal(a.run('sessions.length'),0)
})
test('peso suspeito vira pendência, sem bloquear com confirmação consciente',()=>{
 const a=application();start(a,'Pesagem');a.el('qeV0').value='1900';a.run('quickEventSave()')
 assert.match(a.run('sessions[0].records[0].issues.join(",")'),/Conferir Peso/)
 assert.ok(a.prompts.some(p=>p.includes('Pendências')))
})
test('morte sem causa pede confirmação e guarda a pendência',()=>{
 const a=application();start(a,'Morte');a.el('qeV0').value='';a.c.confirm=()=>false;a.run('quickEventSave()');assert.equal(a.run('sessions.length'),0)
 a.c.confirm=()=>true;a.run('quickEventSave()');assert.match(a.run('sessions[0].records[0].issues.join()'),/Causa da morte/)
 a.run('quickMenu()');a.click('Morte');a.el('qeAnimal').value='0023';a.run('quickEventFind()');assert.equal(a.run('quickDraft.animal'),null)
 assert.match(a.el('qeWarn').textContent,/Morte em/)
})
test('mudança de conta, fazenda ou registros em outra aba impede gravação de rascunho antigo',()=>{
 for(const changed of ["storeKey='outra-conta'","activeBase='outra-base'","localStorage.setItem(storeKey,JSON.stringify([{envio:'outro',end:true,base:activeBase,farm:rows[0][0],ops:['ECC'],records:[]}]))"]){
  const a=application();start(a,'Vacina');a.run(changed);a.run('quickEventSave()')
  assert.equal(a.run('sessions.length'),0);assert.match(a.el('qeWarn').textContent,/dados mudaram/i)
 }
})
test('falha ao gravar preserva histórico e permite repetir',()=>{
 const a=application();start(a,'ECC');const original=a.c.localStorage.setItem
 a.c.localStorage.setItem=()=>{throw Error('simulado: disco cheio')}
 a.run('quickEventSave()');assert.equal(a.run('sessions.length'),0);assert.equal(a.el('qeSave').disabled,false)
 a.c.localStorage.setItem=original;a.run('quickEventSave()');assert.equal(a.run('sessions.length'),1)
})
test('outra fazenda com sessão encerrada não é sobrescrita',()=>{
 const a=application()
 const other={envio:'outro',end:true,base:'outra-base',farm:'Outra Fazenda Fictícia',ops:['ECC'],records:[]}
 a.storage.set(slot,JSON.stringify([other]));start(a,'Morte');a.run('quickEventSave()')
 const stored=JSON.parse(a.storage.get(slot));assert.equal(stored.length,2);assert.deepEqual(stored[1],other)
})
test('mesma ocorrência não se repete sem nova confirmação',()=>{
 const a=application();start(a,'Pesagem');a.run('quickEventSave()')
 // O DOM simulado não descarta nós antigos ao navegar.
 a.el('qeSave').disabled=false
 start(a,'Pesagem');a.c.confirm=()=>false;a.run('quickEventSave()');assert.equal(a.run('sessions.length'),1)
})
test('atualização concorrente anterior à abertura não é descartada',()=>{
 const a=application()
 a.storage.set(slot,JSON.stringify([{envio:'concorrente',end:true,base:herdID,farm:'Fazenda Modelo',ops:['ECC'],records:[]}]))
 a.run('quickMenu()');a.click('Morte');assert.equal(a.run('page'),'quick')
 assert.equal(JSON.parse(a.storage.get(slot))[0].envio,'concorrente')
})
test('fila 1.34: recusa de um lançamento individual não impede o outro e não perde registros',async()=>{
 const a=application()
 a.c.sendPending=()=>{} // Neste teste, o envio é acionado manualmente com respostas fictícias.
 // A aplicação seguinte recupera a mesma fila e usa o sendPending original.
 start(a,'Pesagem');a.run('quickEventSave()');a.el('qeSave').disabled=false
 start(a,'Morte');a.run('quickEventSave()')
 const re=application(a.storage)
 await new Promise(r=>setTimeout(r,0))
 let first=JSON.parse(re.run('JSON.stringify(queue())'))[0].envio,seen=[],reject=true
 re.c.fetch=async(u,o)=>{if(o?.method!=='POST')return {ok:true,status:200,json:async()=>[]}
  const pack=JSON.parse(o.body);seen.push(pack.envio)
  const status=reject&&pack.envio===first?403:201
  return {ok:status<300,status,json:async()=>({})}
 }
 await re.run('sendPending()');assert.equal(seen.length,2)
 assert.equal(re.run('queue().length'),1);assert.equal(re.run('allSessions().length'),2)
 assert.match(re.run('refusedHistory()'),/HTTP 403/)
 reject=false;seen=[];await re.run('sendPending()');assert.deepEqual(seen,[first])
 assert.equal(re.run('queue().length'),0);assert.equal(re.run('allSessions().length'),2)
})
test('mudança de registros durante diálogo de confirmação não sobrescreve a outra aba',()=>{
 const a=application();start(a,'Morte')
 a.c.confirm=()=>{a.storage.set(slot,JSON.stringify([{envio:'concorrente',end:true,base:herdID,farm:'Fazenda Modelo',ops:['ECC'],records:[]} ]));return true}
 a.run('quickEventSave()');assert.equal(a.run('sessions.length'),0)
 assert.equal(JSON.parse(a.storage.get(slot))[0].envio,'concorrente')
 assert.match(a.el('qeWarn').textContent,/durante a confirmação/)
})

function withOpen(a){
 a.run(`const original={envio:'aberto',start:new Date().toISOString(),base:activeBase,farm:rows[0][0],date:localDay(),team:'Grupo',ops:['Morte'],filters:{},expected:8,records:[{id:'A001',issues:[],values:{'Causa da morte':'Doença'},time:new Date().toISOString()}]};
 const anterior={...original,envio:'antigo',end:original.start,ops:['Pesagem'],records:[{id:'A002',issues:[],values:{'Peso (kg)':'301'},time:original.start}]};
 put([original,anterior]);rebuild();home()`)
 return JSON.parse(a.storage.get(slot))
}
for(const k of types)test('preserva manejo e fila com '+k,()=>{
 const a=application(),[open,old]=withOpen(a)
 assert.match(a.el('app').innerHTML,/id="quickOpen"/)
 start(a,k);a.run('quickEventSave()')
 const rows=JSON.parse(a.storage.get(slot))
 assert.deepEqual(rows[0],open);assert.deepEqual(rows[2],old)
 assert.equal(rows.length,3);assert.ok(rows[1].end);assert.deepEqual(rows[1].ops,[k])
 assert.match(a.el('app').innerHTML,/summary\(1\)/)
 const re=application(a.storage)
 assert.deepEqual(JSON.parse(re.run('JSON.stringify(sessions)')),rows)
 assert.deepEqual(JSON.parse(re.run('JSON.stringify(queue().map(s=>s.envio))')),[rows[1].envio,old.envio])
})
test('mudança de titular durante ficha impede gravar sem remover acesso local',()=>{
 const a=application();withOpen(a)
 const before=a.storage.get(slot)
 start(a,'Morte');a.run("activeHerd.titular='outra-conta';quickEventSave();home()")
 assert.match(a.el('app').innerHTML,/Esta conta só consulta/)
 a.run('quickMenu()');assert.equal(a.run('page'),'quick')
 assert.equal(a.storage.get(slot),before)
})
test('reconexão entrega apenas encerradas à Central e preserva origem',async()=>{
 const a=application();withOpen(a);start(a,'Morte');a.run('quickEventSave()')
 await new Promise(r=>setTimeout(r,0))
 const original=a.storage.get(slot),seen=[]
 const re=application(a.storage)
 await new Promise(r=>setTimeout(r,0))
 re.c.navigator.onLine=true
 re.c.fetch=async(u,o)=>{
  if(o?.method!=='POST')return {ok:true,status:200,json:async()=>[]}
  seen.push(JSON.parse(o.body))
  return {ok:true,status:201,json:async()=>({})}
 }
 await re.run('Promise.all([sendPending(),sendPending()])');await re.run('sendPending()')
 assert.deepEqual(seen.map(p=>p.envio),JSON.parse(original).slice(1).map(t=>t.envio))
 assert.equal(re.storage.get(slot),original);assert.equal(re.run('queue().length'),0)
 const desk=application();desk.c.incoming=seen.map(p=>p.dados)
 desk.run('central=true;applySessions(incoming)')
 assert.equal(desk.run("packages.filter(t=>t.end&&t.ops[0]==='Morte'&&t.records[0].id==='0023').length"),1)
 assert.equal(desk.run("packages.some(t=>!t.end)"),false)
 desk.run('renderReport()');assert.match(desk.el('totals').innerHTML,/0023/);assert.match(desk.el('totals').innerHTML,/Morte/);assert.doesNotMatch(desk.el('totals').innerHTML,/A001/)
})

test('DG rápido por monta natural mantém idade, touro e fila offline',()=>{
 const a=application();a.run('quickMenu()');a.click('Diagnóstico de gestação')
 a.el('qeAnimal').value='0023';a.run('quickEventFind()')
 a.el('qeDate').value=a.run('localDay()');a.el('qeV0').value='1 · Prenhe';a.el('iaRef').value='natural'
 a.el('qgestAge').value='90';a.el('qgestUnit').value='dias';a.el('qgestDuration').value='290';a.el('qgestBull').value='Reprodutor fictício'
 a.run('quickEventSave()')
 assert.equal(a.run('page'),'quickDone')
 const z=JSON.parse(a.storage.get(slot))[0].records[0]
 assert.equal(z.iaRef,'natural');assert.equal(z.values['Idade gestacional'],'90');assert.equal(z.values['Reprodutor natural'],'Reprodutor fictício')
 assert.equal(a.run('queue().length'),1)
 const re=application(a.storage)
 assert.equal(re.run('sessions[0].records[0].values["Idade gestacional"]'),'90')
})
