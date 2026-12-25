// Passa um caso do parto pelo Curral montado e pelo servidor do WhatsApp, cada um com o código de verdade dele.
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto')
const FAZ='FAZENDA MODELO',hora=d=>d+'T12:00:00.000Z'
const linha=([id,f={}])=>{const r=Array(72).fill(null);r[0]=FAZ;r[1]=/^c/.test(id)?'MACHO':'FÊMEA';r[8]=id;r[10]=f.nasc??null;r[28]=f.mae??null;r[69]=f.ultimo??null;return r}
// Mesmo pacote para os dois lados: o que a nuvem guarda.
function pacote(c){
 let n=0;const ident=(m,x)=>({uid:'u'+n,tipo:'',time:m.time,date:m.time.slice(0,10),team:'T',motivo:'Cadastro corrigido',...x})
 const sessoes=c.manejos.map(m=>{n++
  const base={envio:'e'+n,base:'b1',farm:FAZ,date:(m.date||m.time.slice(0,10)),start:m.time||hora(m.date),end:m.time||hora(m.date),ops:[m.op||'Cadastro'],ident:[],records:[]}
  if(m.op)base.records=[{id:m.id,rfid:null,time:m.time||hora(m.date),values:m.values||{},issues:[]}]
  else if(m.corrige)base.ident=[ident(m,{tipo:'dados',antes:{id:m.corrige,rfid:null},depois:{id:m.corrige,rfid:null},campos:m.campos})]
  else if(m.troca)base.ident=[ident(m,{tipo:'numero',motivo:'Brinco trocado',antes:{id:m.troca,rfid:null},depois:{id:m.para,rfid:null}})]
  else base.ident=[ident(m,{tipo:'novo',motivo:'Animal novo',antes:null,depois:{id:m.nova,rfid:null},ficha:linha([m.nova,m.ficha])})]
  return base})
 return {linhas:c.rebanho.map(linha),sessoes}
}
function curral(dir=__dirname){
 const html=fs.readFileSync(path.join(dir,'dist/index.html'),'utf8'),[json,code]=html.split('application/json">')[1].split('</script><script>')
 const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:'',focus(){},setAttribute(){},firstChild:{}},storage=new Map()
 el('db').textContent=json
 const ctx=vm.createContext({crypto,setTimeout:()=>0,clearTimeout(){},document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}}),run=s=>vm.runInContext(s,ctx)
 run(code.split('</script>')[0]);ctx.window=ctx;ctx.scrollTo=()=>{}
 for(const f of ['config','nuvem'])run(fs.readFileSync(path.join(dir,'dist/'+f+'.js'),'utf8'))
 ctx.confirm=()=>true;ctx.alert=m=>{throw Error(m)}
 let n=0
 return c=>{
  const p=pacote(c);ctx.linhas=p.linhas;ctx.longe=p.sessoes
  run("central=false;profile={user:{id:'u',email:'t@t'}};storeKey='regra"+(++n)+"';sendPending=async()=>{};sessions=[];undoData=null;linking='';renaming='';farmHistory=[];activate({envio:'b1',dados:[cols,linhas]});farmHistory=longe;rebuild();setup();toggle(op.indexOf('Parto'))")
  el('date').value=c.data;el('team').value='T';run('start()');el('prLot').value='';run('beginWork()')
  el('result').innerHTML='';el('q').value=c.mae;run('search()')
  const h=el('result').innerHTML
  if(/Parto não aceito/.test(h))return /<h2[^>]*>(Tem só|Tem menos)/.test(h)?'idade':'parto '+h.match(/<h2[^>]*>(?:Pariu há|Tem parto) (\d+) dias/)[1]
  if(/brAlert/.test(h))return 'outro aviso: '+h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,80)
  return run('ask?.id')||run('ask&&ask.j>=0')?'aceita':'não abriu'
 }
}
async function servidor(dir){
 const mod=f=>import(require('url').pathToFileURL(path.join(dir,f)).href),{montar}=await mod('gravar.js'),{foraDoTempo}=await mod('conferir.js')
 return c=>{
  const p=pacote(c),reb=montar({linhas:structuredClone(p.linhas),sessoes:p.sessoes.map(s=>({envio:s.envio,criado:s.end,dados:structuredClone(s)}))})
  const f=foraDoTempo({evento:'Parto',animais:[c.mae],data:c.data,dados:{},hoje:c.data},reb)
  return !f?'aceita':/tem só|menos de/.test(f.motivo)&&/Não dá tempo de ter parido/.test(f.motivo)?'idade':'parto '+f.motivo.match(/, (\d+) dias? (?:antes|depois)/)[1]
 }
}
const certo=(deu,resposta)=>deu===resposta||resposta==='parto'&&deu.startsWith('parto ')
// Passa a lista e as fazendas sorteadas por um lado. Para no primeiro erro, com o caso inteiro para repetir.
function passar(nome,lado,sorteios=3000){
 const casos=require('./casos-parto.cjs'),erros=[]
 for(const c of [...casos,...Array.from({length:sorteios},(_,k)=>casos.sortear((k+1)*2654435761))]){
  let deu;try{deu=lado(c)}catch(e){deu='erro: '+e.message}
  if(!certo(deu,c.resposta))erros.push({...c,deu})
 }
 if(erros.length){
  erros.sort((a,b)=>JSON.stringify(a).length-JSON.stringify(b).length)
  const e=erros[0];throw Error(nome+': '+erros.length+' casos com resposta diferente. O mais simples: '+e.nome+'. Certo: '+e.resposta+'. Deu: '+e.deu+'.\nmãe '+e.mae+' · parto em '+e.data+'\nrebanho '+JSON.stringify(e.rebanho)+'\nmanejos '+JSON.stringify(e.manejos))
 }
 return casos.length+' casos e '+sorteios+' fazendas sorteadas'
}
module.exports={pacote,curral,servidor,passar}
