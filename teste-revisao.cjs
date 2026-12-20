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
ctx.confirm=()=>true
ctx.session={user:{id:'demo',email:'mock@example.org'}}
run('central=true;profile=session;storeKey="demo";waiting=[]')
run(`const fixture=[0,1,2].map(i=>{const r=Array(72).fill(null);r[0]='A';r[8]=String(i+1);r[59]='L';return r})
fixture[0][48]='01/01/2026';fixture[0][49]=300
fixture[1][48]='01/01/2026';fixture[1][49]=400
fixture[2][50]='11/01/2026';fixture[2][51]=550
packages=[{base:'a',farm:'A',date:'2026-01-11',ops:['Pesagem'],team:'Teste',start:'08:00',end:'09:00',records:[{issues:[],id:'1',values:{'Peso (kg)':310}}]}]
inspected={animals:fixture,h:{fazenda:'A'}};herdDashboard()`)
assert.equal(run('inspected.lot[0].kg'),350)
assert.equal(run('inspected.lot[1].kg'),430)
assert.equal(run('comparison(...inspected.lot).gmd'),1)
assert.equal(run('comparison(...inspected.lot).n'),1)
run('plotPick(true,1)')
assert.match(el('lotPlot').innerHTML,/1,000 kg/)
run('startReview([cols,[fixture[0],fixture[0].slice(),fixture[2]]])')
assert.equal(run('problems(herdReview).size'),2)
assert.doesNotMatch(el('review').innerHTML,/Confirmar importação/)
run('omitRow(1)')
assert.equal(run('problems(herdReview).size'),0)
assert.match(el('review').innerHTML,/Confirmar importação/)
run('herdReview.animals[2][4]="1"')
assert.equal(run('problems(herdReview).size'),2)
run('herdReview.animals[2][4]=null;herdReview.animals[2][48]="11/01/2026";herdReview.animals[2][49]=535')
assert.equal(run('problems(herdReview).size'),1)
console.log('OK · lote pareado, Curral, brinco, RFID, pesos conflitantes e bloqueio')
if(process.argv[2]){
 ctx.packet=JSON.parse(fs.readFileSync(process.argv[2]))
 run('startReview(packet);cloud=()=>{throw Error("bloqueado")}')
 assert.equal(run('outstanding(herdReview).length'),14)
 assert.doesNotMatch(el('review').innerHTML,/Confirmar importação/)
 run('decide(0,1);decide(1,1);decide(2,1);decide(3,0);decide(4,1);for(let i=5;i<14;i++)decide(i,0)')
 assert.equal(run('problems(herdReview).size'),0)
 assert.equal(run('outstanding(herdReview).length'),0)
 assert.equal(run('herdReview.animals.filter((r,i)=>!herdReview.removed.includes(i)&&r[61]==="13/11/2026").length'),134)
 assert.match(el('review').innerHTML,/Confirmar importação de 629/)
 console.log('OK · simulação sem envio')
}
