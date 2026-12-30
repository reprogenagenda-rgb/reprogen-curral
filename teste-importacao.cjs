// Importação das fichas e fêmeas com touro sem DG. Tudo inventado: nenhuma fazenda, brinco ou touro real.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{test}=require('node:test')
const [json,code]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''},st=new Map();el('db').textContent=json
const ctx=vm.createContext({console,crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,setTimeout,clearTimeout,setInterval(){},localStorage:{getItem:k=>st.has(k)?st.get(k):null,setItem:(k,v)=>st.set(k,v),removeItem:k=>st.delete(k)}})
const run=s=>vm.runInContext(s,ctx),plain=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));run(code.split('</script>')[0]);ctx.window=ctx;ctx.scrollTo=()=>{};for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
const F='FAZENDA TESTE',HOJE='2026-12-30'
const vaca=(id,lote,o={})=>Object.assign(Array(72).fill(null),{0:F,1:'FÊMEA',8:id,14:'NELORE',21:lote},o)
const ficha=(id,dg,o={})=>({id,dg,bull:'TOURO TESTE 1',date:'2026-11-05',raw:'PARIDAS 09/26',updated:'2026-12-01T00:00:00Z',...o})
const junta=(a,b)=>{ctx.A=a;ctx.B=b;return plain(run('mergeFichas(A,B)'))}

