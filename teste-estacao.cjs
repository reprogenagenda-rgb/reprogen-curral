// Estação por fazenda e DG repetido no mesmo dia. Tudo inventado: nenhuma fazenda, brinco ou touro real.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{test}=require('node:test')
const [json,code]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''},st=new Map();el('db').textContent=json
const ctx=vm.createContext({console,crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,setTimeout,clearTimeout,setInterval(){},localStorage:{getItem:k=>st.has(k)?st.get(k):null,setItem:(k,v)=>st.set(k,v),removeItem:k=>st.delete(k)}})
const run=s=>vm.runInContext(s,ctx),plain=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));run(code.split('</script>')[0]);ctx.window=ctx;ctx.scrollTo=()=>{};for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
const F='FAZENDA TESTE',B='FAZENDA TESTE B',HOJE='2026-12-30'
const vaca=(id,o={})=>Object.assign(Array(72).fill(null),{0:F,1:'FÊMEA',8:id,14:'NELORE'},o)
const ficha=(id,date,dg,bull='TOURO TESTE 1')=>({id,date,dg,bull,raw:'PARIDAS',updated:'2026-12-01T00:00:00Z'})
const periodo=(de,ate,end='2026-12-30T10:00:00Z',farm=F,o={})=>({farm,base:'b',envio:'cfg'+end,ops:['Cadastro'],records:[],ident:[],date:end.slice(0,10),end,estacao:{de,ate,...o}})
const J=periodo('2026-06-01','2027-03-31')
const modelo=(fichas,recebidas=[],filtro={})=>{ctx.X={h:{fazenda:F,envio:'e'},animals:[...new Set(fichas.map(x=>x.id))].map(x=>vaca(x)),sheets:fichas};ctx.R=recebidas;ctx.Q={today:HOJE,...filtro};run('received=R;packages=R;inspected=null');return plain(run('(()=>{const M=rpModel(X,Q);return {estacoes:M.seasons,atual:M.season,ids:M.a.map(e=>e.id+" "+e.date),ok:M.all.ok.length,n:M.all.done.length}})()'))}
const nome=(d,r=[])=>{ctx.D=Date.parse(d);ctx.R=r;return run("received=R;estacaoDe(D,estacoesDe('"+F+"'))")}

