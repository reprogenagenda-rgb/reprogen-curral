// Concepção = prenhas ÷ inseminadas, nas IATFs que já têm DG. Tudo inventado: nenhuma fazenda, brinco ou touro real.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{test}=require('node:test')
const [json,code]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''},st=new Map();el('db').textContent=json
const ctx=vm.createContext({console,crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,setTimeout,clearTimeout,setInterval(){},localStorage:{getItem:k=>st.has(k)?st.get(k):null,setItem:(k,v)=>st.set(k,v),removeItem:k=>st.delete(k)}})
const run=s=>vm.runInContext(s,ctx),plain=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));run(code.split('</script>')[0]);ctx.window=ctx;ctx.scrollTo=()=>{};for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
const F='FAZENDA TESTE',HOJE='2026-12-29'
const vaca=(id,o={})=>Object.assign(Array(72).fill(null),{0:F,1:'FÊMEA',8:id,14:'NELORE'},o)
const linha=(id,dg,bull='TOURO TESTE 1',date='2026-11-05',raw='VACAS PARIDAS MÊS 09/26 ROT 01',o={})=>({id,dg,bull,date,raw,updated:'2026-12-01T00:00:00Z',...o})
function modelo(sheets,{animals,pacotes=[],filtro={}}={}){
 ctx.X={h:{fazenda:F,envio:'e'},animals:animals||[...new Set(sheets.map(x=>x.id))].map(x=>vaca(x)),sheets};ctx.P=pacotes;ctx.Q={today:HOJE,...filtro}
 run('packages=P;inspected=null');return plain(run("(()=>{const R=rpModel(X,Q),c=m=>({n:m.done.length,ok:m.ok.length,rate:m.rate,txt:m.display});return {geral:c(R.all),primeira:c(R.first),prenhez:R.fertility,parcial:R.partial,wait:R.wait.map(e=>e.id),pending:R.pending.map(e=>e.id),total:R.a.length,touros:groupByKey(R.a,e=>e.bull).map(([k,a])=>[k,c(metrics(a))]),datas:groupByKey(R.a,e=>e.date).map(([k,a])=>[k,c(metrics(a))]),ev:R.a.map(e=>[e.id,e.date,e.status,e.round])}})()"))
}
const nomes=(p,n)=>Array.from({length:n},(_,i)=>p+i)

