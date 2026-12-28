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
ctx.base=JSON.parse(fs.readFileSync(process.argv[2]||'exemplo.json','utf8'))
run("central=true;inspected={h:{fazenda:base[1][0][0],criado:'2026-12-19'},animals:base[1]};herdDashboard()")
// A consulta usa os filtros próprios, combinados, sem trocar de fazenda.
el('animalSearch').value='';el('findSex').value='MACHO';run('searchHerd()')
assert.equal(run('inspected.matches.length'),ctx.base[1].filter(r=>r[1]==='MACHO').length)
el('findPurpose').value='Engorda';el('findChip').value='sim';run('searchHerd()')
assert.equal(run('inspected.matches.length'),2)
el('findRepro').value='Prenha';run('searchHerd()');assert.equal(run('inspected.matches.length'),0)
el('findSex').value='';el('findPurpose').value='';el('findChip').value='';el('findRepro').value='';
run("base[1][0][65]='Positivo';base[1][0][67]='';searchHerd()");el('findRepro').value='Prenha';run('searchHerd()')
assert.equal(run('inspected.matches.length'),1);assert.equal(run('inspected.matches[0][8]'),ctx.base[1][0][8])
run("base[1][0][65]='';base[1][0][67]=''");el('findRepro').value='';
console.log('OK · filtros combinados de consulta na Central')
