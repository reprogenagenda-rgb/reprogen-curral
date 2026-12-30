// Consolidação 1.46 · os 14 casos pedidos na homologação, em rebanho inventado (FAZENDA TESTE) e nuvem simulada.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{test}=require('node:test'),{randomUUID}=require('node:crypto')
const [modelo,script]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
const nuvemJs=['config','nuvem'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')),cols=JSON.parse(modelo)[0],HOJE='2026-12-22',CONTA='conta-teste'
const chip=k=>'076'+String(k).padStart(12,'0'),plain=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x))
const linha=(farm,id,sexo='FÊMEA',o={})=>Object.assign(Array(72).fill(null),{0:farm,1:sexo,4:o.chip||null,8:id,10:'01/03/2020',13:sexo==='MACHO'?'Touro':'Multípara',14:'NELORE',21:'Açude',42:'Lote 1',59:'Lote 1'},o)
const rebanho=farm=>[linha(farm,'3087'),linha(farm,'3088','FÊMEA',{chip:chip(3088)}),linha(farm,'3089'),linha(farm,'3090'),linha(farm,'T1','MACHO')]
const BASES={'FAZENDA TESTE':'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','FAZENDA TESTE B':'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'}
// Nuvem de mentira com a mesma chave única da de verdade: titular + envio. Repetido responde 409.
function nuvem(){const linhas=new Map();return {linhas,ligada:true,posts:0,sessoes:()=>[...linhas.values()].filter(x=>x.tipo==='sessao').map(x=>x.dados),
 fetch:async function(u,o){if(!this.ligada)throw TypeError('Failed to fetch');const url=String(u)
  if(o?.method==='POST'&&/rp_curral_pacotes/.test(url)){this.posts++;const b=JSON.parse(o.body);if(linhas.has(b.envio))return {ok:false,status:409,json:async()=>({})};linhas.set(b.envio,b);return {ok:true,status:201,json:async()=>({})}}
  if(/envio=eq\./.test(url)){const e=url.match(/envio=eq\.([^&]+)/)[1];return {ok:true,status:200,json:async()=>linhas.has(e)?[{envio:e}]:[]}}
  if(/tipo=eq\.sessao/.test(url)&&/offset=0$/.test(url))return {ok:true,status:200,json:async()=>[...linhas.values()].filter(x=>x.tipo==='sessao').map(x=>({dados:plain(x.dados)}))}
  return {ok:true,status:200,json:async()=>[]}}}}
function aparelho({farm='FAZENDA TESTE',storage=new Map(),servidor=nuvem(),history=[]}={}){
 const nodes=new Map(),avisos=[],el=id=>{if(!nodes.has(id))nodes.set(id,{value:'',innerHTML:'',textContent:'',className:'',disabled:false,hidden:false,dataset:{},style:{},firstChild:{},classList:{toggle(){},add(){},remove(){}},setAttribute(k,v){this['@'+k]=v},focus(){},select(){},insertAdjacentHTML(){},addEventListener(){},querySelectorAll(){return []},querySelector(){return this.sexo?{textContent:this.sexo}:null}});return nodes.get(id)}
 el('db').textContent=modelo
 const c=vm.createContext({crypto:{randomUUID},AbortSignal,URL,Blob,console,setTimeout,clearTimeout,setInterval,clearInterval,Event:class{},document:{getElementById:el,querySelector:s=>s==='.brand small'?el(s):null,body:{classList:{toggle(){}}}},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},confirm:m=>(avisos.push(m),true),alert:m=>avisos.push(m),fetch:(u,o)=>servidor.fetch(u,o),localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)}})
 const run=s=>vm.runInContext(s,c)
 run(script.split('</script>')[0]);c.window=c;c.scrollTo=()=>{};nuvemJs.forEach(run);c.localDay=()=>HOJE
 storage.set('rp.auth.1',JSON.stringify({user:{id:CONTA,email:'teste@teste'},access_token:'simulado',expires_at:9999999999}))
 c.B={envio:BASES[farm],dados:[cols,rebanho(farm)],titular:CONTA,history,historyStamp:'2026-12-22T10:00:00Z'}
 run("profile=JSON.parse(localStorage.getItem(authKey));storeKey='rp.curral."+CONTA+"';activate(B);home()")
 // Leva para os campos simulados o que a tela desenhou.
 const le=()=>{for(const h of [el('app').innerHTML,el('result').innerHTML,el('qbForm').innerHTML,el('qbSecond')?.innerHTML||'',el('qeForm').innerHTML])for(const m of h.matchAll(/<(\w+)([^>]*?)\sid="([^"]+)"([^>]*)>/g)){const a=m[2]+m[4],n=el(m[3]);n.hidden=/\shidden(?=[\s>]|$)/.test(a);if(m[1]==='input')n.value=a.match(/value="([^"]*)"/)?.[1]??'';if(m[1]==='select')n.value=h.slice(m.index).match(/<select.*?<\/select>/s)?.[0].match(/value="([^"]*)" selected/)?.[1]||'';if(m[1]==='button')n.disabled=/\sdisabled/.test(a)}}
 const api={el,run,c,storage,avisos,servidor,le,rows:()=>plain(run('rows')),acha:id=>plain(run("rows[find('"+id+"')]")),
  estado:(id,dia=HOJE)=>run("(r=>reproState(r,cycles(),'"+dia+"',rows.filter(x=>key(x[28])===key(r[8])).map(x=>x[10])).status)(rows[find('"+id+"')])"),
  rumo:(id,dia=HOJE)=>plain(run("(r=>destinoAtual(resumoMatriz(r,cycles(),'"+dia+"',false,[])))(rows[find('"+id+"')])")),
  abrir(ops,dia=HOJE){run('if(sessions[0]&&!sessions[0].end)finish();home();setup()');for(const o of ops)run('toggle(op.indexOf('+JSON.stringify(o)+'))');el('date').value=dia;el('team').value='Teste';run('start()');le();run('beginWork()')},
  ler(q){el('q').value=q;run('search()');le()},
  campo(o){const nomes=plain(run('fieldNames(sessions[0])'));for(const [k,v] of Object.entries(o))el('v'+nomes.indexOf(k)).value=v},
  salvar(){run('confirmRow(true)');le()},ultimo:()=>plain(run('sessions[0].records.at(-1)')),
  ficha:id=>run("page='read';resumoConsulta(rows[find('"+id+"')])").replace(/<[^>]+>/g,'|').replace(/\|+/g,'|')}
 return api
}
function dg(a,id,resultado,destino,dia){
 a.abrir(['DG 30–60'],dia);a.ler(id);a.campo({Resultado:resultado,'Ciclicidade DG':/^0/.test(resultado)?'SIM':''});if(destino)a.el('destV').value=destino;a.salvar()
}
const gemeos=(a,o={})=>{Object.assign(a.el('twOn'),{value:'2'});for(const k of ['id','sexo','kg','estado'])a.el('tw-'+k).value=o[k]??({sexo:'Macho',estado:'Viva'}[k]||'')}
function parto(a,mae,um={},dois){a.ler(mae);a.campo({'Sexo da cria':'Fêmea','Condição':'Viva',...um});if(dois)gemeos(a,dois);a.salvar()}
const COD='3087-'+HOJE
// Espera o envio em andamento terminar, sem depender da pressa do computador.
const quieto=async a=>{for(let i=0;i<2000;i++){await new Promise(r=>setTimeout(r,2));if(!a.run('sending'))return}throw Error('o envio não terminou')}

