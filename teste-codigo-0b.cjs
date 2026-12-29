// 0B das planilhas: vazia que foi para o touro. É resultado Vazia, com destino Monta natural.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0]);ctx.window=ctx;ctx.scrollTo=()=>{}
for(const f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
for(const [v,r] of [['0B','vazia'],['0 B','vazia'],['0b','vazia'],['0','vazia'],['0 · Vazia','vazia'],['VAZIA','vazia'],['0D','descarte'],['0D · Vazia para descarte','descarte'],['1','prenhe'],['1 · Prenhe','prenhe'],['SDG','pendente'],['',''],['0BX','pendente']])assert.equal(run('dgClass('+JSON.stringify(v)+')'),r,v)
assert.equal(run("destinoDe({Resultado:'0B'})"),'Monta natural')
assert.equal(run("destinoDe({Resultado:'0D'})"),'Descarte')
assert.equal(run("destinoDe({Resultado:'0 · Vazia'})"),'')
assert.equal(run("destinoDe({Resultado:'0B','Destino da matriz':'Descarte'})"),'Descarte')
// A conta da estação: 0B entra nas vazias e não infla a concepção. A5 foi inseminada e ficou sem DG: continua na conta e vira pendência.
ctx.s=[['A1','1'],['A2','0'],['A3','0B'],['A4','0B'],['A5','']].map(([id,dg])=>({id,dg,date:'2026-09-26',bull:'ALFA',sheet:'IATF 26.09.26',raw:'LOTE 1',updated:'2026-11-18T12:00:00Z'}))
run("packages=[];globalThis.R=rpModel({animals:[],h:{fazenda:'Modelo'},sheets:s},{season:'2026/27',today:'2026-12-29'})")
assert.equal(run('R.all.ok.length+"/"+R.all.done.length'),'1/5')
assert.equal(run('R.wait.length+"/"+R.pending.length'),'0/1')
// Ficha da matriz: 0B é Vazia, e "SEM DG" no cadastro não vira aviso nem quebra o vínculo do DG novo.
const linha=(o={})=>Object.assign(Array(72).fill(null),{0:'Modelo',1:'FÊMEA',8:'A3',14:'Nelore'},o)
const t=(date,ops,z)=>({date,envio:date,end:date,base:'b',farm:'Modelo',ops,records:[{id:'A3',values:{},...z}]})
const ia=(importDG,date='2026-09-26')=>({...t(date,['IATF'],{importDG,values:{Touro:'Alfa'}}),base:'ficha'})
ctx.go=null
const go=(pool,row)=>{ctx.pool=pool;ctx.row=row;return run("resumoMatriz(row,pool,'2026-12-29')")}
assert.equal(go([ia('0B')],linha()).estado,'Vazia')
assert.equal(go([ia('0B')],linha({65:'0B',67:'03/11/2026'})).estado,'Vazia')
ctx.pool=[ia('0B')];ctx.row=linha({65:'0B',67:'03/11/2026'})
assert.equal(run("reproState(row,pool,'2026-12-29').status"),'Vazia')
const novo=go([ia('','2026-11-14'),t('2026-12-29',['DG 30–60'],{iaRef:'2026-11-14',values:{Resultado:'1 · Prenhe'}})],linha({65:'SEM DG',61:'14/11/2026'}))
assert.equal(novo.estado,'Prenha');assert.equal(novo.origem,'IA / IATF');assert.equal([...novo.avisos].length,0)
assert.ok([...go([ia('','2026-11-14')],linha({65:'PRENHA'})).avisos].includes('DG do cadastro sem data válida'))
console.log('Código 0B: vazia destinada ao touro, na conta e na ficha.')
