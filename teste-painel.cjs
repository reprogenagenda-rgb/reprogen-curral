const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{};for(let f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
for(const [v,c] of [['1 · Prenhe','prenhe'],['PRENHA','prenhe'],['0 · Vazia','vazia'],['VAZIA','vazia'],['0D · Vazia para descarte','descarte'],['VAZIA DESCARTE','descarte'],['SDG','pendente'],['','']])assert.equal(run('dgClass('+JSON.stringify(v)+')'),c,v)
// Fêmeas fictícias: A prenhe na 1ª rodada; B vazia na 1ª e prenhe na 3ª (2ª sem DG no cadastro);
// C vazia na 1ª e na 2ª; D prenhe em 2025/26 e parida; E IATF no Curral com touro e DG; F macho.
run(`const mk=(id,o)=>{const r=Array(72).fill(null);r[0]='A';r[1]='FÊMEA';r[8]=id;r[59]='CAR 1';for(const k in o)r[k]=o[k];return r}
fixture=[
 mk('A',{61:'06/11/2025',62:'PRENHE',64:'07/12/2025',65:'PRENHE',67:'07/12/2025'}),
 mk('B',{61:'26/01/2026',62:'VAZIA',64:'07/12/2025',65:'PRENHE',67:'26/02/2026'}),
 mk('C',{61:'16/12/2025',62:'VAZIA',64:'07/12/2025',65:'VAZIA',67:'16/01/2026'}),
 mk('D',{61:'06/11/2025',62:'PRENHE',64:'07/12/2025',65:'PRENHE',67:'07/12/2025',69:'20/08/2026'}),
 mk('E',{59:'CAR 2'}),
 Object.assign(mk('F',{}),{1:'MACHO'})]
packages=[{base:'e1',farm:'A',date:'2026-11-06',ops:['IATF'],records:[{id:'E',values:{Touro:'BOEING'},issues:[]},{id:'D',values:{Touro:'EMBATE'},issues:[]}]},
 {base:'e1',farm:'A',date:'2026-12-07',ops:['DG 30–60'],records:[{id:'E',values:{Resultado:'1 · Prenhe'},issues:[]},{id:'D',values:{Resultado:'0 · Vazia'},issues:[]}]},
 {base:'outra',farm:'B',date:'2026-12-07',ops:['DG 30–60'],records:[{id:'A',values:{Resultado:'0 · Vazia'},issues:[]}]}]
loadedSessions=true;inspected={h:{fazenda:'A',criado:'2026-12-19'},animals:fixture}`)
const m=f=>run('rpModel(inspected,'+JSON.stringify(f)+')')
let R=m({lot42:'',lot59:'',season:'2025/26'})
assert.equal(R.fem,4);assert.equal(R.count.prenhe,3);assert.equal(R.count.vazia,1);assert.equal(R.exposed,4)
assert.equal(R.services,7,'A1 + B3 (uma deduzida) + C2 + D1')
assert.equal(R.preg,3);assert.equal(R.inferred,1)
assert.equal(JSON.stringify(R.cum.map(c=>c.n)),'[2,0,1]')
assert.equal(R.bulls.length,0)
R=m({lot42:'',lot59:'',season:null})
assert.equal(R.season,'2026/27','estação mais recente por padrão')
assert.equal(R.fem,2);assert.equal(R.count.prenhe,1);assert.equal(R.count.vazia,1)
assert.equal(R.bulls.find(b=>b.name==='BOEING').ok,1);assert.equal(R.bulls.find(b=>b.name==='EMBATE').ok,0)
R=m({lot42:'',lot59:'',season:''})
assert.equal(R.fem,5,'macho fora');assert.equal(R.count.parida,0,'D voltou a ser coberta');assert.equal(R.count.prenhe,3);assert.equal(R.count.vazia,2)
R=m({lot42:'',lot59:'CAR 2',season:''})
assert.equal(R.fem,1);assert.equal(R.count.prenhe,1)
run("herdDashboard()")
assert.match(el('repro').innerHTML,/PAINEL REPRODUTIVO/)
assert.match(el('repro').innerHTML,/Concepção por touro/)
console.log('OK · painel reprodutivo: DG, estação, rodadas deduzidas, parida, touro e lote')