test('o período da fazenda decide a estação; sem período, vai de julho a junho',()=>{
 for(const [d,r] of [['2026-06-30','2025/26'],['2026-07-01','2026/27'],['2027-06-30','2026/27']])assert.equal(nome(d),r,d)
 for(const [d,r] of [['2026-01-31','2025/26'],['2026-05-31','2025/26'],['2026-06-01','2026/27'],['2027-03-31','2026/27'],['2027-04-01','Fora do período'],['2027-07-01','2027/28']])assert.equal(nome(d,[J]),r,d)
 const curta=periodo('2026-08-01','2026-11-30');assert.equal(nome('2026-08-01',[curta]),'2026');assert.equal(nome('2026-07-31',[periodo('2026-08-01','2027-01-31')]),'Fora do período')
 assert.equal(run('estacaoDe(null)'),'');assert.equal(run('estacaoDe(NaN)'),'')
})
const S=[ficha('1','2026-01-31','1'),ficha('2','2026-05-31','1'),ficha('3','2026-06-05','1'),ficha('4','2026-07-25','0')]
test('só conta a inseminação dentro do período da fazenda',()=>{
 let R=modelo(S);assert.deepEqual([R.atual,R.ids,R.ok,R.n],['2026/27',['4 2026-07-25'],0,1])
 R=modelo(S,[J]);assert.deepEqual([R.atual,R.ids,R.ok,R.n,R.estacoes],['2026/27',['3 2026-06-05','4 2026-07-25'],1,2,['2026/27','2025/26']])
 R=modelo(S,[J],{season:'2025/26'});assert.deepEqual(R.ids,['1 2026-01-31','2 2026-05-31'])
})
test('fora do período não some, não entra na conta e nunca abre sozinho',()=>{
 const p=[periodo('2026-07-20','2026-12-20',undefined,F)],a=[...S,ficha('5','2026-12-28','1')]
 assert.deepEqual(modelo(a,p).estacoes,['2026/27','2026','2025/26'].filter(x=>x!=='x'))
 const R=modelo([ficha('3','2026-07-05','1'),ficha('4','2026-07-25','0')],[periodo('2026-07-20','2027-03-31')]);assert.deepEqual([R.atual,R.ids,R.estacoes],['2026/27',['4 2026-07-25'],['2026/27','Fora do período']])
 assert.match(run('foraEstacao(rpModel(X,Q))'),/1 inseminação fora do período da estação/);modelo(S,[J]);assert.equal(run('foraEstacao(rpModel(X,Q))'),'')
})
test('vale a última gravação da própria fazenda, com volta ao padrão, e data estranha é ignorada',()=>{
 const lista=a=>{ctx.R=a;run('received=R');return plain(run("estacoesDe('"+F+"').map(p=>p.nome+' '+p.de+' '+p.ate)"))},T='2026-12-30T11:00:00Z'
 assert.deepEqual(lista([J,periodo('2026-08-01','2027-02-28',T)]),['2026/27 2026-08-01 2027-02-28']);assert.deepEqual(lista([periodo('2026-08-01','2027-02-28',T),J]),['2026/27 2026-08-01 2027-02-28'])
 assert.deepEqual(lista([J,periodo('2025-07-10','2026-04-30',T)]),['2025/26 2025-07-10 2026-04-30','2026/27 2026-06-01 2027-03-31']);assert.deepEqual(lista([J,periodo('2026-08-01','2027-02-28',T,B)]),['2026/27 2026-06-01 2027-03-31'])
 assert.deepEqual(lista([J,{...periodo('','',T),estacao:{nome:'2026/27',remover:true}}]),[])
 for(const [a,b] of [['2027-03-31','2026-06-01'],['2026-06-01','2026-06-01'],['2026-06-01','2028-01-01'],['01/06/2026','31/03/2027'],['2026-02-30','2026-08-01'],['',''],[null,6]])assert.deepEqual(lista([periodo(a,b)]),[],a+' '+b)
 assert.deepEqual(lista([{...J,end:''}]),[],'sessão sem encerrar não vale')
})
test('a mesma fêmea recomeça na 1ª IATF em cada estação, e o que está fora da conta segue o mesmo período',()=>{
 const a=[ficha('1','2026-06-05','0'),ficha('1','2026-07-25','1'),ficha('9','2026-06-05','DESCARTE','')]
 modelo(a);assert.equal(run('rpModel(X,Q).first.ok.length'),1);assert.equal(run("semInseminacao(X,'2026/27').length"),0)
 modelo(a,[J]);assert.equal(run('rpModel(X,Q).first.ok.length'),0);assert.equal(run("semInseminacao(X,'2026/27').length"),1)
})
test('gravar o período: datas trocadas, estação cruzada, repetido, sem internet e volta ao padrão',async()=>{
 const envios=[];ctx.envia=async(q,b)=>{envios.push(b)};run("cloud=envia;received=[];deskData=async()=>{};syncIdentity=()=>{};reproPanel=()=>{};renderFarmBoard=()=>{};herdOptions=[{fazenda:'"+B+"',envio:'b2'}];inspected={h:{fazenda:'"+F+"',envio:'e'},animals:[]};central=true")
 const poe=async(de,ate,k='V',r='')=>{el('estacaoDe'+k).value=de;el('estacaoAte'+k).value=ate;await run("salvarEstacao('"+k+"'"+r+")");return el('estacaoMsg'+k).textContent}
 assert.match(await poe('2027-03-31','2026-06-01'),/Confira as datas/);assert.match(await poe('',''),/Confira as datas/);assert.equal(envios.length,0)
 assert.match(await poe('2026-06-01','2027-03-31'),/Gravado. Estação 2026\/27, de 01\/06\/2026 a 31\/03\/2027/);const d=envios[0].dados
 assert.deepEqual([envios[0].tipo,envios[0].fazenda,d.ops.join(),d.records.length,d.ident.length,plain(d.estacao),d.farm,d.base,!!d.end],['sessao',F,'Cadastro',0,0,{de:'2026-06-01',ate:'2027-03-31'},F,'e',true])
 assert.match(await poe('2026-06-01','2027-03-31'),/já está gravado/);assert.match(await poe('2025-07-01','2026-06-15'),/cruza com a estação 2026\/27/);assert.equal(envios.length,1)
 assert.match(await poe('2026-08-01','2027-01-31','0'),/Gravado/);assert.deepEqual([envios[1].fazenda,envios[1].dados.base],[B,'b2']);assert.equal(run("estacoesDe('"+F+"')[0].de"),'2026-06-01')
 ctx.envia=async()=>{throw Error()};run('cloud=envia');assert.match(await poe('2026-07-01','2027-03-31'),/Não foi gravado/);assert.equal(run("estacoesDe('"+F+"')[0].de"),'2026-06-01');assert.equal(run('gravandoEstacao'),false)
 ctx.envia=async(q,b)=>{envios.push(b)};run('cloud=envia');assert.match(await poe('2026-06-01','2027-03-31','V',',true'),/Voltou ao padrão/);assert.equal(run("estacoesDe('"+F+"').length"),0);assert.match(run("estacaoPanel('"+F+"','V','2026/27')"),/01\/07\/2026 a 30\/06\/2027 · padrão/)
})
const estado=(...dgs)=>{ctx.L=vaca('1');ctx.P=[{farm:F,envio:'ficha:2026-11-14',base:'ficha',end:'2026-11-14',date:'2026-11-14',ops:['IATF'],records:[{id:'1',importDG:'',values:{Touro:'T'}}]},...dgs.map(([r,h,ref='ficha:2026-11-14',o={}],i)=>({farm:F,envio:'d'+i,base:'b',end:'x',date:'2026-12-29',ops:['DG 30–60'],records:[{id:'1',iaRef:ref,time:'2026-12-29T'+h+':00:00Z',values:{Resultado:r,...o}}]}))];const m=run("resumoMatriz(L,P,'2026-12-30',false,[])");return [m.estado,[...m.avisos].join()]}
test('DG igual lançado duas vezes no dia conta um, e SDG cede para o resultado',()=>{
 assert.deepEqual(estado(['1 · Prenhe','15'],['1 · Prenhe','23']),['Prenha','']);assert.equal(estado(['0 · Vazia','15'],['0 · Vazia','23'])[0],'Vazia')
 assert.deepEqual(estado(['SDG','15'],['1 · Prenhe','23']),['Prenha','']);assert.deepEqual(estado(['1 · Prenhe','15'],['SDG','23']),['Prenha','']);assert.equal(estado(['SDG','15'],['SDG','23'])[0],'Aguardando DG')
 assert.match(estado(['1 · Prenhe','15'],['0 · Vazia','23'])[1],/Mais de um diagnóstico/,'resultados diferentes');assert.match(estado(['1 · Prenhe','15'],['1 · Prenhe','23','natural'])[1],/Mais de um diagnóstico/,'origens diferentes')
})