for(const [n,destino,texto] of [['01','Monta natural','Encaminhada para monta natural'],['02','Descarte','Marcada para descarte'],['03','Permanece no rebanho','Permanece no rebanho']])
test(n+' · DG de matriz vazia: '+destino,()=>{
 const a=aparelho(),antes=JSON.stringify(a.acha('3087'))
 dg(a,'3087','0 · Vazia',destino)
 const z=a.ultimo();assert.equal(z.values.Resultado,'0 · Vazia','o diagnóstico não muda');assert.equal(z.values['Destino da matriz'],destino);assert(!z.issues.some(x=>/estino/.test(x)))
 // Destino não é situação reprodutiva: continua Vazia, no rebanho, sem cobertura e com o cadastro intacto.
 a.run('finish()');assert.equal(a.estado('3087'),'Vazia');assert.equal(a.run("alive(rows[find('3087')])"),true);assert.equal(JSON.stringify(a.acha('3087')),antes);assert.equal(a.run('sessions[0].ident'),undefined)
 assert.equal(a.rumo('3087').destino,destino);assert.match(a.ficha('3087'),new RegExp('Vazia.*Destino · 22/12/2026\\|'+texto))
 assert.match(a.run('dgTotals(sessions[0])').replace(/<[^>]+>/g,'|'),{'01':/1 para monta natural/,'02':/1 para descarte/,'03':/1 no rebanho/}[n])
 // Filtro da consulta e resumo da Central acham a matriz pelo destino.
 assert.deepEqual(plain(a.run("destinoLista(rows,cycles(),localDay()).map(x=>[x.r[8],x.destino])")),[['3087',destino]])
 // O destino vale até o próximo evento reprodutivo.
 dg(a,'3087','1 · Prenhe','','2027-02-20');a.run('finish()');assert.equal(a.rumo('3087','2027-02-21'),null);assert.equal(a.estado('3087','2027-02-21'),'Prenha')
})
test('02b · Vaca marcada para descarte avisa no protocolo novo, sem impedir, e 0D antigo continua lido',()=>{
 const a=aparelho();dg(a,'3087','0 · Vazia','Descarte');a.abrir(['IATF'],'2026-12-23');a.el('v0Source').dataset={};a.ler('3087');assert.match(a.el('brNotes').innerHTML,/Marcada para descarte em 22\/12\/2026/)
 assert.equal(a.run("destinoDe({Resultado:'0D · Vazia para descarte'})"),'Descarte');assert.equal(a.run("destinoDe({Resultado:'1 · Prenhe','Destino da matriz':'Descarte'})"),'');assert.deepEqual(plain(a.run("[destinoDe({Resultado:'Descarte'}),semDG({Resultado:'Descarte'}),semDG({Resultado:'0D · Vazia para descarte'})]")),['Descarte',true,false],'descarte sem DG entra na mesma lista desde a 1.47')
 // Sem escolher destino, nada trava e nada é inventado.
 const b=aparelho();dg(b,'3087','0 · Vazia');assert.equal(b.ultimo().values['Destino da matriz'],undefined);assert.equal(b.rumo('3087'),null);b.run('finish()');assert.match(b.run('destinoFacts(sessions[0])'),/1 sem destino definido/)
 // Concept Plus mantém 0 e 1.
 assert.equal(String(plain(b.run("String(sessions[0].records[0].values.Resultado).match(/^[01]/)[0]"))),'0')
})
test('04 · Parto simples sem brinco: identificação automática pela mãe e pela data',()=>{
 const a=aparelho();a.abrir(['Parto']);parto(a,'3087',{'Peso ao nascer (kg)':'32'})
 const z=a.ultimo(),c=a.acha(COD);assert.deepEqual(z.issues,[],'falta de brinco não vira pendência');assert.equal(z.values['Brinco da cria'],COD)
 assert.deepEqual([c[8],c[1],c[10],c[28],c[49]],[COD,'FÊMEA','22/12/2026','3087',32]);assert.equal(a.run('nameAt(rows[find("'+COD+'")])'),'Cria da 3087')
 assert.match(a.run('birthFacts(sessions[0])'),/1 parto · 1 cria</)
 // Brinco definitivo entra depois e não é trocado de volta, nem reabrindo a base.
 a.run("sessions[0].ident.push(newEvent('numero',{id:'"+COD+"',rfid:null},{id:'18700',rfid:null},'Brinco colocado'));put(sessions);rebuild()")
 assert.equal(a.run("find('"+COD+"')"),undefined);assert.equal(a.acha('18700')[28],'3087');a.run('rebuild();rebuild();finish()');assert.equal(a.rows().filter(r=>r[28]==='3087').length,1)
 assert.match(a.ficha('3087'),/18700.*Peso ao nascer\|32 kg/,'o peso do parto segue o número novo')
})
test('05 · Parto gemelar sem brincos: um parto, duas crias, identificações distintas',()=>{
 const a=aparelho();a.abrir(['Parto']);parto(a,'3087',{'Peso ao nascer (kg)':'27'},{kg:'25,5'})
 assert.equal(a.run('sessions[0].records.length'),1);const [x,y]=[a.acha(COD),a.acha(COD+'-2')]
 assert.deepEqual([x[1],x[49],x[28],y[1],y[49],y[28]],['FÊMEA',27,'3087','MACHO',25.5,'3087']);assert.equal(a.rows().length,7)
 assert.deepEqual(plain(a.run('birthCount(sessions[0])')),{partos:1,crias:2,gemelares:1,natimortas:0});assert.equal(a.run('nameAt(rows[find("'+COD+'-2")])'),'Cria 2 da 3087')
 // Corrigir o mesmo parto não cria animal nem parto a mais. Tirar a 2ª cria desfaz só ela.
 a.ler('3087');assert.equal(a.el('twOn').value,'2');assert.equal(a.el('tw-id').value,'');assert.equal(a.el('tw-kg').value,'25,5');gemeos(a,{kg:'26',sexo:'Fêmea'});a.salvar();assert.equal(a.rows().length,7);assert.equal(a.acha(COD+'-2')[1],'FÊMEA')
 a.ler('3087');a.el('twOn').value='1';a.salvar();assert.equal(a.rows().length,6);assert.equal(a.run("find('"+COD+"-2')"),undefined);assert.equal(a.ultimo().values['Crias do parto'],undefined)
 // Uma natimorta conta no parto e não entra no rebanho.
 a.ler('3088');a.campo({'Sexo da cria':'Macho','Condição':'Natimorta'});gemeos(a);a.salvar();assert.equal(a.rows().filter(r=>r[28]==='3088').length,1);assert.deepEqual(plain(a.run('birthCount(sessions[0])')),{partos:2,crias:3,gemelares:1,natimortas:1})
})
test('06 · Parto gemelar com brincos, misto e com brinco repetido',()=>{
 const a=aparelho();a.abrir(['Parto']);parto(a,'3087',{'Brinco da cria':'9001'},{id:'9002'});assert.equal(a.acha('9001')[28],'3087');assert.equal(a.acha('9002')[1],'MACHO');assert.equal(a.run("rows.some(r=>untagged(r[8]))"),false)
 parto(a,'3088',{'Brinco da cria':'9003'},{});assert.equal(a.acha('3088-'+HOJE)[28],'3088')
 parto(a,'3089',{'Brinco da cria':'9010'},{id:'9010'});assert.deepEqual(a.ultimo().issues,['Conferir brinco da 2ª cria']);assert.equal(a.rows().filter(r=>r[8]==='9010').length,1)
 parto(a,'3090',{'Brinco da cria':'9001'},{id:'9012'});assert.deepEqual(a.ultimo().issues,['Conferir brinco da cria']);assert.equal(a.acha('9001')[28],'3087','o brinco continua da primeira dona')
})
test('06b · Lista nova da fazenda já com os números: gêmeos não duplicam nem trocam de identidade',()=>{
 const soma=(a,...n)=>{a.c.novas=n.map(([id,sexo,kg])=>linha('FAZENDA TESTE',id,sexo,{10:'22/12/2026',28:'3087',49:kg??null}));a.run('baseRows=B.dados[1].concat(novas);rebuild()');return a.rows().filter(r=>r[28]==='3087').map(r=>r[8]).sort()}
 const monta=(um,dois)=>{const a=aparelho();a.abrir(['Parto']);parto(a,'3087',um,dois);a.run('finish()');return a},hoje=(a,id)=>a.run("currentIdentity(plan,'"+id+"',null,'2026-12-22T00:00:00Z').id")
 let a=monta({'Sexo da cria':'Fêmea'},{sexo:'Macho'});assert.deepEqual(soma(a,['9302','MACHO'],['9301','FÊMEA']),['9301','9302']);assert.equal(hoje(a,COD),'9301');assert.equal(hoje(a,COD+'-2'),'9302')
 // Mesmo sexo: o peso ao nascer decide.
 a=monta({'Sexo da cria':'Fêmea','Peso ao nascer (kg)':'25'},{sexo:'Fêmea',kg:'29'});assert.deepEqual(soma(a,['9301','FÊMEA',29],['9302','FÊMEA',25]),['9301','9302']);assert.equal(hoje(a,COD),'9302');assert.equal(hoje(a,COD+'-2'),'9301')
 // Só uma das gêmeas iguais voltou na lista: não dá para saber qual. Nada é juntado por palpite.
 a=monta({'Sexo da cria':'Fêmea'},{sexo:'Fêmea'});assert.deepEqual(soma(a,['9301','FÊMEA']),[COD,COD+'-2','9301'].sort())
 // Dois aparelhos lançaram o mesmo parto e depois veio a lista: continua um animal só.
 a=monta({'Sexo da cria':'Fêmea'});const b=monta({'Sexo da cria':'Fêmea'});a.c.outra=plain(b.run('sessions'));a.run('farmHistory=outra');assert.deepEqual(soma(a,['9301','FÊMEA']),['9301'])
})
// Nascimento rápido, a tela mais usada no campo.
function nascer(a,mae,um={},dois){
 a.run('quickMenu();quickBirth()');a.le();a.el('qbMother').value=mae;a.run('quickSelect()');a.le();a.el('qbMother').value=mae;a.el('qbDate').value=HOJE;a.el('qbSecond').hidden=!dois
 for(const [s,o,n] of [['',um,1],['2',dois,2]])if(o){a.el('qbTag'+s).value=o.id||'';a.el('qbKg'+s).value=o.kg||'';a.el('qbState'+s).value=o.estado||'Viva';a.el('qbCalf'+n).sexo=o.sexo||'Fêmea'}
 a.el('qbSave').disabled=false;a.run('quickSave()')
}
test('07 · Parto gemelar offline e sincronização posterior',async()=>{
 const s=nuvem(),a=aparelho({servidor:s});s.ligada=false;a.c.navigator.onLine=false
 nascer(a,'3087',{kg:'28'},{kg:'26',sexo:'Macho'});await quieto(a)
 assert.equal(s.linhas.size,0);assert.equal(a.run('queue().length'),1);assert(a.acha(COD)&&a.acha(COD+'-2'),'as duas crias já existem no aparelho')
 // Fecha e abre o aplicativo ainda sem rede.
 const b=aparelho({servidor:s,storage:a.storage});b.c.navigator.onLine=false;assert.equal(b.run('queue().length'),1);assert(b.acha(COD+'-2'));await quieto(b)
 s.ligada=true;b.c.navigator.onLine=true;await b.run('sendPending()');assert.equal(b.run('queue().length'),0);assert.equal(s.linhas.size,1)
 // Outro aparelho baixa e vê o mesmo parto, com as mesmas identificações.
 const c=aparelho({servidor:s,history:s.sessoes()});assert.deepEqual(c.rows().filter(r=>r[28]==='3087').map(r=>[r[8],r[1],r[49]]),[[COD,'FÊMEA',28],[COD+'-2','MACHO',26]])
 assert.deepEqual(plain(c.run('contaPartos(cycles().flatMap(t=>t.records.map(z=>({id:z.id,d:frStamp(t.date),values:z.values}))))')),{partos:1,crias:2,gemelares:1,natimortas:0})
})
test('08 · Reenvio sem duplicidade, inclusive de dois aparelhos sem rede',async()=>{
 const s=nuvem(),a=aparelho({servidor:s});nascer(a,'3087',{},{sexo:'Macho'});await quieto(a);await a.run('sendPending()');assert.equal(s.linhas.size,1)
 // A confirmação se perde e o manejo vai de novo: a nuvem responde 409 e nada duplica.
 const envio=a.run('sessions[0].envio');a.storage.delete('rp.curral.'+CONTA+envio);assert.equal(a.run('queue().length'),1);await a.run('sendPending()');assert.equal(s.linhas.size,1);assert.equal(a.run('queue().length'),0)
 // A mesma sessão no aparelho e no histórico baixado conta uma vez.
 const b=aparelho({storage:a.storage,servidor:s,history:s.sessoes()});assert.equal(b.rows().filter(r=>r[28]==='3087').length,2);assert.equal(b.run('cycles().length'),1)
 // Outro aparelho, também sem rede, lançou o mesmo parto: fica um parto com duas crias, e a repetição vai para revisão.
 const d=aparelho({servidor:s});nascer(d,'3087',{},{sexo:'Macho'});await quieto(d);await d.run('sendPending()');assert.equal(s.linhas.size,2)
 const e=aparelho({servidor:s,history:s.sessoes()});assert.equal(e.rows().filter(r=>r[28]==='3087').length,2);assert.equal(plain(e.run("[...plan.status.values()]")).filter(x=>x==='conflito').length,2)
 assert.deepEqual(plain(e.run('contaPartos(cycles().flatMap(t=>t.records.map(z=>({id:z.id,d:frStamp(t.date),values:z.values}))))')),{partos:1,crias:2,gemelares:1,natimortas:0})
 // Gêmeos lançados em duas vezes, com confirmação, também são um parto.
 const f=aparelho();nascer(f,'3088',{});nascer(f,'3088',{sexo:'Macho'});assert(f.avisos.some(x=>/outra cria do mesmo parto/.test(x)));assert.equal(f.rows().filter(r=>r[28]==='3088').length,2)
 assert.equal(f.run("resumoMatriz(rows[find('3088')],cycles(),localDay(),false,[]).eventos.filter(e=>e.tipo==='Parto').length"),1)
})
test('09 · Consulta das duas crias na ficha da matriz, no Curral e na Central',()=>{
 const a=aparelho();nascer(a,'3087',{kg:'28'},{kg:'26',sexo:'Macho'});const t=a.ficha('3087')
 assert.match(t,/Crias do último parto · 2/);assert.match(t,/Cria da 3087\|Sem chip cadastrado\|Identificação automática\|3087-2026-12-22\|.*Sexo\|FÊMEA.*Peso ao nascer\|28 kg/);assert.match(t,/Cria 2 da 3087\|.*Sexo\|MACHO.*Peso ao nascer\|26 kg/);assert.equal((t.match(/Partos · 1\|/)||[]).length,1,'um parto no histórico')
 assert.match(a.ficha(COD+'-2'),/Mãe · \|3087/)
 a.c.pack=plain(a.run('sessions'))
 for(const k of ['db1','db21','db43','measurements'])a.el(k).value=''
 a.run("central=true;deskPage='find';loadedSessions=true;inspected={h:{envio:B.envio,fazenda:'FAZENDA TESTE',criado:'2026-12-01'},base:B.dados[1],animals:B.dados[1],sheets:[]};packages=received=pack;syncIdentity()")
 const w=a.run("timeline(inspected.animals.find(r=>r[8]==='3087'))").replace(/<[^>]+>/g,'|');assert.match(w,/Crias do último parto · 2/);assert.match(w,/28 kg/);assert.match(w,/26 kg/)
})
test('10 · Histórico reprodutivo protegido',()=>{
 const ia={envio:'11111111-1111-4111-8111-111111111111',base:BASES['FAZENDA TESTE'],farm:'FAZENDA TESTE',date:'2026-03-05',end:'2026-03-05T12:00:00Z',ops:['IATF'],filters:{},records:[{id:'3087',rfid:null,values:{Touro:'TOURO TESTE',Inseminador:'I'},issues:[],time:'2026-03-05T11:00:00Z'}]}
 const pre={envio:'22222222-2222-4222-8222-222222222222',base:BASES['FAZENDA TESTE'],farm:'FAZENDA TESTE',date:'2026-04-10',end:'2026-04-10T12:00:00Z',ops:['DG 30–60'],filters:{},records:[{id:'3087',rfid:null,iaRef:ia.envio,values:{Resultado:'1 · Prenhe'},issues:[],time:'2026-04-10T11:00:00Z'}]}
 const a=aparelho({history:[ia,pre]}),antes=JSON.stringify([ia,pre]),base=JSON.stringify(a.c.B.dados[1])
 assert.equal(a.estado('3087'),'Prenha');nascer(a,'3087',{},{sexo:'Macho'})
 assert.equal(JSON.stringify(plain(a.run('farmHistory'))),antes,'sessões anteriores intactas');assert.equal(JSON.stringify(plain(a.run('baseRows'))),base,'base importada intacta')
 const e=plain(a.run("resumoMatriz(rows[find('3087')],cycles(),localDay(),false,[]).eventos.map(e=>e.tipo)"));assert.deepEqual(e.sort(),['DG','IATF','Parto']);assert.equal(a.estado('3087'),'Vazia')
 // Outro parto antes do tempo fisiológico continua recusado.
 const b=aparelho({history:plain(a.run('sessions'))});b.c.localDay=()=>'2027-03-01';b.run("quickMenu();quickBirth()");b.le();b.el('qbMother').value='3087';b.run('quickSelect()');b.le();b.el('qbMother').value='3087';b.el('qbDate').value='2027-03-01';b.el('qbSecond').hidden=false;b.el('qbSave').disabled=false;b.run('quickSave()');assert.match(b.el('qbWarn').textContent,/Pariu há 69 dias/);assert.equal(b.run('sessions.length'),0)
 // Prenha com lançamento de protocolo segue exigindo retificação.
 const c=aparelho({history:[ia,pre]});c.abrir(['D0'],'2026-05-10');c.ler('3087');assert.equal(c.run('ask.d0Blocked'),true)
})
test('11 · Isolamento entre propriedades com os mesmos números',async()=>{
 const s=nuvem(),storage=new Map(),a=aparelho({servidor:s,storage});nascer(a,'3087',{},{sexo:'Macho'});dg(a,'3088','0 · Vazia','Descarte');a.run('finish()')
 const b=aparelho({farm:'FAZENDA TESTE B',servidor:s,storage});assert.equal(b.run('sessions.length'),0);assert.equal(b.rows().length,5);assert.equal(b.rumo('3088'),null);assert.equal(b.run("find('"+COD+"')"),undefined)
 nascer(b,'3087',{sexo:'Macho'});assert.equal(b.acha(COD)[0],'FAZENDA TESTE B');await quieto(b);await b.run('sendPending()')
 const fazendas=[...s.linhas.values()].map(x=>[x.fazenda,x.dados.farm]);assert(fazendas.every(([x,y])=>x===y));assert.equal(new Set(fazendas.map(x=>x[0])).size,2)
 const c=aparelho({servidor:s,history:s.sessoes()});assert.equal(c.rows().filter(r=>r[28]==='3087').length,2,'a cria da outra fazenda não entra');assert.equal(c.acha(COD)[1],'FÊMEA')
})
test('12 · Versão e cache andam juntos',()=>{
 const js=fs.readFileSync('dist/nuvem.js','utf8'),sw=fs.readFileSync('dist/sw.js','utf8'),v=k=>js.match(new RegExp(k+"='(\\d+\\.\\d+)'"))[1]
 assert.equal(sw.match(/version=prefix\+'([\d-]+)'/)[1].replace('-','.'),v('appVersion'));const n=x=>x.split('.').reduce((a,b)=>a*1000+ +b,0)
 assert(n(v('appVersion'))>n('1.45'),'cache posterior ao que está no ar');assert(n(v('curralVersion'))>n('1.42'));assert(n(v('centralVersion'))>n('1.45'));assert.equal(v('windowsVersion'),'1.31','o Windows não muda sem autorização')
 for(const f of ['index.html','central.html','nuvem.js','config.js'])assert(sw.includes("'"+f+"'"),f)
})
test('13 · Lançamentos rápidos com gêmeos, destino e cria achada pela mãe',()=>{
 const a=aparelho();a.run('quickMenu()');for(const t of ['Nascimento','Cadastrar animal','Diagnóstico de gestação','Pesagem','Desmama','Vacina','Vermífugo','Aborto','Venda','Morte','ECC'])assert(a.el('app').innerHTML.includes('>'+t+'<'),t)
 nascer(a,'3087',{id:'9001'},{id:'9001'});assert.match(a.el('qbWarn').textContent,/mesmo brinco/);assert.equal(a.run('sessions.length'),0)
 nascer(a,'3087',{kg:'28'},{kg:'26',sexo:'Macho'});assert.equal(a.run('page'),'quickDone');assert.match(a.el('app').innerHTML,/1 parto · 2 crias/);assert.deepEqual(plain(a.run('sessions[0].records[0].issues')),[]);a.run('quickSave()');assert.equal(a.run('sessions.length'),1,'duplo toque não duplica')
 const rapido=(tipo,id)=>{a.run('quickMenu();quickEvent(op.indexOf('+JSON.stringify(tipo)+'))');a.le();a.el('qeWarn').textContent='';a.el('qeAnimal').value=id;a.run('quickEventFind()');a.le()}
 rapido('DG 30–60','3088');a.el('qeDate').value=HOJE;a.el('qeV0').value='0 · Vazia';a.el('qeDest').value='Monta natural';a.el('qeSave').disabled=false;assert.doesNotMatch(a.el('qeForm').innerHTML,/0D ·/);a.run('quickEventSave()')
 assert.equal(a.run("sessions[0].records[0].values['Destino da matriz']"),'Monta natural');assert.equal(a.estado('3088'),'Vazia');assert.equal(a.rumo('3088').destino,'Monta natural')
 // Morte digitando a mãe pergunta quem foi. A vaca não sai do rebanho por engano.
 rapido('Morte','3087');assert.equal(a.run('quickDraft.animal'),null);assert.match(a.el('qeWarn').textContent,/Escolha a vaca ou a cria/);assert.match(a.el('qeMatches').innerHTML,/Cria 2 da 3087/)
 a.run("quickEventChoose(find('"+COD+"-2'))");a.le();a.el('qeDate').value=HOJE;a.el('qeV0').value='Doença';a.el('qeSave').disabled=false;a.run('quickEventSave()');assert.equal(a.run("alive(rows[find('"+COD+"-2')])"),false);assert.equal(a.run("alive(rows[find('3087')])&&alive(rows[find('"+COD+"')])"),true)
})
test('14 · Funções das versões 1.42 a 1.45 continuam juntas e o formato antigo segue lido',()=>{
 const a=aparelho();assert.match(a.run('animalIdentity("3088","'+chip(3088)+'")'),/idChip">076000000003088/) // 1.42
 a.abrir(['DG 30–60']);assert.equal(a.run('countText(sessions[0])'),'0 examinadas');a.ler('3089');assert.match(a.el('result').innerHTML,/id="dgSituation"/);assert.match(a.el('result').innerHTML,/SDG · Reavaliar/);a.run('notThis()') // 1.44
 for(const f of ['criasDaMatriz','farmCards','renderFarmBoard','dgDirect','dgSituation','reproReviewPanel','cadastroOpen','quickEventSave','openScaleBox','testReader','refusedHistory','exportConcept','waPage'])assert.equal(a.run('typeof '+f),'function',f)
 // Parto lançado antes da 1.46 não ganha 2ª cria nem parto a mais.
 const velho={envio:'33333333-3333-4333-8333-333333333333',base:BASES['FAZENDA TESTE'],farm:'FAZENDA TESTE',date:'2026-11-20',end:'2026-11-20T12:00:00Z',ops:['Parto'],filters:{},records:[{id:'3088',rfid:chip(3088),values:{'Brinco da cria':'8001','Sexo da cria':'Macho','Peso ao nascer (kg)':'30','Condição':'Viva'},issues:[],time:'2026-11-20T11:00:00Z'}],ident:[{uid:'cria:x:3088',tipo:'novo',antes:null,depois:{id:'8001',rfid:null},motivo:'Nascimento',time:'2026-11-20T11:00:00Z',date:'2026-11-20',team:'T',ficha:linha('FAZENDA TESTE','8001','MACHO',{10:'20/11/2026',28:'3088'})}]}
 const b=aparelho({history:[velho]});assert.deepEqual(plain(b.run('birthCount(cycles()[0])')),{partos:1,crias:1,gemelares:0,natimortas:0});assert.match(b.ficha('3088'),/Última cria\|8001\|.*Peso ao nascer\|30 kg/)
 // Os campos da 1ª cria e os eventos seguem no formato que o Windows 1.31 e o WhatsApp já leem.
 const c=aparelho();nascer(c,'3087',{kg:'28'},{sexo:'Macho'});const s=plain(c.run('sessions[0]'));assert.deepEqual(['Brinco da cria','Sexo da cria','Peso ao nascer (kg)','Condição'].map(k=>s.records[0].values[k]),[COD,'Fêmea','28','Viva']);assert(Object.values(s.records[0].values).every(v=>typeof v==='string'))
 assert.deepEqual(s.ident.map(e=>[e.tipo,e.depois.id,e.ficha.length]),[['novo',COD,72],['novo',COD+'-2',72]]);assert.equal(new Set(s.ident.map(e=>e.uid)).size,2)
})

// 1.47 · nada trava o DG, e o descarte é uma lista só.
const tela=a=>a.el('result').innerHTML.replace(/<[^>]+>/g,'|').replace(/\|+/g,'|')
const toque=(a,t)=>{const m=[...a.el('result').innerHTML.matchAll(/alertAct\[(\d)\]\(\)"><b>([^<]*)/g)].find(m=>m[2].startsWith(t));assert(m,'sem a opção '+t);a.run('alertAct['+m[1]+']()');a.le()}
function baixa(a,id,tipo='Morte'){a.abrir([tipo],'2026-12-20');a.ler(id);a.campo(tipo==='Morte'?{'Causa da morte':'Outra'}:{'Destino da venda':'Abate'});a.salvar();a.run('finish()')}
for(const tipo of ['Morte','Venda'])test('15 · DG de vaca com '+tipo.toLowerCase()+' lançada por engano: mesmo aviso dos outros manejos',()=>{
 for(const [opcao,viva] of [['Está no rebanho',true],['Registrar assim mesmo',false]]){
  const a=aparelho();baixa(a,'3089',tipo);assert.equal(a.run("alive(rows[find('3089')])"),false)
  a.abrir(['DG 30–60']);a.ler('3089');assert.match(tela(a),/Alerta: saiu do rebanho/);assert.doesNotMatch(tela(a),/indisponível/);assert.equal(a.run('sessions[0].records.length'),0,'nada é gravado sem a escolha')
  toque(a,opcao);a.campo({Resultado:'0 · Vazia','Ciclicidade DG':'SIM'});a.salvar()
  assert.equal(a.run('sessions[0].records.length'),1);assert.equal(a.ultimo().values.Resultado,'0 · Vazia');assert.equal(a.run("alive(rows[find('3089')])"),viva)
  assert.equal(a.ultimo().issues.includes('Conferir saída do rebanho'),!viva)
  // A saída lançada continua no histórico, e corrigir o DG não pergunta de novo.
  a.ler('3089');assert.doesNotMatch(tela(a),/saiu do rebanho/);a.run('notThis()');a.run('finish()');assert(a.run("sessions.some(s=>s.ops[0]==='"+tipo+"'&&s.records[0].id==='3089')"));assert.equal(a.estado('3089'),'Vazia')
 }
})
test('16 · DG com cadastro que não combina: avisa, deixa registrar e fica para conferir',()=>{
 const casos=[['3090','Bezerra','Conferir cadastro','r[10]="01/10/2026"'],['3089','Confira o sexo','Conferir cadastro','r[1]=null'],['3088','Animal vendido','Conferir cadastro','r[31]="01/12/2026"']]
 for(const [id,motivo,pendencia,muda] of casos){
  const a=aparelho();if(muda)a.run("(()=>{const r=rows[find('"+id+"')];"+muda+"})()")
  a.abrir(['DG 30–60']);a.ler(id);assert.match(tela(a),/confira o animal/);assert.match(tela(a),new RegExp(motivo));assert.equal(a.run('sessions[0].records.length'),0)
  toque(a,'Registrar assim mesmo');a.campo({Resultado:'0 · Vazia','Ciclicidade DG':'SIM'});a.salvar();assert.equal(a.run('sessions[0].records.length'),1,id);assert(a.ultimo().issues.includes(pendencia),id+' '+a.ultimo().issues)
 }
 // Macho não recebe diagnóstico em nenhum caminho: nem no manejo, nem junto do D0, nem no lançamento rápido, nem forçando a gravação.
 for(const ops of [['DG 30–60'],['DG final'],['DG 30–60','D0'],['DG 30–60','Pesagem']]){
  const m=aparelho();m.abrir(ops);m.ler('T1');assert.match(tela(m),/Macho não recebe diagnóstico/,ops.join());assert.doesNotMatch(tela(m),/Registrar assim mesmo/)
  m.run("enter(find('T1'),{conferir:true,fora:true,volta:true})");assert.match(tela(m),/Macho não recebe diagnóstico/)
  m.run("(()=>{const r=rows[find('T1')],s=r[1];r[1]='FÊMEA';enter(find('T1'),{conferir:true});r[1]=s})()");m.salvar();assert.equal(m.run('sessions[0].records.length'),0,ops.join())
 }
 // Quem está certo não vê aviso nenhum, e os outros manejos não mudam.
 const b=aparelho();b.abrir(['DG 30–60']);b.ler('3087');assert.match(b.el('result').innerHTML,/id="capture"/);b.run('notThis();finish()');b.abrir(['Pesagem']);b.ler('T1');assert.match(b.el('result').innerHTML,/id="capture"/)
})
test('17 · Descarte sem DG e vazia para descarte ficam na mesma lista, sem inventar diagnóstico',()=>{
 const a=aparelho(),antes=a.estado('3088');dg(a,'3087','0 · Vazia','Descarte');a.ler('3088');a.campo({Resultado:'Descarte','Ciclicidade DG':''});a.salvar()
 const z=a.ultimo();assert.equal(z.values.Resultado,'Descarte');assert.equal(z.values['Destino da matriz'],undefined,'o registro não muda de formato')
 assert.match(a.run('dgTotals(sessions[0])').replace(/<[^>]+>/g,'|').replace(/\|+/g,'|'),/Destino das matrizes\|2 para descarte \(1 sem DG\)/);assert.match(a.run('dgTotals(sessions[0])').replace(/<[^>]+>/g,'|').replace(/\|+/g,'|'),/\|1\|Vazias/);assert.equal(a.run('countText(sessions[0])'),'1 examinada')
 a.run('finish()');const lista=()=>plain(a.run('destinoLista(rows,cycles(),localDay()).map(x=>[x.r[8],x.destino,x.semDG])'));assert.deepEqual(lista(),[['3087','Descarte',false],['3088','Descarte',true]])
 assert.equal(a.estado('3088'),antes,'descarte sem DG não vira vazia');assert.equal(a.run("alive(rows[find('3088')])"),true);assert.match(a.ficha('3088'),/Marcada para descarte, sem DG/)
 // Filtro da consulta acha as duas, e a IATF avisa nas duas.
 a.run('readOnly()');a.el('readDestino').value='Descarte';a.el('q').value='';a.run('search()');assert.deepEqual(plain(a.run('matches.map(i=>rows[i][8])')),['3087','3088']);a.el('readDestino').value=''
 a.abrir(['IATF'],'2026-12-23');a.el('v0Source').dataset={};a.ler('3088');assert.match(a.el('brNotes').innerHTML,/Marcada para descarte em 22\/12\/2026/);a.run('notThis();finish()')
 // Na Central, um quadro só.
 a.c.pack=plain(a.run('sessions'));for(const k of ['db1','db21','db43','measurements'])a.el(k).value=''
 const quadro=a.run("central=true;deskPage='find';loadedSessions=true;inspected={h:{envio:B.envio,fazenda:'FAZENDA TESTE',criado:'2026-12-01'},base:B.dados[1],animals:B.dados[1],sheets:[]};packages=received=pack;syncIdentity();destinoPanel(inspected)").replace(/<[^>]+>/g,'|').replace(/\|+/g,'|')
 assert.match(quadro,/Destino das matrizes\|/);assert.match(quadro,/Descarte\|2\|1 sem DG/);assert.match(quadro,/3088\|[^3]*076000000003088\|Definido em 22\/12\/2026 · sem DG/)
 // Trocar o resultado para vazia na correção não deixa o descarte marcado sozinho, e um DG novo encerra o destino.
 const b=aparelho();dg(b,'3087','Descarte');b.ler('3087');assert.equal(b.el('destV').value,'');b.run('notThis();finish()');dg(b,'3087','1 · Prenhe','','2027-02-20');b.run('finish()');assert.equal(b.rumo('3087','2027-02-21'),null)
})

test('Peso na ficha da mãe com troca de brinco no mesmo milissegundo do registro',()=>{
 const a=aparelho()
 a.abrir(['Parto'])
 parto(a,'3087',{'Peso ao nascer (kg)':'32'},{kg:'27'})
 a.run(`{
  const s=sessions[0],z=s.records[0]
  z.time=new Date(Date.parse(s.ident.at(-1).time)+1).toISOString()
  s.ident.push({...newEvent('numero',{id:z.values['Brinco da cria'],rfid:null},{id:'18700',rfid:null},'Brinco colocado'),time:z.time})
  put(sessions);rebuild();finish();rebuild()
 }`)
 const ficha=a.ficha('3087')
 assert.match(ficha,/18700[^]*?Peso ao nascer\|32 kg/)
 assert.match(ficha,/3087-2026-12-22-2[^]*?Peso ao nascer\|27 kg/)
 assert.equal(a.acha('18700')[49],32)
 assert.equal(a.rows().filter(r=>r[28]==='3087').length,2)
})