test('ficha nova com DG em branco não apaga o DG lançado',()=>{
 const nova={updated:'2026-12-20T00:00:00Z'}
 for(const vazio of ['',null,'-','SEM DG'])assert.equal(junta([ficha('1','1')],[ficha('1',vazio,nova)])[0].dg,'1')
 assert.equal(junta([ficha('1','0B')],[ficha('1','',{...nova,ecc:'3.50'})])[0].ecc,'3.50')
 assert.equal(junta([ficha('1','1')],[ficha('1','0',nova)])[0].dg,'0','resultado novo prevalece')
 assert.equal(junta([ficha('1','1')],[ficha('1','SDG',nova)])[0].dg,'SDG','SDG é anotação, não é branco')
 assert.equal(junta([ficha('1','1')],[ficha('1','',{...nova,bull:''})])[0].dg,'','fêmea retirada da IATF não herda o DG')
 assert.equal(junta([ficha('1','1'),ficha('1','0')],[ficha('1','',nova)])[0].dg,'','resultados diferentes não são escolhidos por palpite')
 assert.equal(junta([ficha('1','1')],[ficha('1','',{date:'2026-12-10',...nova})]).find(e=>e.date==='2026-12-10').dg,'','outra IATF não herda')
 assert.equal(junta([ficha('1','')],[ficha('1','1',nova)])[0].dg,'1')
})
test('data do Excel em número de série ou por extenso',()=>{
 for(const [v,r] of [['46053','2026-01-31'],[46053.5,'2026-01-31'],['31/01/2026','2026-01-31'],['31.01.26','2026-01-31'],['2026-01-31','2026-01-31'],['',''],[null,''],['OK',''],['2º USO','']]){ctx.V=v;assert.equal(run('diaExcel(V)'),r,String(v))}
})
const aba=(cab,ids,touro='TOURO TESTE 1')=>[['PLANILHA'],['Data','','','46043','46051',cab],['LOTE PARIDAS'],['Nº de Ordem','Nº da Fêmea','Diag. Prenhez','1º manejo','2º manejo','Touro','Inseminador'],...ids.map((x,i)=>[String(i+1),x,'','1º USO','OK',touro,'TECNICO'])]
const ids=n=>Array.from({length:n},(_,i)=>String(100+i))
test('nome da aba diferente do cabeçalho avisa e não muda a data',()=>{
 ctx.B={'IATF 31.01.25':aba('46053',ids(6)),'IATF 28.03.26':aba('46109',ids(6)),'IATF 10.04.26':aba('',ids(6))}
 const d=plain(run("parseIATF(B,'2026-12-01T00:00:00Z')"));assert.deepEqual(d.tabs.map(t=>[t.date,t.cabecalho]),[['2025-01-31','2026-01-31'],['2026-03-28','2026-03-28'],['2026-04-10','']])
 ctx.D=d;const a=plain(run('avisosImportacao(D,[])'));assert.equal(a.length,1);assert.match(a[0],/IATF 31\.01\.25: o cabeçalho da ficha diz IATF em 31\/01\/2026/);assert.equal(d.entries[0].date,'2025-01-31')
})
test('mesma IATF com outra data avisa; ressincronização e poucas fêmeas não',()=>{
 const salvas=ids(10).map(x=>ficha(x,'1',{date:'2026-09-26'})),olha=(data,quem,s=salvas)=>{ctx.B={[data]:aba('',quem)};ctx.S=s;return plain(run("avisosImportacao(parseIATF(B,'x'),S)"))}
 assert.match(olha('IATF 25.09.26',ids(10))[0],/10 destas fêmeas já estão na IATF de 26\/09\/2026/)
 assert.deepEqual(olha('IATF 26.09.26',ids(10)),[],'mesma data é atualização');assert.deepEqual(olha('IATF 05.11.26',ids(10)),[],'ressincronização');assert.deepEqual(olha('IATF 25.09.26',ids(4)),[])
 assert.deepEqual(olha('IATF 25.09.26',ids(10),salvas.map(e=>({...e,bull:''}))),[],'quem não foi inseminada não conta')
})
const touro=(animals,pacotes=[],fichas=[])=>{ctx.X={h:{fazenda:F,envio:'e'},animals,sheets:fichas};ctx.P=pacotes;run('packages=P;inspected=null');return plain(run("comTouro(X.animals,fieldCycles(X.h.fazenda,P,X.sheets),'"+HOJE+"').map(x=>[x.r[8],x.desde&&frDia(x.desde),x.dias])"))}
const dg=(id,date,r,o={})=>({farm:F,base:'b',envio:'dg'+id+date,date,end:'x',ops:['DG 30–60'],records:[{id,iaRef:'',values:{Resultado:r,...o},time:date+'T10:00:00Z'}]})
test('com touro, sem DG: entourada com data, lote de monta e 0B',()=>{
 const L='VACAS ENTOURADAS 04.11.26 (TOURO TESTE)'
 assert.deepEqual(touro([vaca('1',L),vaca('2',L)],[dg('1','2026-11-03','0 · Vazia')]),[['1','04/11/2026',56],['2','04/11/2026',56]])
 assert.deepEqual(touro([vaca('3',null,{60:'MONTA 1',61:'20/11/2026'})]),[['3','20/11/2026',40]])
 assert.deepEqual(touro([vaca('4','PASTO 1')],[dg('4','2026-11-03','0 · Vazia',{'Destino da matriz':'Monta natural'})]),[['4',null,null]])
 assert.deepEqual(touro([vaca('5','PASTO 1'),vaca('6','PASTO 1'),vaca('7','PASTO 1')],[dg('6','2026-12-20','1 · Prenhe')],[ficha('5','0B'),ficha('6','0B'),ficha('7','0')]),[['5',null,null]])
 assert.deepEqual(touro([vaca('8','PASTO 1')],[],[ficha('8','0B',{date:'2026-08-05'}),ficha('8','',{date:'2026-11-05'})]),[],'inseminada de novo depois do 0B')
})
test('sai da lista com DG, parto, IATF ou D0 depois da entrada, e não entra prenha, descarte, macho nem entrada futura',()=>{
 const L='NOVILHAS ENTOURADAS 06.11.26',so=(o,p=[],c=[])=>touro([vaca('9',L,o),...c],p)
 assert.equal(so({}).length,1);assert.deepEqual(so({},[dg('9','2026-12-20','1 · Prenhe')]),[]);assert.deepEqual(so({},[dg('9','2026-12-20','0 · Vazia')]),[])
 assert.equal(so({},[dg('9','2026-12-20','SDG')]).length,1,'SDG ainda precisa de DG');assert.deepEqual(so({65:'PRENHA',67:'20/12/2026'}),[])
 assert.deepEqual(so({},[],[vaca('9-2026-12-01','NASCIMENTO',{10:'01/12/2026',28:'9'})]),[])
 assert.deepEqual(so({},[{farm:F,base:'b',envio:'d0',date:'2026-12-20',end:'x',ops:['D0'],records:[{id:'9',values:{},time:'2026-12-20T10:00:00Z'}]}]),[])
 for(const l of ['VACA SOLTEIRA ENTOURADA (P.P 30/12/26)','VACAS PRENHAS 04.11.26','DESCARTE ENTOURADAS 04.11.26','VACAS ENTOURADAS 04.01.27','VACAS PARIDAS MES 11/26'])assert.deepEqual(touro([vaca('9',l)]),[],l)
 assert.deepEqual(so({1:'MACHO'}),[])
})
test('o quadro aparece por lote e some quando não há ninguém',()=>{
 ctx.X={h:{fazenda:F},animals:[vaca('1','ENTOURADAS 04.11.26 <b>'),vaca('2','ENTOURADAS 04.11.26 <b>')],sheets:[]}
 const h=run("touroPanel(comTouro(X.animals,[],'"+HOJE+"'))");assert.match(h,/Com touro, sem DG/);assert.match(h,/&lt;b> · 2/);assert.match(h,/04\/11\/2026 · 56 dias/);assert.equal(run('touroPanel([])'),'')
})
