const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={setAttribute(){},value:'',textContent:'',innerHTML:''}
el('db').textContent=json
const storage=new Map()
const ctx=vm.createContext({crypto:require('node:crypto'),document:{getElementById:el,body:{classList:{toggle(){}}},querySelector:el},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:true},addEventListener(){},AbortSignal,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
const run=s=>vm.runInContext(s,ctx)
run(code.split('</script>')[0])
ctx.window=ctx;ctx.scrollTo=()=>{};for(let f of ['config','nuvem'])run(fs.readFileSync('dist/'+f+'.js','utf8'))
// As filas de outras propriedades, demonstração e sessões abertas não entram no cartão.
run(`central=true;profile={user:{id:'demo'}};storeKey='rp.curral.demo'
herdOptions=[{fazenda:'A',envio:'a',animais:10},{fazenda:'B',envio:'b',animais:8}]
const sessionDemo={farm:'A',base:'a',envio:'1',end:true,ops:['Morte'],records:[{}]}
localStorage.setItem(storeKey,JSON.stringify([sessionDemo,{...sessionDemo,envio:'2',end:false},
 {...sessionDemo,envio:'3',base:''},{...sessionDemo,envio:'4',base:'c',farm:'C'},
 {...sessionDemo,envio:'5',base:'b',farm:'B'},{...sessionDemo,envio:'6',records:[]}]))
localStorage.setItem(storeKey+'5','1')`)
const before=[...storage]
assert.equal(run('typeof farmCards'),'function','Falta a visão multifazendas da Central')
const summary=()=>JSON.parse(run('JSON.stringify(farmCards())'))
assert.deepEqual(summary().map(x=>[x.pending,x.done]),[[1,null],[0,null]])
run(`received=[sessionDemo,sessionDemo,{...sessionDemo,envio:'20',correction:{}},
 {...sessionDemo,envio:'21',ops:[registryOp]},{...sessionDemo,envio:'22',base:''}];loadedSessions=true`)
assert.deepEqual(summary().map(x=>[x.pending,x.done,x.receipt]),[[1,1,1],[0,0,0]])
assert.deepEqual([...storage],before)
run("profile={user:{id:'outra'}};storeKey='rp.curral.outra';received=[];loadedSessions=false")
assert.equal(summary()[0].pending,0)
console.log('OK · cartões, troca de conta, deduplicação, recibo pendente e fila preservada')
run(`profile={user:{id:'demo'}};storeKey='rp.curral.demo'
localStorage.setItem(refusalKey(sessionDemo),'403')
farmBoard={owner:userId(),online:true,only:false,cached:new Set()}
renderFarmBoard(true)`)
assert.equal(summary()[0].refused,1)
assert.match(el('herds').innerHTML,/Recusados pela nuvem/)
assert.match(el('herds').innerHTML,/0 a enviar/)
assert.doesNotMatch(el('herds').innerHTML,/<h2>B<\/h2>/)
run(`loadedSessions=true;received=[sessionDemo];renderFarmBoard(true)`)
assert.match(el('herds').innerHTML,/Recebidos sem confirmação local/)
assert.doesNotMatch(el('herds').innerHTML,/Recusados pela nuvem/)
assert.equal(storage.get('rp.curral.demo'),before[0][1])