test('leitura do DG: um código, um significado, na Central e na ficha do animal',()=>{
 const casos=[['1','prenhe','Prenha'],['PRENHA','prenhe','Prenha'],['1 · Prenhe','prenhe','Prenha'],['Positivo','prenhe','Prenha'],['0','vazia','Vazia'],[0,'vazia','Vazia'],['0 · Vazia','vazia','Vazia'],['Negativo','vazia','Vazia'],
  ['0B','vazia','Vazia'],['0 b','vazia','Vazia'],['0D','descarte','Vazia'],['0D · Vazia para descarte','descarte','Vazia'],['DESCARTE','descarte','A conferir'],
  ['SDG','pendente','A conferir'],['REAVALIAR','pendente','A conferir'],['FALTOU NO DG','pendente','A conferir'],['Dúvida','pendente','A conferir'],['POSSÍVEL PRENHEZ','pendente','A conferir'],['NÃO PRENHE','vazia','Vazia'],
  ['','','Sem DG'],[null,'','Sem DG'],['-','','Sem DG'],['SEM DG','','Sem DG']]
 for(const [v,a,b] of casos){ctx.V=v;assert.equal(run('dgClass(V)'),a,String(v));assert.equal(run('dgSituacao(V)'),b,String(v))}
})
test('SDG, faltou, reavaliar e DG em branco continuam no denominador da IATF com DG feito',()=>{
 const R=modelo([...nomes('P',5).map(x=>linha(x,'1')),linha('V0','0'),linha('B0','0B'),linha('D0','0D'),linha('S0','SDG'),linha('F0','FALTOU NO DG'),linha('R0','REAVALIAR'),linha('E0','')])
 assert.deepEqual([R.geral.ok,R.geral.n,R.geral.txt],[5,12,'41,7%']);assert.deepEqual(R.pending.sort(),['E0','F0','R0','S0']);assert.deepEqual(R.wait,[]);assert.equal(R.parcial,true)
})
test('IATF sem DG aparece como aguardando, nunca 0%, mesmo com descarte anotado sem inseminação',()=>{
 const R=modelo([...nomes('A',20).map(x=>linha(x,'','TOURO TESTE 1','2026-12-04')),...nomes('K',6).map(x=>linha(x,'DESCARTE',null,'2026-12-04')),linha('K9','DESCARTE','-','2026-12-04')])
 assert.equal(R.total,20);assert.equal(R.geral.n,0);assert.equal(R.geral.txt,'Aguardando DG em 03/01');assert.equal(R.wait.length,20);assert.equal(R.pending.length,0)
})
test('sem touro ou com recado no lugar do touro não é inseminada e fica à vista para conferir',()=>{
 const fora=[null,'','-','—','0','NI','SEM TOURO','DESCARTE','PRENHA','FALTOU NA IA','FALTOU NO D8','PARIU NO DIA DA IATF','NÃO PASSOU','Ñ INSEMINOU','N VEIO NA IATF','VAZIA REAVALIAR','POSSÍVEL']
 const R=modelo([...nomes('P',4).map(x=>linha(x,'1')),...nomes('V',4).map(x=>linha(x,'0')),...fora.map((b,i)=>linha('N'+i,i%2?'1':'0',b))])
 assert.equal(R.total,8);assert.equal(R.geral.txt,'50,0%');assert.equal(run("semInseminacao(X,'2026/27').length"),fora.length);assert.match(run("foraPanel(X,'2026/27')"),/fora da conta · 17/)
 for(const b of ['PARIS','DESCALVADO FIV','44 SET TESTE','VENDAVAL','PASSOARE']){ctx.V=b;assert.equal(run('foiInseminada(V)'),true,b)}
 assert.equal(run("foraPanel(X,'2025/26')"),'')
})
test('touro com nome duvidoso foi inseminada: conta como touro não informado',()=>{
 const R=modelo([linha('A','1','???'),linha('B','0','A IDENTIFICAR'),linha('C','0','',undefined,undefined,{bullReview:'pending',originalBull:'??'}),linha('D','1','',undefined,undefined,{bullReview:'skipped',originalBull:'T'})])
 assert.deepEqual(R.touros.map(([k,m])=>[k,m.ok,m.n]),[['TOURO NÃO INFORMADO',1,3]])
})
test('lote e retiro saem da ficha, não do pasto em que a vaca está hoje',()=>{
 // Depois do DG, as prenhas e as vazias vão para pastos diferentes. O lote continua um só.
 const ids=nomes('L',10),S=ids.map((x,i)=>linha(x,i<6?'1':'0','T','2026-07-25','LOTE VACAS PARIDAS MÊS 11')),A=ids.map((x,i)=>vaca(x,{21:i<6?'VACAS PRENHAS MES 11/25':'VAZIAS'}))
 modelo(S,{animals:A});const g=()=>plain(run("groupByKey(rpModel(X,Q).a,e=>e.ret+' > '+e.lot).map(([k,a])=>[k,metrics(a).display])"))
 assert.deepEqual(g(),[['Retiro não informado > Paridas 11/25','60,0%']])
 // Com retiro conhecido na localidade, vale o da maioria.
 modelo(S,{animals:ids.map((x,i)=>vaca(x,{21:i<8?'D I - ROT. 1':'CP - PASTO 2'}))});assert.deepEqual(g(),[['Duro I > Paridas 11/25','60,0%']])
 const lote=(n,d='12')=>{ctx.V=n;ctx.M=+d;return run("normalizarLote(V,'','26','','',M).lot")}
 assert.equal(lote('VACAS PARIDAS MÊS 09 ROT 02','11'),'Paridas 09/26 · 02');assert.equal(lote('NOVILHAS LOTE II RET VITÓRIA'),'Novilhas · Lote II');assert.equal(lote('LOTE NOVILHAS NOVATAS'),'Novilhas · Novatas');assert.equal(lote('Vacas leiteiras - Ress.'),lote('Vacas leiteiras'))
})
test('IATF do Curral sem touro foi inseminada: conta e fica como touro não informado',()=>{
 const iatf={farm:F,base:'b',envio:'ia1',date:'2026-11-05',end:'x',ops:['IATF'],records:[{id:'C1',loteIA:'L',values:{Touro:''},issues:['Touro'],time:'2026-11-05T10:00:00Z'},{id:'C2',loteIA:'L',values:{Touro:'T1'},issues:[],time:'2026-11-05T10:01:00Z'}]}
 const dg={farm:F,base:'b',envio:'dg1',date:'2026-12-10',end:'x',ops:['DG 30–60'],records:[{id:'C1',iaRef:'ia1',values:{Resultado:'1 · Prenhe'},time:'2026-12-10T10:00:00Z'},{id:'C2',iaRef:'ia1',values:{Resultado:'0D · Vazia para descarte'},time:'2026-12-10T10:01:00Z'}]}
 const R=modelo([],{animals:[vaca('C1'),vaca('C2')],pacotes:[dg,iatf]});assert.deepEqual([R.geral.ok,R.geral.n],[1,2]);assert(R.touros.some(([k])=>k==='TOURO NÃO INFORMADO'))
})
test('um DG avulso não transforma o resto do lote em vazia, e cada lote do dia tem o próprio DG',()=>{
 const lote=(p,n,raw,dg)=>nomes(p,n).map((x,i)=>linha(x,dg(i),'T','2026-11-25',raw))
 const R=modelo([...lote('A',10,'VACAS PARIDAS MÊS 09/26 ROT 01',i=>i<6?'1':'0'),...lote('B',10,'VACAS PARIDAS MÊS 10/26 ROT 02',i=>i?'':'1'),...lote('C',10,'NOVILHAS LOTE II',()=>'')])
 assert.deepEqual([R.geral.ok,R.geral.n],[6,10]);assert.equal(R.wait.length,19);assert.equal(R.prenhez,'23,3%')
 const S=modelo(lote('B',10,'VACAS PARIDAS MÊS 10/26 ROT 02',i=>i?'':'1'));assert.equal(S.geral.txt,'DG em andamento')
 // O pasto de hoje não separa quem foi inseminada junto.
 const T=modelo(lote('B',10,'VACAS PARIDAS MÊS 10/26',i=>i<8?'0':''),{animals:nomes('B',10).map((x,i)=>vaca(x,{21:'Pasto '+i}))});assert.equal(T.geral.n,10)
})
test('o mesmo touro escrito com ponto ou espaço conta como um',()=>{
 const R=modelo([linha('A','1','TESTE DA S. NOVA'),linha('B','0','TESTE DA S. NOVA'),linha('C','1','TESTE DA S NOVA'),linha('D','0','TESTE DA S.NOVA'),linha('E','1','TESTE 2')])
 assert.deepEqual(R.touros.map(([k,m])=>[k,m.ok,m.n]),[['TESTE DA S. NOVA',2,4],['TESTE 2',1,1]])
})
test('prenhez conta cada fêmea uma vez; 1ª IATF usa só o primeiro serviço da estação',()=>{
 const R=modelo([linha('A','0'),linha('B','1'),linha('A','1','T','2026-12-10','VACAS PARIDAS MÊS 09/26 ROT 01 RESSINCRONIZAÇÃO')])
 assert.deepEqual([R.primeira.ok,R.primeira.n,R.geral.ok,R.geral.n],[1,2,2,3]);assert.equal(R.prenhez,'100,0%')
})
test('na ficha do animal, recado não vira inseminação e vaca já prenha continua protegida',()=>{
 ctx.S=[linha('G1','PRENHA',null),linha('G2','','PRENHA'),linha('G3','DESCARTE',null),linha('G4','0','FALTOU NA IA'),linha('G5','1','T1'),linha('G5','-','-')]
 const estado=id=>plain(run("(()=>{const p=fieldCycles('"+F+"',[],S),r=Object.assign(Array(72).fill(null),{0:'"+F+"',1:'FÊMEA',8:'"+id+"',14:'NELORE'}),m=resumoMatriz(r,p,'"+HOJE+"',false,[]);return [reproState(r,p,'"+HOJE+"',[],m).status,m.eventos.filter(e=>e.tipo==='IATF').length,m.previsao??null,[...m.avisos]]})()"))
 assert.deepEqual(estado('G1'),['Prenha',0,null,[]]);assert.deepEqual(estado('G2'),['Prenha',0,null,[]]);assert.deepEqual(estado('G3').slice(0,2),['Sem informação',0]);assert.deepEqual(estado('G4').slice(0,2),['Vazia',0])
 const g5=estado('G5');assert.equal(g5[0],'Prenha');assert.equal(g5[1],1);assert(g5[2]);assert.deepEqual(g5[3],[],'a linha com traço não vira ficha duplicada')
 // O cadastro com SEM DG não contradiz um DG lançado, e 0B no cadastro é vazia.
 const cad=v=>plain(run("(()=>{const p=fieldCycles('"+F+"',[],S),r=Object.assign(Array(72).fill(null),{0:'"+F+"',1:'FÊMEA',8:'G5',14:'NELORE',61:'05/11/2026',65:'"+v+"'}),m=resumoMatriz(r,p,'"+HOJE+"',false,[]);return [m.estado,m.origem||'']})()"))
 assert.deepEqual(cad('SEM DG'),['Prenha','IA / IATF']);ctx.W=vaca('Z',{65:'0B'});assert.equal(run("reproState(W,[],'"+HOJE+"').status"),'Vazia')
})
test('a tela mostra prenhas de inseminadas, e o que ficou fora da conta',()=>{
 modelo([...nomes('P',3).map(x=>linha(x,'1')),linha('V','0'),linha('S','SDG'),linha('N','DESCARTE',null),linha('W','','T','2026-12-11')])
 run("inspected=X;X.gone=new Map();herdOptions=[X.h];rpState.season=null;reproPanel()");const t=el('repro').innerHTML.replace(/<[^>]+>/g,'|').replace(/\|+/g,'|')
 assert.match(t,/Concepção 1ª IATF\|60,0%\|3 prenhas de 5 inseminadas/);assert.match(t,/Concepção geral\|60,0%\|3 prenhas de 5 inseminadas/);assert.match(t,/Taxa de prenhez por IA · parcial\|50,0%\|3 de 6 fêmeas inseminadas/);assert.match(t,/Sem inseminação, fora da conta · 1/);assert.match(t,/IATF com DG feito · média 60,0%/)
})
// Conta refeita por outro caminho, em fazendas sorteadas. A semente é fixa para repetir o mesmo sorteio.
test('3.000 fazendas sorteadas: a Central bate com a conta feita à parte',()=>{
 let x=20261229;const rnd=n=>{x=(x*1103515245+12345)%2147483648;return x%n},de=a=>a[rnd(a.length)]
 const DG={'1':'P','PRENHA':'P','0':'V','0B':'V','0D':'V','SDG':'?','REAVALIAR':'?','FALTOU NO DG':'?','':'','-':''},TOURO={'T ALFA':1,'T. ALFA':1,'T BETA':1,'':0,'-':0,'DESCARTE':0,'FALTOU NO D8':0,'PRENHA':0}
 for(let n=0;n<3000;n++){
  const datas=['2026-09-25','2026-11-05','2026-12-10'],lotes=['VACAS PARIDAS MÊS 09/26 ROT 01','NOVILHAS LOTE II'],S=[],semDG=new Set(datas.flatMap(d=>lotes.map(l=>d+l)).filter(()=>rnd(3)===0))
  for(let i=0;i<4+rnd(14);i++)for(const d of datas)if(rnd(3)){const l=lotes[i%2];S.push(linha('X'+i,semDG.has(d+l)?de(['','','-']):de(Object.keys(DG)),de(Object.keys(TOURO)),d,l))}
  const ia=S.filter(s=>TOURO[s.bull]),chave=s=>s.date+s.raw,g={};for(const s of ia)(g[chave(s)]??=[]).push(s)
  const base=Object.values(g).filter(a=>a.filter(s=>DG[s.dg]!=='').length*2>=a.length&&a.some(s=>DG[s.dg]!=='')).flat(),ok=base.filter(s=>DG[s.dg]==='P').length
  const femeas=new Set(ia.map(s=>s.id)),prenhas=new Set(ia.filter(s=>DG[s.dg]==='P').map(s=>s.id)),R=modelo(S)
  assert.deepEqual([R.geral.ok,R.geral.n,R.total],[ok,base.length,ia.length],'sorteio '+n)
  assert.equal(R.prenhez,femeas.size?(100*prenhas.size/femeas.size).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%':'—','prenhez '+n)
  assert.equal(R.datas.reduce((s,[,m])=>s+m.ok,0),ok);assert.equal(R.touros.reduce((s,[,m])=>s+m.n,0),base.length)
 }
})
