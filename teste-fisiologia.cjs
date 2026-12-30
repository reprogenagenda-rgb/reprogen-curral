// Lógica biológica: o que é impossível não grava; o que é estranho grava, avisa e fica para conferir. Rebanho inventado.
const base=require('node:fs').readFileSync('teste-consolidacao.cjs','utf8').split('\nfunction dg(a,')[0]
const {aparelho,plain,BASES,test,assert,randomUUID}=new Function('require',base+'\nreturn {aparelho,plain,BASES,test,assert,randomUUID}')(require)
const S=(date,op,values,o)=>({envio:randomUUID(),base:BASES['FAZENDA TESTE'],farm:'FAZENDA TESTE',date,end:date+'T12:00:00Z',start:date+'T10:00:00Z',team:'T',ops:[op],filters:{},records:[{id:'3087',rfid:null,issues:[],time:date+'T11:00:00Z',values,...o}]})
const D={Ciclicidade:'Cíclica',ECC:'3.00',Protocolo:'5'},I={Touro:'A',Inseminador:'I',Cio:'CIO',GnRH:'SIM'},P={'Sexo da cria':'Fêmea','Condição':'Viva'},A={'Fase estimada':'90 dias'},V={Resultado:'1 · Prenhe'}
const d0=d=>S(d,'D0',D),ia=d=>S(d,'IATF',I),pa=d=>S(d,'Parto',P),dg=(d,v,o)=>S(d,'DG 30–60',{Resultado:v},{iaRef:'',...o}),prenhaDe=(i,d)=>[i,dg(d,'1 · Prenhe',{iaRef:i.envio})]
const tela=a=>a.el('result').innerHTML,bezerra="r[10]='20/08/2026';r[13]='BEZERRA'"
test('Macho não entra em nenhum manejo de fêmea, por nenhum caminho',()=>{
 const m=aparelho(),ops=plain(m.run('femaleOps'));assert.equal(ops.length,8)
 for(const op of ops)for(const junto of [[],['Pesagem']]){
  const a=aparelho();a.abrir([op,...junto]);a.ler('T1');assert.match(tela(a),/Macho não /,op);assert.doesNotMatch(tela(a),/assim mesmo/);assert.match(tela(a),/É fêmea/)
  a.run("enter(find('T1'),{conferir:true,fora:true,volta:true,mae:true})");assert.match(tela(a),/Macho não /,op)
  // Mesmo com a ficha já aberta, a gravação recusa.
  a.run("(()=>{const r=rows[find('T1')],s=r[1];r[1]='FÊMEA';enter(find('T1'),{conferir:true});r[1]=s})()");a.salvar();assert.equal(a.run('sessions[0].records.length'),0,op)
 }
 for(const kind of ops.filter(k=>m.run('quickTypes').includes(k))){
  const a=aparelho();a.run("quickEvent(op.indexOf('"+kind+"'))");a.le();a.run("quickEventChoose(find('T1'))");assert.match(a.el('qeWarn').textContent,/Macho não /,kind);assert.equal(a.run('quickDraft.animal'),null)
 }
 // Manejo que serve para os dois continua aberto para o touro.
 for(const op of ['Pesagem','Vacina','Vermífugo','Desmama']){const a=aparelho();a.abrir([op]);a.ler('T1');assert.match(tela(a),/id="capture"/,op)}
})
const caso=(nome,ops,campos,hist,pendencia,muda)=>test(nome,()=>{
 const a=aparelho({history:hist||[]});if(muda)a.run("(()=>{const r=rows[find('3087')];"+muda+"})()")
 a.abrir(ops);a.ler('3087');assert.match(tela(a),/id="capture"/);a.campo(campos);a.salvar();assert.equal(a.run('sessions[0].records.length'),1,'não trava o manejo')
 const fisio=['intervalo entre D0 e IATF','inseminação repetida','manejo logo após o parto','prenhez cedo demais','parto de vaca vazia','parto antes do tempo','aborto sem prenhez','idade da fêmea'].map(x=>'Conferir '+x)
 assert.deepEqual(a.ultimo().issues.filter(x=>fisio.includes(x)),pendencia?['Conferir '+pendencia]:[])
})
const D0='intervalo entre D0 e IATF',LOGO='manejo logo após o parto',CEDO='prenhez cedo demais',VAZIA='parto de vaca vazia',ANTES='parto antes do tempo',AB='aborto sem prenhez',IDADE='idade da fêmea'
caso('IATF no dia do D0',['IATF'],I,[d0('2026-12-22')],D0)
caso('IATF 7 dias após o D0',['IATF'],I,[d0('2026-12-15')],D0)
caso('IATF 9 dias após o D0: certo',['IATF'],I,[d0('2026-12-13')])
caso('IATF 11 dias após o D0: certo',['IATF'],I,[d0('2026-12-11')])
caso('IATF 40 dias após o D0',['IATF'],I,[d0('2026-11-12')],D0)
caso('IATF 5 dias após outra',['IATF'],I,[ia('2026-12-17')],'inseminação repetida')
caso('IATF 24 dias após outra: certo',['IATF'],I,[ia('2026-11-28')])
caso('IATF 5 dias após o parto',['IATF'],I,[pa('2026-12-17')],LOGO)
caso('IATF 45 dias após o parto: certo',['IATF'],I,[pa('2026-11-07')])
caso('D0 5 dias após o parto',['D0'],D,[pa('2026-12-17')],LOGO)
caso('D0 35 dias após o parto: certo',['D0'],D,[pa('2026-11-17')])
caso('IATF em bezerra',['IATF'],I,[],IDADE,bezerra)
const meses=n=>"r[10]='"+new Date(Date.parse('2026-12-22')-n*30.44*864e5).toISOString().slice(0,10).split('-').reverse().join('/')+"';r[13]='BEZERRA'"
caso('IATF em novilha precoce de 9 meses: certo',['IATF'],I,[],null,meses(9))
caso('IATF em fêmea de 7 meses',['IATF'],I,[],IDADE,meses(7))
caso('D0 em novilha precoce de 9 meses: certo',['D0'],D,[],null,meses(9))
caso('DG em novilha precoce de 10 meses: certo',['DG 30–60'],V,[],null,meses(10))
caso('Aborto em bezerra',['Aborto'],A,[],IDADE,bezerra)
caso('Prenhe 10 dias após a IATF',['DG 30–60'],V,[ia('2026-12-12')],CEDO)
caso('Vazia 10 dias após a IATF não é prenhez',['DG 30–60'],{Resultado:'0 · Vazia','Ciclicidade DG':'SIM'},[ia('2026-12-12')])
caso('Prenhe 30 dias após a IATF: certo',['DG 30–60'],V,[ia('2026-11-22')])
caso('Prenhe 5 dias após o parto',['DG 30–60'],V,[pa('2026-12-17')],CEDO)
caso('Parto de vaca vazia há 30 dias',['Parto'],P,[dg('2026-11-22','0 · Vazia')],VAZIA)
caso('Parto 100 dias após a IATF que emprenhou',['Parto'],P,prenhaDe(ia('2026-09-13'),'2026-10-20'),ANTES)
caso('Parto 290 dias após a IATF: certo',['Parto'],P,prenhaDe(ia('2026-03-07'),'2026-04-10'))
caso('Parto de prenha de monta natural não usa a data da IATF',['Parto'],P,[ia('2026-09-13'),dg('2026-10-20','1 · Prenhe',{iaRef:'natural'})])
caso('Aborto de vaca vazia',['Aborto'],A,[dg('2026-12-12','0 · Vazia')],AB)
caso('Aborto 10 dias após a IATF',['Aborto'],A,[ia('2026-12-12')],AB)
caso('Aborto de prenha: certo',['Aborto'],A,prenhaDe(ia('2026-09-13'),'2026-10-20'))
caso('Aborto de vaca sem histórico: certo',['Aborto'],A,[])
test('Prenhez cedo demais também aparece na tela, antes de confirmar, e no lançamento rápido',()=>{
 const a=aparelho({history:[ia('2026-12-12')]});a.abrir(['DG 30–60']);a.ler('3087');assert.match(a.run('ask.prenhezCedo'),/Inseminada há 10 dias/)
 const b=aparelho({history:[ia('2026-12-12')]});b.run("quickEvent(op.indexOf('Aborto'))");b.le();b.run("quickEventChoose(find('3087'))");b.le();b.el('qeDate').value='2026-12-22';b.el('qeSave').disabled=false;b.run('quickEventSave()');assert.deepEqual(plain(b.run('sessions[0].records[0].issues')).filter(x=>x.startsWith('Conferir')),['Conferir aborto sem prenhez'])
})
test('Planilha importada na Central: macho não entra e fêmea com menos de 8 meses aparece',()=>{
 const a=aparelho();a.run("rows[find('3088')][10]='28/05/2026'")
 const m="({plan,animals:rows})",l=JSON.stringify([['T1'],['3088'],['3087'],['T1','']].map(([id,bull='A'])=>({id,bull,date:'2026-11-14',sheet:'IATF 14.11.26',sourceRow:9})))
 const x=plain(a.run('(()=>{const x=fichasFisiologia('+m+','+l+');return [x.macho.map(y=>y.e.id),x.nova.map(y=>y.e.id+y.meses)]})()'))
 assert.deepEqual(x,[['T1'],['30885']]);assert.match(a.run('fichasFora('+m+','+l+')'),/Macho no cadastro: não entra/);assert.equal(a.run('fichasFora('+m+",[{id:'3087',bull:'A',date:'2026-11-14'}])"),'')
})
