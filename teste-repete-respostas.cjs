// O que foi respondido em um animal segue para o próximo: protocolo, fabricante, indução, ordem e CL não avaliado.
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const [json,code]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:'',dataset:{},focus(){},setAttribute(){},firstChild:{}}
el('db').textContent=json
const storage=new Map(),ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx),plain=x=>JSON.parse(JSON.stringify(x))
run(code.split('</script>')[0]);ctx.window=ctx;ctx.scrollTo=()=>{}
for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
ctx.confirm=()=>true;ctx.alert=m=>{throw Error(m)}
const A='Multíparas 01',dia='2026-12-22',antes=n=>new Date(Date.parse(dia)-n*864e5).toISOString().slice(0,10)
ctx.herd=['1','2','3','4','5','6','7'].map(id=>{const r=Array(72).fill(null);r[0]='F';r[1]='FÊMEA';r[8]=id;r[13]='Multípara';r[14]='NELORE';r[59]=r[42]=A;return r})
let n=0
function open(ops,D={},past=[]){
 run("central=false;profile={user:{id:'u',email:'t@t'}};storeKey='rep"+(++n)+"';sendPending=async()=>{};sessions=[];farmPast=[];undoData=null;linking='';renaming='';activate({envio:'b1',dados:[cols,herd]});setup()")
 ctx.past=past;run('farmHistory=past;rebuild()');for(const o of ops)run('toggle(op.indexOf('+JSON.stringify(o)+'))')
 el('date').value=dia;el('team').value='T';run('start()');lot({'Lote IATF':A,...D})
}
function lot(D){ctx.D=D;run("d0Keys.forEach((k,i)=>$('lot'+i).value=D[k]||'')");el('prLot').value='';run('beginWork()')}
const names=()=>plain(run('fieldNames(sessions[0])'))
// O navegador simulado não interpreta HTML: leva para os campos os valores desenhados.
function read(q){el('q').value=q;el('dgPast').dataset={};run('search()');load()}
function load(){const h=el('result').innerHTML;for(const m of h.matchAll(/<input[^>]*id="(v\d+)"[^>]*value="([^"]*)"/g))el(m[1]).value=m[2];for(const m of h.matchAll(/<select id="(v\d+)">(.*?)<\/select>/g))el(m[1]).value=m[2].match(/value="([^"]*)" selected/)?.[1]||''}
const get=k=>el('v'+names().indexOf(k)).value,set=o=>{for(const [k,v] of Object.entries(o))el('v'+names().indexOf(k)).value=v},rec=()=>plain(run('sessions[0].records.at(-1)')),ok=()=>run('confirmRow(true)')
const tudo=()=>['Protocolo','Fabricante','Indução','Ordem IATF','Ciclicidade','ECC'].map(get).join('|')
const s=(d,op,recs)=>({envio:op+d,base:'b1',farm:'F',date:antes(d),end:antes(d)+'T12:00:00Z',start:antes(d)+'T10:00:00Z',team:'T',ops:[op],filters:{},records:recs.map(([id,values,o])=>({id,rfid:null,issues:[],time:antes(d)+'T10:00:00Z',values,...o}))})

// D0: a troca feita em um animal segue para os próximos. ECC e CL encontrado, nunca.
open(['D0'],{Protocolo:'5'})
read('1');assert.equal(tudo(),'5|||IATF1||');set({Fabricante:'Agener','Indução':'NÃO',Ciclicidade:'Não avaliada',ECC:'3.00'});ok()
read('2');assert.equal(tudo(),'5|Agener|NÃO|IATF1|Não avaliada|');set({Protocolo:'11',ECC:'3.25',Ciclicidade:'Cíclica'});ok()
read('3');assert.equal(tudo(),'11|Agener|NÃO|IATF1||','CL encontrado é de cada matriz');set({Ciclicidade:'Não avaliada'});ok()
assert.match(el('result').innerHTML,/data-v="Agener"/)
// Mudou no lote depois: vale o lote dali em diante, e quem já passou não muda.
run('prepare()');lot({'Lote IATF':A,Protocolo:'3',Fabricante:'','Ordem IATF':'IATF1'})
read('4');assert.equal(tudo(),'3|Agener|NÃO|IATF1|Não avaliada|');ok();assert.deepEqual(plain(run("sessions[0].records.map(z=>z.values.Protocolo)")),['5','11','11','3'])
// Corrigir um animal que já passou mostra o que foi gravado nele.
read('1');assert.equal(tudo(),'5|Agener|NÃO|IATF1|Não avaliada|3.00')

// Ordem pelo histórico da matriz.
const ia=(id,v={})=>[id,{Touro:'A',...v}]
const hist=[s(120,'IATF',[ia('1'),ia('2',{'Ordem IATF':'IATF2'}),ia('4'),ia('7')]),s(60,'IATF',[ia('1')]),s(60,'DG 30–60',[['4',{Resultado:'0 · Vazia'}]]),s(30,'Parto',[['4',{}]]),s(300,'IATF',[ia('5')])]
open(['D0'],{Protocolo:'5'},hist)
const ordem=id=>{ctx.id=id;return run("suggestOrder(sessions[0],{id},null,farmPast)")}
assert.equal(ordem('1'),'IATF3','duas IATFs no ciclo');assert.equal(ordem('2'),'IATF3','a ordem gravada vale mais que a contagem');assert.equal(ordem('3'),'IATF1');assert.equal(ordem('4'),'IATF1','depois do parto recomeça');assert.equal(ordem('5'),'IATF1','estação passada não conta')
assert.equal(run("suggestOrder({...sessions[0],defaults:{'Ordem IATF':'IATF3'}},{id:'7'},null,farmPast)"),'IATF3','contagem incompleta não diminui a ordem do lote')
// A ordem que veio do histórico de uma não passa para outra que não tem histórico.
ctx.z={id:'1',rfid:null,values:{Protocolo:'5','Ordem IATF':'IATF3'},issues:[]};run('sessions[0].records.push(z)');assert.equal(ordem('3'),'IATF1')
ctx.z={id:'6',rfid:null,values:{Protocolo:'5','Ordem IATF':'IATF2'},issues:[]};run('sessions[0].records.push(z)');assert.equal(ordem('3'),'IATF2','ordem escolhida à mão segue')
// DG + ressincronização: sem histórico, segue a anterior. Só DG no meio não apaga o que vinha.
open(['DG 30–60','D0'],{Protocolo:'5'})
ctx.z={id:'1',rfid:null,newD0:true,values:{Resultado:'0 · Vazia',Protocolo:'5',Fabricante:'Agener','Indução':'NÃO','Ordem IATF':'IATF2',Ciclicidade:'Não avaliada',ECC:'3.00'},issues:[]};run('sessions[0].records.push(z)')
ctx.z={id:'2',rfid:null,newD0:false,values:{Resultado:'1 · Prenhe'},issues:[]};run('sessions[0].records.push(z)')
assert.equal(ordem('3'),'IATF2');read('3');assert.equal(['Protocolo','Fabricante','Indução','Ciclicidade','ECC','Resultado'].map(get).join('|'),'5|Agener|NÃO|Não avaliada||')
// Lote novo já abre com o protocolo do último D0 da fazenda, para conferir. D0 antigo não serve.
const d0=s(5,'D0',[['1',{Protocolo:'11',Fabricante:'Agener','Indução':'NÃO'}]])
open(['D0'],{},[d0]);run('delete sessions[0].defaults;prepare()');let h=el('app').innerHTML;assert.match(h,/Protocolo igual ao D0 de/);assert.match(h,/id="lot1" value="11"/);assert.match(h,/id="lot2" value="Agener"/);assert.match(h,/value="Agener"/)
open(['D0'],{},[{...d0,date:antes(90)}]);run('delete sessions[0].defaults;prepare()');assert.doesNotMatch(el('app').innerHTML,/Protocolo igual ao D0/)
console.log('OK · respostas do D0 seguem para o próximo, troca no lote, ordem pelo histórico e CL não avaliado')
