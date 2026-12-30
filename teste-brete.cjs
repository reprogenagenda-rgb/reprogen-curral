// Tela do brete em todos os manejos: identificação, alerta de lote, repetição, cadastro junto, desfazer e contagem.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:'',focus(){},setAttribute(){},firstChild:{}}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx),plain=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x))
run(code.split('</script>')[0]);ctx.window=ctx;ctx.scrollTo=()=>{}
for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
ctx.confirm=()=>true;ctx.alert=m=>{throw Error(m)}
const A='Multíparas 01',B='Novilhas 02',chip=k=>'076'+String(k).padStart(12,'0')
const row=(id,c,cat,lot,race='NELORE',sex='FÊMEA',local='Açude')=>{const r=Array(72).fill(null);r[0]='F';r[1]=sex;r[4]=c;r[8]=id;r[13]=cat;r[14]=race;r[21]=local;r[59]=lot;r[42]=lot;return r}
let herdPlus
ctx.herd=[row('3082',chip(3082),'Multípara',A),row('3087',null,'Multípara',A),row('3104',null,'Primípara',A),row('0308',null,'Multípara',A),row('4521',chip(4521),'Nulípara',B),row('4522',null,'Nulípara',B),row('4530',null,'Nulípara',B,'ANGUS X NELORE'),row('7001',null,null,A,null),row('T12',null,'Touro',null,'NELORE','MACHO','Pasto Novo'),row('8001',null,'REPRODUÇÃO',A)]
let n=0
function open(ops,lot=A,defaults){
 run("central=false;profile={user:{id:'u',email:'t@t'}};storeKey='brete"+(++n)+"';sendPending=async()=>{};sessions=[];undoData=null;linking='';renaming='';activate({envio:'b1',dados:[cols,herd]});setup()")
 for(const o of ops)run('toggle(op.indexOf('+JSON.stringify(o)+'))')
 ctx.lot=lot;if(lot)run('filters[59]=lot')
 el('date').value='2026-12-22';el('team').value='T';run('start()')
 if(defaults){ctx.D=defaults;run("d0Keys.forEach((k,i)=>$('lot'+i).value=D[k]||'')")}
 el('prLot').value=lot||'';run('beginWork()')
}
const S=()=>run('sessions[0]'),names=()=>plain(run('fieldNames(sessions[0])')),read=q=>{el('q').value=q;run('search()');load()}
// O navegador simulado não interpreta HTML: leva para os campos os valores desenhados.
function load(){const h=el('result').innerHTML;for(const m of h.matchAll(/<input[^>]*id="(v\d+)"[^>]*value="([^"]*)"/g))el(m[1]).value=m[2];for(const m of h.matchAll(/<select id="(v\d+)">(.*?)<\/select>/g))el(m[1]).value=m[2].match(/value="([^"]*)" selected/)?.[1]||''}
const set=o=>{for(const [k,v] of Object.entries(o))el('v'+names().indexOf(k)).value=v}
const alerta=()=>/brAlert/.test(el('result').innerHTML)?el('result').innerHTML:'',act=t=>{const all=[...el('result').innerHTML.matchAll(/alertAct\[(\d)\]\(\)"><b>([^<]*)/g)].find(m=>m[2].startsWith(t));assert(all,'sem opção '+t);run('alertAct['+all[1]+']()');load()}
const strip=()=>plain(run("Object.fromEntries(['cat','raca','impl'].map(k=>[k,ask.strip[k].v+(ask.strip[k].o==='ant'?'*':'')]))")),notes=()=>el('brNotes').innerHTML.replace(/<[^>]+>/g,'|')
const cell=(id,k)=>run("rows[find('"+id+"')]["+k+']'),rec=()=>plain(run('sessions[0].records.at(-1)')),count=()=>run('countText(sessions[0])')
const base={'Peso (kg)':'450'}

// Todos os manejos abrem o animal, avisam o lote e gravam a troca no cadastro.
const answer={'D0':{Ciclicidade:'Cíclica',ECC:'3.00'},'IATF':{Touro:'Touro A',Inseminador:'I',Cio:'CIO'},'DG 30–60':{Resultado:'1 · Prenhe'},'DG final':{Resultado:'0 · Vazia','Ciclicidade DG':'SIM'},Pesagem:base,ECC:{ECC:'3.25'},Desmama:{...base,Destino:'Recria'},Parto:{'Brinco da cria':'C1','Sexo da cria':'Fêmea','Condição':'Viva'},Ressinc:{'Dia da ressinc':'R22'},Aborto:{'Fase estimada':'90 dias'},Vacina:{Vacina:'Aftosa'},'Vermífugo':{'Vermífugo':'X'},Retirada:{'Dispositivo retirado':'SIM'}}
assert.deepEqual(Object.keys(answer).concat('Morte','Venda').sort(),plain(run('op')).sort())
for(const [o,a] of Object.entries(answer)){
 open([o],A,o==='D0'?{'Lote IATF':A,'Uso do dispositivo':'Monodose',Categoria:'Multípara'}:undefined)
 if(o==='DG 30–60'||o==='DG final'){
  assert.equal(count(),'0 examinadas');assert.deepEqual(plain(S().filters),{});assert.equal(S().expected,0)
  // Retoma em seguida uma sessão antiga com o lote A, preservando todos os testes de movimentação.
  run('sessions[0].filters={59:lot};sessions[0].expected=6;work()')
 }
 if(o==='IATF')el('v0Source').dataset={}
 el('dgPast').dataset={}
 read('3087');assert.equal(alerta(),'',o);assert.match(el('result').innerHTML,/<h1 class="num"[^>]*>3087</,o);assert.match(el('result').innerHTML,/id="brStrip"/,o)
 set(a);run('confirmRow()');assert.equal(rec().id,'3087',o);assert.equal(count(),'1 de 6',o)
 read('4522');assert.match(alerta(),/Alerta: outro lote/,o);assert.match(alerta(),/Lote Novilhas 02/,o);act('Passar para este lote')
 assert.match(notes(),/Sai do Novilhas 02/,o);set(a);if(o==='Parto')set({'Brinco da cria':'C2'});run('confirmRow()')
 assert.equal(cell('4522',59),A,o);assert.equal(cell('4522',42),A,o);assert.equal(rec().loteIA,A,o);assert.equal(count(),'2 de 7',o);assert(!rec().issues.includes('Fora do grupo'),o)
}
// Pesagem: manter, repetir a decisão, escolher outro, sem lote e desfazer.
open(['Pesagem'])
read('4521');run('markSame.on=true');act('Manter onde está');assert.match(notes(),/Segue no Novilhas 02/);set(base);run('confirmRow()')
assert.equal(cell('4521',59),B);assert.equal(rec().deFora,true);assert.deepEqual(rec().issues,[]);assert.equal(count(),'0 de 6, 1 de fora');assert.equal(S().ident,undefined)
read('4522');assert.equal(alerta(),'');assert.match(notes(),/Também segue no Novilhas 02/);set(base);run('confirmRow()')
read('T12');assert.match(alerta(),/Alerta: sem lote/);act('Deixar sem lote');assert.match(notes(),/Segue sem lote/);assert.equal(strip().cat,'Touro');set(base);run('confirmRow()');assert.equal(cell('T12',59),null)
read('3087');run("choosePick('lote','Vacas 03')");assert.match(notes(),/Sai do Multíparas 01/);set(base);run('confirmRow()');assert.equal(cell('3087',59),'Vacas 03');assert.equal(cell('3087',42),'Vacas 03');assert.equal(count(),'0 de 5, 4 de fora')
assert.equal(run('undoReady()'),true);run('undoLast()');load();assert.equal(cell('3087',59),A);assert.equal(run('sessions[0].records.length'),3);assert.equal(run('ask.lot'),'Vacas 03');assert.equal(el('v0').value,'450');run('notThis()')
run('setWay("chip")');assert.equal(run('undoReady()'),false)
// O mesmo animal de novo: corrige o registro, não duplica e não repete o alerta.
read(chip(4521));assert.equal(alerta(),'');assert.match(notes(),/Já passou neste manejo/);set({'Peso (kg)':'333'});run('confirmRow()');assert.equal(run('sessions[0].records.length'),3);assert.equal(run("sessions[0].records[0].values['Peso (kg)']"),'333')
run('summary(0)');assert.match(el('app').innerHTML,/Ainda não passaram · 6/);assert.match(el('app').innerHTML,/De outro lote/);run('work()')

open(['DG 30–60']);el('dgPast').dataset={};read('3087');set({Resultado:'0 · Vazia','Ciclicidade DG':''});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar sem ciclicidade');set({'Ciclicidade DG':'SIM'});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar')
// Nada bloqueia: o botão diz o que falta e um toque salva com pendência. O Enter não salva incompleto.
open(['Pesagem']);read('3087');set({'Peso (kg)':''});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar sem peso');assert.match(el('dgSave').className,/pend/);run('confirmRow()');assert.equal(run('sessions[0].records.length'),0);run('confirmRow(true)');assert.deepEqual(rec().issues,['Peso (kg)']);assert.match(el('brSaved').innerHTML,/3087 salvo<\/span>/);assert.doesNotMatch(el('brSaved').innerHTML,/pendente|Peso/);assert.equal(el('brGo').textContent,'Próximo número');run('summary(0)');assert.match(el('app').innerHTML,/Informações pendentes.*Peso \(kg\)<\/span><b>1 animal<.*Ver por animal · 1/)
for(const [o,a] of Object.entries(answer)){
 open([o],A,o==='D0'?{'Lote IATF':A,'Uso do dispositivo':'Monodose',Categoria:'Multípara'}:undefined);if(o==='IATF')el('v0Source').dataset={};el('dgPast').dataset={}
 read('3087');set(Object.fromEntries(names().map(k=>[k,''])));run('confirmRow(true)');assert.equal(run('sessions[0].records.length'),1,o+' vazio');assert.equal(rec().id,'3087',o)
 run('finish()');assert(S().end,o)
}
open(['DG 30–60','D0'],A);el('dgPast').dataset={};el('withD0').value='0';read('3087');set({Resultado:''});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar sem resultado');run('confirmRow(true)');assert.equal(rec().values.Resultado,'SDG');assert.equal(rec().newD0,false)
run("finish();home();setup();toggle(0)");assert.match(el('app').innerHTML,/id="team"[^>]*value="T"/);el('team').value='';el('date').value='';run('start()');assert.equal(S().team,'Não informado');assert.match(S().date,/^\d{4}-\d\d-\d\d$/)

// Morte e venda: o animal sai do rebanho, avisa nos outros manejos e nada bloqueia.
const total=()=>Number(el('app').innerHTML.match(/<b>(\d+)<\/b><span>Animais/)[1]),off=id=>plain(run("goneOf(rows[find('"+id+"')])"))||null
const hist=(from=1)=>run('farmHistory=sessions.slice('+from+').concat(farmHistory||[])')
open(['Pesagem','Morte'],null);assert.deepEqual(plain(S().ops),['Morte']);open(['Morte','ECC'],null);assert.deepEqual(plain(S().ops),['ECC'])
open(['Morte']);assert.deepEqual(plain(S().filters),{});assert.equal(run('activeLot(sessions[0])'),null);assert.equal(count(),'0 mortes')
read('4522');assert.equal(alerta(),'');assert.deepEqual(names(),['Causa da morte','Porteira','Observação']);run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar sem causa')
set({'Causa da morte':'Raio'});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar morte');run('confirmRow()')
assert.equal(count(),'1 morte');assert.match(el('brSaved').innerHTML,/4522, morte registrada/);assert.deepEqual(rec().issues,[]);assert.equal(off('4522').tipo,'Morte');assert.equal(off('4522').info,'Raio');assert.equal(run('rows.length'),10)
read('4522');assert.equal(alerta(),'');assert.match(notes(),/Já passou neste manejo/);run('notThis()')
run('undoData&&work()');read('4530');run('confirmRow(true)');assert.deepEqual(rec().issues,['Causa da morte']);run('undoLast()');assert.equal(off('4530'),null);run('notThis()')
run('summary(0)');assert.doesNotMatch(el('app').innerHTML,/Previstos|Faltam no grupo|Ainda não passaram/);assert.match(el('app').innerHTML,/Registrados/);run('finish();home()');assert.equal(total(),9)
// Venda repete destino e comprador. O peso é opcional.
function next(op,lot,date){run('setup()');run('toggle(op.indexOf('+JSON.stringify(op)+'))');if(lot){ctx.lot=lot;run('filters[59]=lot')}el('date').value=date||'2026-12-23';el('team').value='T';run('start()');el('prLot').value=lot||'';run('beginWork()')}
next('Venda');read('4530');set({'Destino da venda':'Abate',Comprador:'Frigorífico A','Peso (kg)':''});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar venda');run('confirmRow()');assert.deepEqual(rec().issues,[]);assert.equal(off('4530').info,'Abate · Frigorífico A')
read('4521');assert.equal(el('v'+names().indexOf('Destino da venda')).value,'Abate');assert.equal(el('v'+names().indexOf('Comprador')).value,'Frigorífico A');assert.equal(el('v'+names().indexOf('Peso (kg)')).value,'');set({'Peso (kg)':'380'});run('confirmRow()');assert.equal(count(),'2 vendas');run('finish();home()');assert.equal(total(),7)
// Consulta mostra a saída e continua com o histórico.
run('readOnly()');el('q').value='4530';run('search()');assert.match(el('result').innerHTML,/Vendido em 23\/12\/2026<\/b><br>Abate · Frigorífico A/);assert.match(el('result').innerHTML,/Foi engano/)
el('q').value='45';run('search()');assert.match(el('result').innerHTML,/Morte em 22\/12\/2026/)
// Outro manejo: não conta como esperado, aparece por último entre os parecidos e gera alerta.
next('Pesagem',B);assert.equal(count(),'0 de 0'.replace('0 de 0','0 de '+S().expected));assert.equal(S().expected,0)
el('q').value='45';run('typed()');assert.match(el('brHits').innerHTML,/Vendido em 23\/12\/2026/)
read('4522');assert.match(alerta(),/saiu do rebanho/);assert.match(alerta(),/Morte em 22\/12\/2026/);act('Registrar assim mesmo');assert.match(notes(),/Continua fora do rebanho/);set(base);run('confirmRow()');assert.deepEqual(rec().issues,['Conferir saída do rebanho']);assert.equal(off('4522').tipo,'Morte')
read('4522');assert.equal(alerta(),'');set({'Peso (kg)':'333'});run('confirmRow()');assert.deepEqual(rec().issues,['Conferir saída do rebanho'])
read('4521');act('Está no rebanho');assert.match(notes(),/Volta ao rebanho/);set(base);run('confirmRow()');assert.equal(off('4521'),null);assert.deepEqual(rec().issues,[]);assert.match(S().ident.at(-1).motivo,/Voltou ao rebanho/)
run('undoLast()');load();assert.equal(off('4521').tipo,'Venda');assert.match(notes(),/Volta ao rebanho/);run('confirmRow(true)');assert.equal(off('4521'),null)
run('finish();home()');assert.equal(total(),8)
// Volta pela consulta e nova saída depois da volta. Manejo com data anterior à saída não avisa.
ctx.VOLTA=run("bringBack(find('4530'))")
assert.equal(off('4530'),null);run('home()');assert.equal(total(),9);assert(run('sessions[0].ops[0]')==='Cadastro')
next('Venda',null,'2026-12-24');read('4521');assert.equal(alerta(),'');set({'Destino da venda':'Leilão'});run('confirmRow()');assert.equal(off('4521').info,'Leilão');run('finish()')
next('Pesagem',null,'2026-12-20');read('4521');assert.equal(alerta(),'');run('notThis()');assert.equal(run('pastBox(find("4521"))').includes('conta de novo no rebanho'),true)
// Venda na pesagem: Fica ou Vender em cada animal, sem escolher nada antes. O peso da balança é o da venda.
ctx.Event=class{}
const val=k=>el('v'+names().indexOf(k)).value,toca=v=>{ctx.B={dataset:{n:String(names().indexOf('Venda')),v}};el('v'+names().indexOf('Venda')).dispatchEvent=()=>{};run('pickSold(B)')}
const dados=(d,c,p,u,y,todos)=>{el('saleBuyer').value=c||'';el('salePrice').value=p||'';el('saleUnit').value=u||'kg';el('saleYield').value=y||'50';run('saleForm.destino='+JSON.stringify(d||''));if(todos!==undefined)run('saleForm.todos='+todos);run('doneSale()')}
const aberto=()=>/Dados da venda/.test(el('brPick').innerHTML)
open(['Pesagem']);assert.doesNotMatch(el('app').innerHTML,/Vai vender/);assert.deepEqual(names(),['Peso (kg)','Venda','Destino da venda','Comprador','Preço','Porteira','Observação'])
read('3087');assert.match(el('result').innerHTML,/class="br brAnimal solo sale"/);assert.match(el('result').innerHTML,/>Fica<\/button>.*>Vender<\/button>/);assert.equal(val('Venda'),'NÃO');set({'Peso (kg)':'400'});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar');assert.equal(el('saleLine').hidden,true);run('confirmRow()');assert.equal(off('3087'),null);assert.deepEqual(rec().values,{'Peso (kg)':'400',Porteira:'','Observação':''});assert.deepEqual(rec().issues,[])
// Primeiro toque em Vender pede os dados uma vez. Depois só marca.
read('3104');toca('SIM');assert.equal(aberto(),true);dados('Abate','Frigorífico A','9,50');assert.equal(aberto(),false);set({'Peso (kg)':'430,5'});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar venda');assert.equal(el('saleLine').textContent,'Abate · Frigorífico A · R$ 9,50 por kg');run('confirmRow()')
assert.match(el('brSaved').innerHTML,/3104 vendido/);assert.match(off('3104').info,/^Abate · Frigorífico A · 430,5 kg · R\$\s4\.089,75$/);assert.equal(count(),'2 de 6');assert.equal(rec().values['Preço por'],'kg')
read('0308');assert.equal(val('Venda'),'NÃO');toca('SIM');assert.equal(aberto(),false);assert.equal(val('Venda'),'SIM');assert.equal(val('Comprador'),'Frigorífico A');toca('SIM');assert.equal(aberto(),true)
// Outro comprador vale deste animal em diante e não mexe em quem já foi.
ctx.confirm=t=>{ctx.asked=t;return false};dados('Abate','Fazenda B','10');assert.match(ctx.asked,/no animal já vendido/);set({'Peso (kg)':'469.5'});run('confirmRow()');assert.equal(rec().values.Comprador,'Fazenda B');assert.equal(plain(S().records)[1].values.Comprador,'Frigorífico A');assert.equal(plain(S().records)[1].values['Preço'],'9,50')
read('3082');toca('SIM');assert.equal(val('Comprador'),'Fazenda B');set({'Peso (kg)':''});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar sem peso');run('confirmRow(true)');assert.deepEqual(rec().issues,['Peso (kg)'])
run('summary(0)');assert.match(el('app').innerHTML,/<span>Vendidos<\/span><b>3 animais · 900 kg · média 450 kg · 1 sem peso/);assert.match(el('app').innerHTML,/<span>Fazenda B<\/span><b>2 animais · 469,5 kg · média 469,5 kg · 1 sem peso · R\$\s4\.695,00</);assert.match(el('app').innerHTML,/<span>Valor da venda<\/span><b>R\$\s8\.784,75 · média R\$\s4\.392,38 · 1 sem valor</);assert.match(el('app').innerHTML,/<span>Faltam no grupo<\/span><b>2</)
// Engano: reabrir e tocar em Fica devolve o animal e limpa a venda.
run('work()');read('3104');assert.equal(alerta(),'');assert.equal(val('Venda'),'SIM');toca('NÃO');run('confirmRow()');assert.equal(off('3104'),null);assert.equal(plain(S().records)[1].values.Comprador,undefined);read('3087');assert.equal(val('Venda'),'NÃO');run('notThis()')
run('finish();home()');assert.equal(total(),8)
// Todos vendidos: os próximos já vêm marcados. Quem ficou continua como Fica ao corrigir e ao desfazer.
open(['Pesagem']);read('3087');toca('SIM');dados('','','','','',true);set({'Peso (kg)':'400'});run('paintOk()');assert.equal(el('saleLine').textContent,'Informar destino, comprador e preço');run('confirmRow()');assert.deepEqual(rec().issues,['Destino da venda'])
read('3104');assert.equal(val('Venda'),'SIM');toca('NÃO');set({'Peso (kg)':'390'});run('confirmRow()');run('undoLast()');load();assert.equal(val('Venda'),'NÃO');run('confirmRow()');read('3104');assert.equal(val('Venda'),'NÃO');run('notThis()')
// Destino, comprador e preço informados depois completam quem já foi sem eles.
ctx.confirm=()=>true;read('0308');toca('SIM');dados('Leilão','C','300','@','52',true);assert.deepEqual(plain(S().records)[0].issues,[]);assert.match(off('3087').info,/^Leilão · C · 400 kg · R\$\s4\.160,00$/);assert.equal(el('saleLine').textContent,'Leilão · C · R$ 300 por @');set({'Peso (kg)':'500'});run('confirmRow()');assert.equal(rec().values['Rendimento (%)'],'52');assert.equal(S().expected,6)
run('summary(0)');assert.match(el('app').innerHTML,/<span>Arrobas<\/span><b>31,2 @ · rendimento 52%/);assert.match(el('app').innerHTML,/<span>Valor da venda<\/span><b>R\$\s9\.360,00/)
// Preço mudado no meio: o sim atualiza os já vendidos, na unidade nova.
run('work()');read('3082');toca('SIM');dados('Leilão','C','10','kg');assert.deepEqual(plain(S().records).filter(z=>z.values.Venda).map(z=>[z.values['Preço'],z.values['Preço por'],z.values['Rendimento (%)']]),[['10','kg',null],['10','kg',null]].map(x=>x.map(y=>y??undefined)));run('notThis()')
// Corrigir um animal vendido trocando só a unidade grava a unidade nova.
ctx.confirm=()=>false;read('3087');toca('SIM');dados('Leilão','C','10','cabeça');run('confirmRow()');assert.equal(plain(S().records)[0].values['Preço por'],'cabeça');assert.equal(plain(S().records)[2].values['Preço por'],'kg');ctx.confirm=()=>true
// Conta do preço, de forma independente.
assert.deepEqual(['9,50','9.5','R$ 1.250,00','3.500','','abc','-2'].map(x=>run('brNum('+JSON.stringify(x)+')')),[9.5,9.5,1250,3500,0,0,0])
const worth=v=>{ctx.V=v;return Math.round(run('saleValue(V)')*100)/100}
assert.equal(worth({'Preço':'9,50','Preço por':'kg','Peso (kg)':'402'}),3819);assert.equal(worth({'Preço':'300','Preço por':'@','Rendimento (%)':'50','Peso (kg)':'450'}),4500);assert.equal(worth({'Preço':'300','Preço por':'@','Rendimento (%)':'54','Peso (kg)':'500'}),5400)
assert.equal(worth({'Preço':'3.500','Preço por':'cabeça'}),3500);assert.equal(worth({'Preço':'9','Preço por':'kg','Peso (kg)':''}),0);assert.equal(worth({'Peso (kg)':'400'}),0)
open(['Pesagem']);read('3087');toca('SIM');dados('Abate','A','x');set({'Peso (kg)':'400'});run('confirmRow()');assert.deepEqual(rec().issues,['Conferir preço']);read('3104');toca('SIM');toca('SIM');dados('Abate','A','9');assert.deepEqual(plain(S().records)[0].issues,[]);run('notThis()')
// Desmama e pesagem com outra atividade também vendem. Etapas de protocolo, não.
open(['Desmama']);read('4521');act('Manter');assert(names().includes('Venda'));open(['Pesagem','ECC']);read('3087');toca('SIM');dados('Abate');set({'Peso (kg)':'400',ECC:'3.00'});run('confirmRow()');assert.equal(off('3087').tipo,'Venda')
for(const o of [['IATF'],['ECC'],['Retirada','Pesagem']]){open(o);assert.equal(run('canSell(sessions[0])'),false,o)}
// Venda sem balança: por cabeça.
open(['Venda'],null);run('prepare()');el('salePrice').value='3.500';el('saleUnit').value='cabeça';run('beginWork()');read('3087');assert.equal(val('Preço'),'3.500');set({'Destino da venda':'Leilão','Peso (kg)':''});run('confirmRow()');assert.deepEqual(rec().issues,[]);assert.match(off('3087').info,/Leilão · R\$\s3\.500,00/)
el('salePrice').value='';el('saleUnit').value=''

// Peso fora do normal avisa no botão, salva e fica para conferir.
open(['Pesagem']);read('3087');set({'Peso (kg)':'2558'});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar com 2.558 kg');assert.match(el('dgSave').className,/pend/);run('confirmRow()');assert.deepEqual(rec().issues,['Conferir Peso (kg)'])
read('3104');set({'Peso (kg)':'1300'});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar');run('confirmRow()');assert.deepEqual(rec().issues,[])

// Peso impossível para a idade, ou muito longe do último, também avisa e fica para conferir.
{const r=ctx.herd.find(x=>x[8]==='3104'),c=ctx.herd.find(x=>x[8]==='4521'),v=ctx.herd.find(x=>x[8]==='0308'),pesa=(id,kg)=>{read(id);set({'Peso (kg)':kg});run('paintOk()');const t=el('dgSave').textContent;run('confirmRow()');return [t,rec().issues.includes('Conferir Peso (kg)')]}
c[10]='10/09/2026';r[10]='05/11/2019';r[50]='01/12/2026';r[51]='487';v[50]='01/12/2026';v[51]='467'
for(const [id,kg,t,odd] of [['4521','500','Confirmar com 500 kg aos 3 meses',true],['4521','150','Confirmar',false],['3104','48','Confirmar com 48 kg aos 7 anos',true],['3104','687','Confirmar com 687 kg, antes 487 kg',true],['3104','250','Confirmar com 250 kg, antes 487 kg',true],['3104','495','Confirmar',false],['0308','650','Confirmar com 650 kg, antes 467 kg',true],['3082','700','Confirmar',false]]){open(['Pesagem'],null);assert.deepEqual(pesa(id,kg),[t,odd],id+' '+kg)}
c[10]=r[10]=r[50]=r[51]=v[50]=v[51]=null}

// D0: implante segue o anterior, categoria e raça vêm do cadastro.
const D={'Lote IATF':A,Protocolo:'5P',Fabricante:'Z','Uso do dispositivo':'Monodose',Categoria:'Multípara','Raça':'','Indução':'NÃO','Ordem IATF':'IATF1'},ok={Ciclicidade:'Cíclica',ECC:'3.00'}
open(['D0'],A,D)
read('3087');assert.deepEqual(strip(),{cat:'Multípara',raca:'NELORE',impl:'Monodose'});set({Ciclicidade:'',ECC:''});run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar sem CL e ECC');run('confirmRow();confirmRow()');assert.equal(run('sessions[0].records.length'),0);run('confirmRow(true)');assert(rec().issues.includes('ECC')&&rec().issues.includes('Ciclicidade'));run('undoLast()');load()
set(ok);run("choosePick('impl','Usado2x')");run('confirmRow()');assert.equal(rec().values['Uso do dispositivo'],'Usado2x');assert.equal(rec().values.Protocolo,'5P');assert.equal(S().ident,undefined)
read('3104');assert.deepEqual(strip(),{cat:'Primípara',raca:'NELORE',impl:'Usado2x*'});assert.match(notes(),/Implante segue Usado 2x/);run("choosePick('cat','Secundípara')");set(ok);run('confirmRow()')
assert.equal(rec().values.Categoria,'Secundípara');assert.equal(cell('3104',13),'Secundípara');assert.equal(rec().values['Uso do dispositivo'],'Usado2x')
read('0308');assert.doesNotMatch(notes(),/Implante segue/);assert.equal(strip().cat,'Multípara');set(ok);run('confirmRow()')
// Cadastro sem categoria e raça: repete o anterior e completa.
read('7001');assert.deepEqual(strip(),{cat:'Multípara*',raca:'NELORE*',impl:'Usado2x*'});set(ok);run('confirmRow()');assert.equal(cell('7001',13),'Multípara');assert.equal(cell('7001',14),'NELORE')
// Classificação importada não é trocada pela categoria do D0.
read('8001');assert.equal(strip().cat,'Multípara*');set(ok);run('confirmRow()');assert.equal(cell('8001',13),'REPRODUÇÃO');assert.equal(rec().values.Categoria,'Multípara')
// Animal novo repete os três e entra no lote.
read('5012');assert.match(alerta(),/não está no rebanho/);run('markSame.on=true');act('É animal novo');assert.deepEqual(strip(),{cat:'Multípara*',raca:'NELORE*',impl:'Usado2x*'});assert.match(notes(),/Animal novo, igual ao 8001/);set(ok);run('paintOk()');assert.equal(el('dgSave').textContent,'Cadastrar e confirmar');const all=run('rows.length');run('confirmRow()')
assert.equal(run('rows.length'),all+1);assert.equal(cell('5012',59),A);assert.equal(cell('5012',13),'Multípara');assert.equal(cell('5012',1),'FÊMEA');assert.equal(count(),'6 de 7')
run('undoLast()');load();assert.equal(run('rows.length'),all);assert.equal(run('ask.j'),-1);set(ok);run('confirmRow()');assert.equal(run('rows.length'),all+1)
read('5013');assert.equal(alerta(),'');run('notThis()');assert.equal(run('rows.length'),all+1)
read('08');assert.match(alerta(),/Qual é o animal/);run('notThis()');read('308');assert.equal(alerta(),'');assert.equal(run('rows[ask.j][8]'),'0308');assert.match(notes(),/Achado pelo final 308/);run('notThis()')
// Final do brinco: um só abre, vários perguntam e nunca vira animal novo sozinho.
herdPlus=[...plain(run('herd')),row('423463',null,'REPRODUÇÃO',B),row('523463',null,'REPRODUÇÃO',A),row('423460',null,'REPRODUÇÃO',A)]
{const keep=ctx.herd;ctx.herd=herdPlus
open(['Pesagem']);run("setGuide({regras:{'+novo':'novo'}})");const total=run('rows.length')
read('3463');assert.match(alerta(),/Qual é o animal/);assert.match(alerta(),/523463.*423463/);act('423463');assert.match(alerta(),/Alerta: outro lote/);act('Manter');run('notThis()')
read('3460');assert.equal(alerta(),'');assert.equal(run('rows[ask.j][8]'),'423460');run('notThis()')
read('346');assert.match(alerta(),/423460/);act('Nenhum destes');assert.match(alerta(),/não está no rebanho/);run('notThis()')
read('9999');assert.equal(run('ask.j'),-1);run('notThis()');assert.equal(run('rows.length'),total)
// Parecidos enquanto digita: do lote primeiro, quem já passou depois, os de fora por fim. Um toque abre.
{const type=q=>{el('q').value=q;run('typed()');return plain(run('gateHits.map(h=>h.id)'))},text=()=>el('brHits').innerHTML.replace(/<i>|<\/i>/g,'').replace(/<[^>]+>/g,'|')
open(['Pesagem']);assert.deepEqual(type('30'),['3082','3087','0308','4530']);assert.match(el('brHits').innerHTML,/<i>30<\/i>82/);assert.match(text(),/Deste lote/)
assert.deepEqual(type('45'),['4521','4522','4530']);assert.match(text(),/Novilhas 02/)
type('3087');run('openHit(0)');load();assert.equal(run('rows[ask.j][8]'),'3087');set(base);run('confirmRow()')
assert.deepEqual(type('30'),['3082','0308','3087','4530']);assert.match(text(),/Já passou/)
assert.deepEqual(type('999'),[]);assert.match(text(),/Nenhum número parecido/);assert.deepEqual(type(''),[]);assert.equal(el('brHits').hidden,true)
assert.equal(type('2').length>4,false);assert.equal(type('346').length,3);assert.deepEqual(type('076000011'),[])
// Final igual a um animal, mas começo igual a outros: pergunta em vez de abrir sozinho.
read('308');assert.equal(run('rows[ask.j][8]'),'0308');run('notThis()');read('52');assert.match(alerta(),/Qual é o animal/);run('notThis()')
type('4521');run('openHit(0)');assert.match(alerta(),/Alerta: outro lote/);run('notThis()')
run('setWay("chip")');assert.deepEqual(type('0030'),['3082']);assert.match(text(),/Chip 003 082/);run('setWay("usual")')
run("linking='076000000099999';paintGate()");assert.deepEqual(type('30'),['0308','3082','3087','4530']);run('openHit(0)');load();assert.equal(run('ask.chip'),'076000000099999');run('linking="";notThis()')
}
// Tipo do cadastro não vira categoria: ela fica no histórico e aparece no manejo seguinte.
ctx.herd=herdPlus.map(r=>{r=r.slice();r[13]=r[1]==='MACHO'?'REPRODUTOR':'REPRODUÇÃO';return r})
open(['Pesagem']);read('423460');assert.equal(strip().cat,'');assert.deepEqual(plain(run("pickList('cat')")),plain(run('lists.Categoria')));run("choosePick('cat','Primípara')");set(base);run('confirmRow()');assert.equal(cell('423460',13),'REPRODUÇÃO');assert.equal(S().ident,undefined);assert.equal(rec().categoria,'Primípara');run('finish();setup()')
run("toggle(op.indexOf('DG 30–60'))");el('team').value='T';run('start();beginWork()');el('dgPast').dataset={};read('423460');assert.equal(strip().cat,'Primípara');run('notThis()')
// O touro não recebe DG e não há como registrar assim mesmo. Se o cadastro errou, corrige o sexo. Categoria e lote continuam na pesagem.
read('T12');assert.match(alerta(),/Macho não recebe diagnóstico/);assert.match(alerta(),/É fêmea/);assert.doesNotMatch(alerta(),/Registrar assim mesmo/);assert.equal(S().records.length,0);run('notThis()')
open(['Pesagem'])
read('T12');act('Deixar sem lote');assert.equal(strip().cat,'REPRODUTOR');run('notThis()')
open(['Vacina']);read('3087');set({Vacina:'X'});run('confirmRow()');read('7777');act('É animal novo');set({Vacina:'X'});run('confirmRow()');assert.equal(cell('7777',13),'REPRODUÇÃO')
ctx.herd=keep}
// D0 formando lote novo a partir de outro: conta quem veio do grupo.
open(['D0'],B,{...D,'Lote IATF':'Paridas mês 01'});read('4521');assert.match(alerta(),/Este manejo é do Paridas mês 01/);run('markSame.on=true');act('Passar');set(ok);run('confirmRow()');assert.equal(rec().values['Lote IATF'],'Paridas mês 01');assert.equal(cell('4521',59),'Paridas mês 01');assert.equal(count(),'1 de 3')
read('4522');assert.equal(alerta(),'');assert.match(notes(),/Também sai do Novilhas 02/);set(ok);run('confirmRow()');assert.equal(count(),'2 de 3')
read('3087');act('Manter');set(ok);run('confirmRow()');assert.equal(rec().values['Lote IATF'],A);assert.equal(count(),'2 de 3, 1 de fora')

// Chip: marcação muda sozinha, seis últimos, chip sem animal, troca de chip, número antigo e novo número.
open(['Vacina']);read(chip(3082));assert.equal(run("guide(sessions[0]).modo"),'chip');assert.equal(run("rows[ask.j][8]"),'3082');assert.match(notes(),/Lido pelo chip 003 082/);run('notThis()')
read('003082');assert.equal(run('rows[ask.j][8]'),'3082');run('notThis()');read('999999');assert.match(alerta(),/Nenhum chip/);run('notThis()')
read('07600000');assert.match(alerta(),/Nenhum chip/);run('notThis()');read('0760000000');assert.match(el('brHint').textContent,/Leitura incompleta: 10 de 15/)
read(chip(777));assert.equal(run('linking'),chip(777));read('3087');assert.match(notes(),/Liga o chip 000 777/);set({Vacina:'X'});run('confirmRow()');assert.equal(cell('3087',4),chip(777));assert.equal(rec().rfid,chip(777));assert.equal(run('linking'),'')
read(chip(778));read('3087');assert.match(alerta(),/já tem chip/);act('Trocar: caiu');run('confirmRow()');assert.equal(cell('3087',4),chip(778));read(chip(777));assert.match(alerta(),/identificação antiga/);act('Abrir o 3087');run('notThis()')
run("setWay('usual')");read('6000');act('Mudou de número');assert.equal(run('renaming'),'6000');read('3104');assert.match(notes(),/Passa a ser o 6000/);run('confirmRow()');assert.equal(cell('6000',13),'Primípara');assert.equal(rec().id,'6000');assert.equal(run("find('3104')"),undefined)
read('3104');assert.match(alerta(),/Hoje é o 6000/);run('notThis()')
assert.equal(run("previous(sessions[0],find('6000')).id"),'6000')

// Rebanho com letras na frente: o número antigo é achado pelo final e o número novo já vem com as letras.
{
 const base=ctx.herd,V='LOTE V'
 ctx.herd=['VV 2893','VV 2894','VV 2896','VV 3158','VV 13158','VV 4001','VV 4002','VV 4003','AM 5005'].map(id=>row(id,null,'Nulípara',V));open(['Pesagem'],V)
 assert.equal(run('herdPrefix()'),'VV ');const kg=()=>{set({'Peso (kg)':'300'});run('confirmRow()')}
 read('9002');assert.match(alerta(),/VV 9002/);act('Mudou de número');assert.equal(run('renaming'),'VV 9002');read('2896');assert.equal(run('rows[ask.j][8]'),'VV 2896');assert.match(notes(),/Era o VV 2896. Passa a ser o VV 9002/);kg();assert.equal(rec().id,'VV 9002');assert.equal(run("find('VV 2896')"),undefined);assert.equal(run('renaming'),'')
 read('9004');act('Mudou de número');read('7777');assert.match(el('brHint').textContent,/Não encontrei o número 7777/);assert.equal(run('renaming'),'VV 9004');read('158');act('VV 3158');assert.match(notes(),/Era o VV 3158. Passa a ser o VV 9004/);kg();assert.equal(rec().id,'VV 9004')
 read('9005');act('Mudou de número');read('158');assert.equal(run('rows[ask.j][8]'),'VV 13158');assert.match(notes(),/Era o VV 13158/);run('notThis()');run('dropLink()')
 read('9003');act('É animal novo');assert.equal(run('ask.j'),-1);kg();assert.equal(rec().id,'VV 9003')
 read('9006');act('O número é só 9006');assert.doesNotMatch(alerta(),/VV 9006/);act('É animal novo');kg();assert.equal(rec().id,'9006')
 read('AM 77');assert.match(alerta(),/>AM 77</);assert.doesNotMatch(alerta(),/O número é só/);run('notThis()')
 // Consulta fora do manejo: acha pelo final e não oferece cadastro novo de quem já existe.
 run('finish();home();readOnly()');const busca=q=>{el('q').value=q;run('search()');return plain(run('matches.map(i=>rows[i][8])'))}
 assert.deepEqual(busca('2893'),['VV 2893']);assert.match(el('result').innerHTML,/1 animais.*VV 2893/);assert.doesNotMatch(el('result').innerHTML,/animal novo/);assert.deepEqual(busca('400').slice(0,3),['VV 4001','VV 4002','VV 4003']);assert.deepEqual(busca('8888'),[]);assert.match(el('result').innerHTML,/não encontrado/)
 assert.equal(run("fullId('8888')"),'VV 8888');assert.equal(run("fullId('AM 8')"),'AM 8');assert.equal(run("rows[byEnding(plan,'2893')][8]"),'VV 2893');assert.equal(run("byEnding(plan,'400')"),undefined);assert.equal(run("byEnding(plan,'01')"),undefined)
 ctx.herd=base;open(['Pesagem']);assert.equal(run('herdPrefix()'),'');assert.equal(run("fullId('77')"),'77')
}

// Sem lote escolhido não há alerta. Dá para escolher no início.
open(['Pesagem'],null);read('4521');assert.equal(alerta(),'');run('notThis()');run('prepare()');el('prLot').value=B;run('beginWork()');assert.equal(run('sessions[0].expected'),3);read('3087');assert.match(alerta(),/Este manejo é do Novilhas 02/);run('notThis();prepare()');el('prLot').value='';run('beginWork()');assert.equal(run('sessions[0].expected'),10);read('3087');assert.equal(alerta(),'')
// Lote trocado em Editar cadastro no meio do manejo mantém as respostas e acerta a contagem.
open(['Pesagem']);read('3087');set(base);run("commitIdentity([newEvent('dados',{id:'3087',rfid:null},{id:'3087',rfid:null},'Cadastro atualizado',{campos:lotFields(rows[find('3087')],59,'Descarte 01')})])")
run("showUpdated(find('3087'),'x')");load();assert.equal(el('v0').value,'450');assert.equal(run('ask.lot'),'Descarte 01');run('confirmRow()');assert.equal(count(),'0 de 5, 1 de fora')
// DG + D0: a troca de lote vale mesmo sem novo implante.
open(['DG 30–60','D0'],A,D);el('dgPast').dataset={};read('4530');act('Passar');set({Resultado:'1 · Prenhe'});el('withD0').value='0';run('confirmRow()');assert.equal(cell('4530',59),A);assert.equal(rec().newD0,false);assert.equal(rec().values.Protocolo,undefined)

// DG: touro e parto previsto (290 dias) da IATF vinculada. Vazia tira a previsão; búfala não recebe previsão de bovino.
{
 open(['DG 30–60']);el('dgPast').dataset={};read('3087')
 for(const k of ['dgButtons','dgAction'])el(k).querySelectorAll=()=>[]
 ctx.Event=class{};for(const k of ['v-1',...names().map((k,i)=>'v'+i)])Object.assign(el(k),{dispatchEvent(){},closest:()=>({})})
 ctx.t={envio:'ia1',date:'2026-11-06'};ctx.z={values:{Touro:'BOEING'},importDG:'PRENHE'}
 const line=()=>el('dgPast').innerHTML.replace(/<\/span><span>/g,' | ').replace(/<[^>]+>/g,'')
 const exam=v=>{set({Resultado:v});run("$('iaRef').value='ia1';updateExam(sessions[0],{id:'3087'},t,z)");return line()}
 assert.equal(exam(''),'46 dias da IATF de 06/11 · BOEING | DG do cadastro: prenhe · Parto em 23/08/2027')
 assert.equal(exam('1 · Prenhe'),'46 dias da IATF de 06/11 · BOEING | DG do cadastro: prenhe · Parto em 23/08/2027')
 assert.equal(exam('0 · Vazia'),'46 dias da IATF de 06/11 · BOEING | DG do cadastro: prenhe')
 ctx.z={values:{}};assert.equal(exam(''),'46 dias da IATF de 06/11');assert.equal(exam('1 · Prenhe'),'46 dias da IATF de 06/11 | Parto em 23/08/2027')
 run("rows[find('3087')][14]='MURRAH'");assert.equal(exam('1 · Prenhe'),'46 dias da IATF de 06/11');run("rows[find('3087')][14]='NELORE'")
 ctx.t=ctx.z=undefined;assert.equal(exam('1 · Prenhe'),'');el('iaRef').value='';run('notThis()')
}

// Protocolo esquecido no início: completar no lote preenche quem já passou, sem trocar resposta dada.
{
 open(['D0'],A,{...D,Protocolo:'',Fabricante:'','Indução':''});read('3087');set(ok);run('confirmRow()');read('3104');set({...ok,Fabricante:'MSD'});run('confirmRow()')
 assert(rec().issues.includes('Protocolo'));run('summary(0)');assert.match(el('app').innerHTML,/Protocolo<\/span><b>2 animais</);assert.match(el('app').innerHTML,/Fabricante<\/span><b>1 animal</);assert.match(el('app').innerHTML,/Completar o protocolo do lote/)
 run('prepare()');el('lot1').value='11';el('lot2').value='AGENER';el('lot6').value='NÃO';run('beginWork()')
 const [a,b]=plain(run('sessions[0].records'));assert.equal(a.values.Protocolo,'11');assert.equal(b.values.Protocolo,'11');assert.equal(a.values.Fabricante,'AGENER');assert.equal(b.values.Fabricante,'MSD');assert.equal(a.values['Indução'],'NÃO')
 for(const z of [a,b])for(const k of ['Protocolo','Fabricante','Indução'])assert(!z.issues.includes(k),k)
 run('summary(0)');assert.doesNotMatch(el('app').innerHTML,/Completar o protocolo do lote/)
}

// GnRH da IATF: uma escolha para o lote, sem mexer em registro já feito.
{
 const G=()=>el('v'+names().indexOf('GnRH')).value,ia={Touro:'Touro A',Inseminador:'I'},b=(k,v)=>({dataset:{n:String(names().indexOf(k)),v}})
 const tap=(k,v)=>{ctx.b=b(k,v);const e=el('v'+names().indexOf(k));e.dispatchEvent=()=>{};run('pickV(b)')}
 ctx.Event=class{}
 const start=m=>{open(['IATF']);el('v0Source').dataset={};run('prepare()');run("pickGnrh('"+m+"')");el('prLot').value=A;run('beginWork()')}
 open(['IATF']);el('v0Source').dataset={};read('3087');assert.equal(G(),'');run('notThis()')
 start('SIM');assert.equal(S().guia.gnrh,'SIM');read('3087');assert.equal(G(),'SIM');set({...ia,Cio:'CIO'});run('confirmRow()');assert.equal(rec().values.GnRH,'SIM')
 read('3104');tap('GnRH','NÃO');set(ia);run('confirmRow()');assert.equal(rec().values.GnRH,'NÃO');read('3104');assert.equal(G(),'NÃO');run('notThis()')
 read('0308');assert.equal(G(),'SIM');run('notThis()');run('summary(0)');assert.match(el('app').innerHTML,/GnRH na IATF<\/span><b>1 com · 1 sem</)
 start('SEMCIO');read('3087');assert.equal(G(),'');tap('Cio','NÃO CIO');assert.equal(G(),'SIM');tap('Cio','CIO');assert.equal(G(),'NÃO');tap('Cio','NA');assert.equal(G(),'');tap('GnRH','SIM');assert.equal(G(),'SIM');run('notThis()')
 run("confirmRow(true)");read('3104');const C=()=>el('v'+names().indexOf('Cio')).value
 run('notThis()');start('SEMCIO');read('3087');tap('Cio','NÃO CIO');set(ia);run('confirmRow()');read('3104');assert.equal(C(),'NÃO CIO');assert.equal(G(),'SIM');tap('Cio','CIO');assert.equal(G(),'NÃO');run('confirmRow()');read('0308');assert.equal(C(),'CIO');assert.equal(G(),'NÃO');run('notThis()')
 // Repete o anterior; quem muda passa a valer para o próximo; observação não repete; correção mantém o que foi gravado.
 start('');read('3087');assert.equal(C()+G(),'');tap('Cio','NA');assert.equal(G(),'');tap('GnRH','SIM');set({...ia,Partida:'7','Observação':'manca'});run('confirmRow()')
 read('3104');assert.equal(C(),'NA');assert.equal(G(),'SIM');for(const [k,v] of Object.entries({...ia,Partida:'7','Observação':'',Porteira:''}))assert.equal(el('v'+names().indexOf(k)).value,v,k)
 run('paintOk()');assert.equal(el('dgSave').textContent,'Confirmar');tap('Cio','CIO');tap('GnRH','NÃO');run('confirmRow()');read('0308');assert.equal(C(),'CIO');assert.equal(G(),'NÃO');run('confirmRow()')
 read('3087');assert.equal(C(),'NA');assert.equal(G(),'SIM');run('notThis()')
 start('SIM');read('3087');tap('GnRH','NÃO');set(ia);run('confirmRow()');read('3104');assert.equal(G(),'SIM');run('notThis()')
 open(['ECC']);read('3087');set({ECC:'3.00'});run('confirmRow()');read('3104');assert.equal(el('v'+names().indexOf('ECC')).value,'');run('notThis()')
 // Touro só com o nome: completa uma vez para todas as matrizes dele, sem mexer nas de outro touro.
 start('');for(const [id,b] of [['3087','Touro A'],['3104','touro a'],['0308','Touro B']]){read(id);set({Touro:b,Inseminador:'I',Cio:'CIO',GnRH:'SIM'});run('confirmRow()')}
 run('summary(0)');assert.match(el('app').innerHTML,/Completar touro · Touro A · 2 matrizes/);assert.match(el('app').innerHTML,/Completar touro · Touro B · 0308/);assert.equal(el('app').innerHTML.match(/Completar touro · /g).length,2)
 el('fixSource').dataset={};el('fix').value='Touro A';el('fixReg').value='REG1';el('fixCode').value='COD1';run('completeBull(0,0)')
 assert.deepEqual(plain(run("sessions[0].records.map(z=>[z.values.bullCode||'',needsBull(z)])")),[['COD1',false],['COD1',false],['',true]])
 // Sessão aberta: data corrigida e sessão de teste apagada, com o cadastro de volta.
 open(['Pesagem'],A);read('4521');act('Passar');set(base);run('confirmRow()');assert.equal(cell('4521',59),A);run('summary(0)');assert.match(el('app').innerHTML,/Corrigir a data ou apagar/)
 el('sDate').value='2026-01-15';run('saveDate()');assert.equal(S().date,'2026-01-15');assert(S().ident.every(e=>e.date==='2026-01-15'));run('work()');assert.match(el('app').innerHTML,/Pesagem de 15\/01/);run('home()');assert.match(el('app').innerHTML,/Pesagem de 15\/01 · 1 registrados/)
 run('dropSession()');assert.equal(run('sessions.length'),0);assert.equal(cell('4521',59),B);assert.match(el('app').innerHTML,/Iniciar manejo/)
 open(['Pesagem']);assert.equal(S().guia.gnrh,undefined);run('summary(0)');assert.doesNotMatch(el('app').innerHTML,/GnRH/)
}

// A Central recebe a sessão e mostra o lote novo.
;(async()=>{
open(['Pesagem']);read('4522');act('Passar');set(base);run('confirmRow();finish()')
ctx.pack=plain(run('sessions'));run("central=true;deskPage='ident';inspected={h:{envio:'b1',fazenda:'F',criado:'2026-12-01'},base:herd,animals:herd,sheets:[]};packages=received=pack;syncIdentity();herdDashboard();drawIdentity()")
assert.equal(run("inspected.animals.find(r=>r[8]==='4522')[59]"),A);el('animalSearch').value='4522';run('searchHerd()');assert.match(el('animalFile').innerHTML,/Lote: Novilhas 02 → Multíparas 01/);assert.doesNotMatch(el('animalFile').innerHTML,/Lote reprodutivo: Novilhas/)
// Central: a saída aparece na busca, na ficha e no resumo da fazenda, e pode ser desfeita de lá.
open(['Venda'],null);read('4530');set({'Destino da venda':'Abate',Comprador:'Frigorífico A','Peso (kg)':'410'});run('confirmRow()');read('4522');set({'Destino da venda':'Leilão'});run('confirmRow();finish()')
ctx.pack=plain(run('sessions'));el('animalSearch').value='';for(const k of ['db1','db21','db43','measurements'])el(k).value=''
run("central=true;deskPage='ident';inspected={h:{envio:'b1',fazenda:'F',criado:'2026-12-01'},base:herd,animals:herd,sheets:[]};packages=received=pack;syncIdentity();herdDashboard()")
assert.equal(run('inspected.gone.size'),2);assert.match(run('saleFacts(packages[0])'),/Vendidos/);assert.equal(run('inspected.filtered.length'),8);assert.match(run('herdSummary({a:[]})'),/8 animais no rebanho · 2 vendas · /)
el('animalSearch').value='4530';run('searchHerd()');assert.match(el('herdList').innerHTML,/Vendido em 22\/12\/2026 · Abate · Frigorífico A/);assert.match(el('animalFile').innerHTML,/Foi engano/)
ctx.sent=[];run("cloud=async(q,b)=>{sent.push(b)};deskData=async()=>{};indexWeights=()=>{};reproPanel=()=>{}");await run("bringBack(inspected.animals.findIndex(r=>r[8]==='4530'))")
assert.equal(run('sent.length'),1);assert.equal(run('sent[0].dados.ident[0].motivo'),'Voltou ao rebanho');assert.equal(run('inspected.gone.size'),1);assert.match(el('animalFile').innerHTML,/voltou ao rebanho/)
// Parto sem tempo fisiológico não entra: corrige na hora ou fica o pedido de edição. Sessão de 22/12/2026.
{const c=ctx.herd.find(x=>x[8]==='4521'),v=ctx.herd.find(x=>x[8]==='3087'),nova=ctx.herd.find(x=>x[8]==='4522'),old=[c[10],c[28],v[69],nova[10]]
const pare=(d,m='3087')=>{c[10]=d;c[28]=m;open(['Parto'],null);read('3087');return alerta()}
let h=pare('14/09/2026');assert.match(h,/Parto não aceito/);assert.match(h,/Pariu há 99 dias/);assert.match(h,/Em 14\/09\/2026, cria 4521, fêmea\. Não dá tempo de outra gestação\./);assert.match(h,/É outra vaca/);assert.match(h,/Abre a cria 4521: nascimento ou mãe/)
act('Pedir edição');assert.equal(S().records.length,0);assert.deepEqual(plain(S().pedidos.map(p=>[p.id,p.texto,p.parto])),[['3087','Corrigir o parto de 14/09/2026','2026-12-22']]);assert.match(run('pendingBox(sessions[0])'),/Pedidos de edição[\s\S]*3087[\s\S]*Corrigir o parto de 14\/09\/2026/)
read('3087');act('Pedir edição');assert.equal(S().pedidos.length,1);read('3087');act('É outra vaca');assert.equal(run('ask'),null)
await new Promise(ok=>setTimeout(ok))
// Corrige o nascimento da cria e a mesma vaca abre para o parto; ao salvar, o pedido sai.
read('3087');await run("commitIdentity([newEvent('dados',{id:'4521',rfid:herd.find(x=>x[8]==='4521')[4]},{id:'4521',rfid:herd.find(x=>x[8]==='4521')[4]},'Cadastro corrigido',{campos:{10:['14/09/2026','14/09/2025']}})])");run("showUpdated(rows.findIndex(r=>r[8]==='4521'),'ok')")
assert.equal(alerta(),'');assert.equal(run('rowAt(ask.j)[8]'),'3087');set({'Sexo da cria':'Macho','Brinco da cria':'9001','Condição':'Viva'});run('confirmRow(true)');assert.equal(S().records.length,1);assert.deepEqual(plain(S().pedidos),[])
// Limites: 269 dias não entra, 270 entra; gêmeo do mesmo parto entra.
assert.match(pare('28/03/2026'),/Pariu há 269 dias/);assert.equal(pare('27/03/2026'),'');assert.equal(pare('20/12/2026'),'');assert.equal(pare('14/09/2026','3104'),'')
// Último parto do cadastro, sem cria no rebanho.
c[28]=old[1];v[69]='01/10/2026';open(['Parto'],null);read('3087');assert.match(alerta(),/Pariu há 82 dias/);assert.match(alerta(),/Corrigir o último parto/);const muda=(id,campos)=>run('commitIdentity([newEvent("dados",{id:"'+id+'",rfid:rows[lookup["'+id+'"]][4]},{id:"'+id+'",rfid:rows[lookup["'+id+'"]][4]},"Cadastro corrigido",{campos:'+JSON.stringify(campos)+'})])')
await muda('3087',{69:['01/10/2026','01/10/2025']});run("showUpdated(lookup['3087'],'ok')");assert.equal(alerta(),'');assert.equal(run('rowAt(ask.j)[8]'),'3087')
// O último parto da vaca repete o da cria: corrigir a cria basta.
c[10]='14/09/2026';c[28]='3087';v[69]='14/09/2026';open(['Parto'],null);read('3087');assert.match(alerta(),/cria 4521/);await muda('4521',{28:['3087','3104']});run("showUpdated(lookup['4521'],'ok')");assert.equal(alerta(),'');assert.equal(run('rowAt(ask.j)[8]'),'3087');run('notThis()');read('3104');assert.match(alerta(),/Pariu há 99 dias/,'a mãe certa passa a ser barrada');c[28]=old[1];v[69]=old[2]
// Parto lançado em outro aparelho ou pelo WhatsApp, e outro manejo com a mesma vaca não é barrado.
ctx.longe=[{envio:'w1',base:'b1',farm:'F',date:'2026-10-01',start:'2026-10-01T10:00:00Z',end:'2026-10-01T10:00:00Z',ops:['Parto'],ident:[],records:[{id:'3087',rfid:null,time:'2026-10-01T10:00:00Z',values:{},issues:[]}]}]
open(['Parto'],null);run('farmHistory=longe;rebuild()');read('3087');assert.match(alerta(),/Pariu há 82 dias/);await muda('3087',{69:[null,'01/10/2025']});run("showUpdated(lookup['3087'],'ok')");assert.equal(alerta(),'','último parto corrigido vale mais que o lançamento antigo');open(['Pesagem'],null);run('farmHistory=longe;rebuild()');read('3087');assert.equal(alerta(),'');run('farmHistory=[]')
// Mãe nova demais.
nova[10]='22/01/2026';open(['Parto'],null);read('4522');assert.match(alerta(),/Tem só 10 meses/);assert.match(alerta(),/Corrigir o nascimento/);act('Pedir edição');assert.match(S().pedidos[0].texto,/Corrigir o nascimento, que está 22\/01\/2026/)
// Na Central, o pedido aparece na sessão recebida.
run('finish()');ctx.pack=plain(run('sessions'));for(const k of ['farmFilter','term','activity112','month112'])el(k).value='';run('packages=received=pack;renderReport()');assert.match(el('items').innerHTML||Object.values(nodes).map(x=>x.innerHTML).join(''),/4522<\/b> · Pedido de edição[\s\S]*O parto de 22\/12\/2026 não entrou/)
;[c[10],c[28],v[69],nova[10]]=old}

// Bastão: qualquer formato vira o mesmo chip de 15 números, e o chip nunca vira peso.
const C82=chip(3082),lido=v=>{ctx.V=v;return run('readChip(V)')}
for(const v of [C82,'076 000000003082','076.000000003082','LA 076 000000003082','BR'+C82,'0'+C82,'10000000'+C82,' '+C82+' '])assert.equal(lido(v),C82,v)
for(const v of ['3082','VV 3082','07600000000308','450'+C82,'8000F58000000001','',null])assert.equal(lido(v),'',String(v))
for(const v of ['450'+C82,'450 076 000000003082','450LA'+C82,'450 '+C82])assert.deepEqual(plain(run('splitKg('+JSON.stringify(v)+')')),{code:C82,before:'450'},v)
for(const v of ['450','450,5','1300'])assert.equal(run('splitKg('+JSON.stringify(v)+')'),null)
open(['Pesagem']);read('LA 076 000000003082');assert.equal(run('ask.j'),run("find('3082')"))
el('v0').value='450'+chip(4521);run('confirmRow(true)')
assert.deepEqual([el('v0').value,S().records.length,/outro chip/.test(run('ask.alerts.join()'))],['450',0,true])
run('confirmRow(true)');assert.deepEqual([rec().id,rec().values['Peso (kg)']],['3082','450'])

ctx.setTimeout??=()=>0;ctx.clearTimeout??=()=>{}
// Balança: formatos publicados pelos fabricantes e os mais comuns. Texto que não é peso não vira peso.
const pesa=v=>{ctx.V=v;const r=run('readScale(V)');return r?[r.kg,r.stable,r.chip]:null},P03=(kg,b)=>'\x02*'+String.fromCharCode(b)+'`'+String(kg).padStart(6)+'000000'
for(const [v,q] of [
 [P03(452,0x30),[452,true,'']],[P03(452,0x38),[452,false,'']],[P03(12,0x32),[0,true,'']],['\x02+0`  4525000000',[452.5,true,'']],
 ['                452,0 kg G',[452,null,'']],['A0452.50',[452.5,null,'']],['[452.5',[452.5,null,'']],['ST,GS,+  452.0kg',[452,true,'']],['US,GS,+  448.0kg',[448,false,'']],
 ['S S      452,0 kg',[452,true,'']],['S D      448,0 kg',[448,false,'']],['452',[452,null,'']],['000000 000452',[452,null,'']],['-3,5 kg',[0,null,'']],
 ['LA 982 000123456789',[null,null,'982000123456789']],['982000123456789,452.5',[452.5,null,'982000123456789']],['24/12/2026 19:40 452,0 kg',[452,null,'']],
 ['123456789012',null],['1000 lb',null],['12 34 56',null],['99999',null],['pronto',null]])assert.deepEqual(pesa(v),q,JSON.stringify(v))
ctx.linhas=[];run("var f=lineReader(l=>linhas.push(l))");for(const c of ['\x02123456789012\r\n\x02       ','         452,0 kg G\r\n\x03','[45','1.5][','452.0]'])run('f('+JSON.stringify(c)+')')
assert.deepEqual(ctx.linhas.map(l=>pesa(l)?.[0]??null),[null,452,451.5,452])
// O peso do animal anterior não passa para o próximo.
run('var T=Date.now();scale.on=1');const sobe=(kg,n=5,passo=350)=>run('for(let i=0;i<'+n+';i++)scaleKg('+kg+',null,T+='+passo+')');open(['Pesagem']);read('3082');sobe(452,3);assert.equal(el('v0').value,'');sobe(452);assert.deepEqual([el('v0').value,run('scaleText()')],['452','✓ da balança'])
run('confirmRow(true)');assert.deepEqual([rec().values['Peso (kg)'],rec().pesoDe],['452','Balança'])
el('v0').value='';read('3087');el('v0').value='';sobe(452);assert.deepEqual([el('v0').value,run('scaleText()')],['','espere a balança esvaziar'])
sobe(4,1);sobe(300,1);sobe(410,1);sobe(388.5);assert.equal(el('v0').value,'388,5')
for(const passo of [100,500,700,1400]){sobe(4,1,passo);sobe(300,1,passo);el('v0').value='';sobe(388.5,Math.ceil(1000/passo),passo);assert.equal(el('v0').value,'','cedo '+passo);sobe(388.5,1,passo);assert.equal(el('v0').value,'388,5','passo '+passo)}
// O que a pessoa digitou fica.
el('v0').value='390';run('scaleKg(400,true,T+=100);scaleKg(400,true,T+=100)');assert.equal(el('v0').value,'390');run('confirmRow(true)');assert.equal(rec().pesoDe,undefined)
run('scale.on=0;clearTimeout(scale.timer)')
console.log('OK · 15 manejos com alerta e troca de lote, repetição, D0, animal novo, chip, número novo, desfazer, contagem e Central')
})().catch(e=>{console.error(e.stack);process.exitCode=1})
