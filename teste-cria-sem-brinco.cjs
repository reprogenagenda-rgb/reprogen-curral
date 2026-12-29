// Cria sem brinco: entra no rebanho pela mãe, é achada por ela em todos os manejos e recebe o número depois.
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


const CODE='3087-2026-12-22',has=id=>run("lookup['"+id+"']")!==undefined,h1=()=>el('result').innerHTML.match(/<h1 class="num"[^>]*>([^<]*)</)?.[1],saved=()=>el('brSaved').innerHTML.replace(/<[^>]+>/g,'')
const out=id=>plain(run("goneOf(rows[find('"+id+"')])"))||null
const next=()=>run('finish();farmHistory=sessions.slice(0).concat(farmHistory||[])')
// Troca de manejo mantendo o que já foi lançado, como no aparelho.
function go(ops,date='2026-12-22'){run('if(sessions[0]&&!sessions[0].end)finish();home();setup()');for(const o of ops)run('toggle(op.indexOf('+JSON.stringify(o)+'))');el('date').value=date;el('team').value='T';run('start()');el('prLot').value='';run('beginWork()')}
const birth=(id,o={})=>{read(id);set({'Sexo da cria':'Macho','Condição':'Viva',...o});run('confirmRow(true)')}

// Parto sem brinco: a cria entra, sem virar pendência.
open(['Parto'],null);birth('3087');assert(has(CODE));assert.equal(cell(CODE,28),'3087');assert.equal(cell(CODE,1),'MACHO');assert.equal(cell(CODE,10),'22/12/2026');assert.deepEqual(rec().issues,[]);assert.match(saved(),/3087 salvo, cria sem brinco no rebanho/)
// Corrigir o parto não duplica. Com brinco, troca o código pelo número. Natimorta sai.
birth('3087',{'Sexo da cria':'Fêmea'});assert.equal(cell(CODE,1),'FÊMEA');assert.equal(run('rows.length'),11)
birth('3087',{'Brinco da cria':'C9'});assert(!has(CODE));assert(has('C9'));assert.equal(run('rows.length'),11)
birth('3087',{'Brinco da cria':'','Condição':'Natimorta'});assert.equal(run('rows.length'),10);birth('3087');assert(has(CODE));assert.equal(run('rows.length'),11)
run('undoLast()');load();assert.equal(run('rows.length'),10);run('notThis()');birth('3087')
birth('3104',{'Sexo da cria':'Fêmea'})
// Digitando a mãe, a cria aparece entre os parecidos com nome e idade. Pedaço da data não acha nada.
go(['Pesagem']);el('q').value='3087';run('typed()');assert.match(el('brHits').innerHTML,/Cria da 3087<\/b><small class="idChip">Sem chip cadastrado<\/small><small>Macho, nasceu hoje, sem brinco/);assert.match(el('brHits').innerHTML,/<i>3087<\/i>/)
for(const q of ['2026','222','12-22','87-2'])assert.equal(run("similar('"+q+"').filter(h=>untagged(h.id)).length"),0,q)
// Pesagem: a vaca abre direto, com um toque para a cria.
read('3087');assert.equal(alerta(),'');assert.equal(h1(),'3087');assert.match(el('result').innerHTML,/id="brCalf"[^>]*>É a cria dela: Macho, nasceu hoje, sem brinco</)
run('calfAsk(ask.j)');load();assert.equal(h1(),'Cria da 3087');assert.match(el('result').innerHTML,/brCalfTxt">Macho, nasceu hoje, sem brinco</);assert.doesNotMatch(el('result').innerHTML,/id="brCalf"/);set({'Peso (kg)':'32'});run('confirmRow()')
assert.equal(rec().id,CODE);assert.match(saved(),/Cria da 3087 salva/);assert.equal(cell('3087',51),null)
read('4521');assert.doesNotMatch(el('result').innerHTML,/id="brCalf"/);run('notThis()')
run('summary(0)');assert.match(el('app').innerHTML,/Cria da 3087/);assert.doesNotMatch(el('app').innerHTML,/3087-2026-12-22/)
// Morte: pergunta quem morreu. A vaca não é tocada.
go(['Morte']);read('3087');assert.match(alerta(),/Quem morreu\?/);act('A cria dela');assert.equal(h1(),'Cria da 3087');set({'Causa da morte':'Doença'});run('confirmRow()')
assert.match(saved(),/Cria da 3087, morte registrada/);assert.equal(out(CODE).tipo,'Morte');assert.equal(out('3087'),null);assert.equal(count(),'1 morte')
read('3087');assert.equal(alerta(),'');assert.equal(h1(),'3087');run('notThis()')
read('3104');assert.match(alerta(),/Quem morreu/);act('A vaca');assert.equal(h1(),'3104');set({'Causa da morte':'Raio'});run('confirmRow()');assert.equal(out('3104').tipo,'Morte');assert.equal(out('3104-2026-12-22'),null)
run('undoLast()');load();assert.equal(alerta(),'');assert.equal(h1(),'3104');run('confirmRow()')
// Mãe morta: a cria órfã continua ao alcance.
go(['Pesagem']);read('3104');assert.match(alerta(),/saiu do rebanho/);act('A cria dela');assert.equal(h1(),'Cria da 3104');set({'Peso (kg)':'30'});run('confirmRow()');assert.equal(rec().id,'3104-2026-12-22')
// Manejo só de fêmeas não oferece a cria.
open(['Parto'],null);birth('3087');birth('3082');go(['ECC','D0'].slice(0,1));read('3087');assert.match(el('result').innerHTML,/id="brCalf"/);go(['Aborto']);read('3087');assert.doesNotMatch(el('result').innerHTML,/id="brCalf"/)
// Um mês depois o brinco é colocado: número novo, depois a mãe. O histórico segue.
go(['Pesagem'],'2027-01-20');read('18700');assert.match(alerta(),/não está no rebanho/);act('É de uma cria sem brinco');assert.match(el('brWayBar').innerHTML,/Brinco novo: 18700.*Digite o número da mãe/);read('4521')
assert.match(el('brHint').textContent,/A 4521 não tem cria sem brinco/);read('3087');assert.equal(h1(),'18700');assert.match(notes(),/Brinco novo da cria da 3087/);set({'Peso (kg)':'61'});run('confirmRow()')
assert(has('18700'));assert(!has(CODE));assert.equal(cell('18700',28),'3087');assert.equal(rec().id,'18700');assert.equal(run('sessions[0].ident.at(-1).motivo'),'Brinco colocado');assert.equal(cell('3087',8),'3087')
assert.match(run("trailFacts(plan,find('18700'))"),/Cria da 3087 → 18700/);assert.match(run("trailFacts(plan,find('18700'))"),/Nascimento · cria da 3087, sem brinco/);assert.equal(run('calfTag||renaming'),'')
// Quem escolhe "Mudou de número" e digita uma mãe com cria sem brinco é perguntado.
read('18701');act('Mudou de número');read('3082');assert.match(alerta(),/De quem é o brinco 18701\?/);act('É da cria dela');assert.equal(h1(),'18701');set({'Peso (kg)':'60'});run('confirmRow()');assert.equal(cell('18701',28),'3082');assert(has('3082'))
read('18702');act('Mudou de número');read('3082');assert.equal(alerta(),'');assert.match(notes(),/Era o 3082. Passa a ser o 18702/);run('notThis();dropLink()')
read('18703');act('Mudou de número');read(chip(4521));assert.match(notes(),/Era o 4521. Passa a ser o 18703/);run('notThis();dropLink()')
// Gêmeos em dois lançamentos e escolha entre crias. Mãe com número comprido também cabe.
open(['Parto'],null);birth('3087');go(['Parto']);birth('3087',{'Sexo da cria':'Fêmea'});assert(has(CODE)&&has(CODE+'-2'));go(['Morte']);read('3087');assert.match(alerta(),/Cria macho/);act('Cria fêmea');assert.equal(run('rows[ask.j][8]'),CODE+'-2');run('notThis()')
go(['Pesagem']);read('3087');assert.match(el('result').innerHTML,/É uma das 2 crias dela/);run('calfAsk(ask.j)');act('Cria fêmea');assert.equal(run('rows[ask.j][8]'),CODE+'-2');run('notThis()')
assert.equal(run("tagProblem('1394-AF6611-2026-12-22',-1)"),'');assert.match(run("tagProblem('123456789012345678901',-1)"),/Confira/)
// Cria com brinco ao pé também é achada pela mãe. Depois da desmama, não.
open(['Parto'],null);birth('3087',{'Brinco da cria':'C5'});go(['Morte']);read('3087');act('A cria dela');assert.equal(h1(),'C5');assert.match(notes(),/Cria da 3087/);run('notThis()');go(['Pesagem'],'2027-08-10');read('3087');assert.match(el('result').innerHTML,/id="brCalf"/);run('notThis()');go(['Pesagem'],'2027-08-30');read('3087');assert.doesNotMatch(el('result').innerHTML,/id="brCalf"/);run('notThis()')
// Chip novo: a mãe já tem chip e a cria não. A troca não vira a única saída.
open(['Parto'],null);birth('3082');go(['Pesagem']);read(chip(999));read('3082');assert.match(alerta(),/já tem chip/);act('O chip é da cria dela');set({'Peso (kg)':'35'});run('confirmRow()');assert.equal(cell('3082-2026-12-22',4),chip(999));assert.equal(cell('3082',4),chip(3082))
// Mãe que muda de número leva o nome da cria junto.
run('setWay("usual")');read('9082');act('Mudou de número');read('3082');act('É da vaca');set(base);run('confirmRow()');assert.equal(run("nameAt(rows[find('3082-2026-12-22')])"),'Cria da 9082');read('9082');assert.match(el('result').innerHTML,/É a cria dela/);run('notThis()')
// Editar cadastro: sem brinco não é erro; ao informar, vira o número.
open(['Parto'],null);birth('3087')
run("ej=find('"+CODE+"');ev={8:'',4:''};registryFields.forEach(([k])=>ev[k]=k===10?'22/12/2026':String(rows[ej][k]??''))");let ep=plain(run('(x=>({e:x.errors,c:x.changed}))(editPlan(ej,ev))'));assert.deepEqual(ep,{e:{},c:[]})
run("ev[8]='18710'");ep=plain(run('(x=>({e:x.errors,c:x.changed,v:x.events()}))(editPlan(ej,ev))'));assert.deepEqual(ep.c,[8]);assert.equal(ep.v[0].motivo,'Brinco colocado')
run("openEditor(ej)");assert.match(el('cadDialog').innerHTML,/<h2 class="idVisual">Cria da 3087<\/h2>/);assert.match(el('cadDialog').innerHTML,/Ainda sem brinco/);run('closeEditor(true)')
run("page='read'");assert.match(run("animalCard(find('3087'))"),/Última cria<\/h3><div class="criaFicha panel"><span class="animalIdentity"><b class="idVisual">Cria da 3087<\/b>.*Identificação automática<\/span><b>3087-2026-12-22/)
run("page='read';filters={};$('q').value='3087';search()");run("$('q').value='308';search()");assert.match(el('result').innerHTML,/<b class="idVisual">Cria da 3087<\/b>/);run("$('q').value='2026';search()");assert.doesNotMatch(el('result').innerHTML,/Cria da/)
// Lista nova da fazenda já com o número: a mesma cria não entra duas vezes e a morte lançada antes vale para ela.
{
 open(['Parto'],null);birth('3087');birth('3104',{'Sexo da cria':'Fêmea'});go(['Morte']);read('3087');act('A cria dela');set({'Causa da morte':'Cobra'});run('confirmRow();finish()')
 const nova=(id,dam,day,sex)=>{const r=row(id,null,'ENGORDA',null,'NELORE',sex);r[28]=dam;r[10]=day;return r}
 ctx.b2=ctx.herd.concat([nova('19100','3087','20/12/2026','MACHO'),nova('19101','3104','22/12/2026','FÊMEA'),nova('19102','3104','01/02/2026','FÊMEA')])
 run('baseRows=b2;rebuild()');assert.equal(run('rows.length'),13);assert(!has(CODE));assert.equal(out('19100').tipo,'Morte');assert.equal(out('19101'),null)
 // Sexo diferente ou nascimento distante não se juntam: ficam os dois para conferir.
 ctx.b3=ctx.herd.concat([nova('19100','3087','20/12/2026','FÊMEA'),nova('19101','3104','01/12/2026','FÊMEA')]);run('baseRows=b3;rebuild()');assert.equal(run('rows.length'),14);assert(has(CODE))
}
// JetBov: a lista já traz a cria com o mesmo código e não duplica.
{
 open(['Parto'],null);birth('3087');const r=row(CODE,null,null,null,'NELORE','MACHO');r[28]='3087';r[10]='22/12/2026';ctx.b4=ctx.herd.concat([r]);run('baseRows=b4;rebuild()');assert.equal(run('rows.length'),11);assert.equal(run("nameAt(rows[find('"+CODE+"')])"),'Cria da 3087')
}
// Central: busca pela mãe mostra a cria com nome.
open(['Parto'],null);birth('3087');run('finish()');ctx.pack=plain(run('sessions'));for(const k of ['db1','db21','db43','measurements'])el(k).value=''
run("central=true;deskPage='ident';inspected={h:{envio:'b1',fazenda:'F',criado:'2026-12-01'},base:herd,animals:herd,sheets:[]};packages=received=pack;syncIdentity();herdDashboard()")
el('animalSearch').value='3087';run('searchHerd()');assert.match(el('herdList').innerHTML,/<b class="idVisual">Cria da 3087<\/b>/);run("animalReport(inspected.matches.findIndex(r=>untagged(r[8])),false)");assert.match(el('animalFile').innerHTML,/<h2 class="idVisual">Cria da 3087<\/h2>/)
console.log('OK · cria sem brinco: parto, busca pela mãe, morte, pesagem, brinco depois, gêmeos, chip, lista nova e Central')
