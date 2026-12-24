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
assert.equal(run('inspected.filtered.length'),ctx.base[1].length)
el('animalSearch').value=process.argv[3]||ctx.base[1][0][8]
run('searchHerd()')
assert.equal(run('inspected.matches[0][8]'),el('animalSearch').value)
assert.match(el('animalFile').innerHTML,/Imprimir/)
const pts=run('historyFor(inspected.matches[0],[])')
console.log('Animais, pesos com data, GMD',ctx.base[1].length,pts.length,el('animalFile').innerHTML.match(/-?[0-9]+,[0-9]+ kg\/dia/)?.[0])
el('db1').value='FÊMEA';run('filterHerd()')
assert.equal(run('inspected.filtered.length'),ctx.base[1].filter(r=>r[1]==='FÊMEA').length)
assert.equal(run("dayStamp('31/02/2025')"),null)
assert.match(run("weightPerformance([{d:0,kg:100},{d:864000000,kg:105}])"),/0,500 kg/)
assert.doesNotMatch(run("weightPerformance([{d:0,kg:100},{d:864000000,kg:105,conflict:true}])"),/kg\/dia/)
run("packages=[{base:'a',farm:'outra',records:[{id:base[1][0][8],values:{Obs:'NÃO EXIBIR'}}]}];inspected.matches=base[1];animalReport(0,false)")
assert.doesNotMatch(el('animalFile').innerHTML,/NÃO EXIBIR/)
console.log('OK · busca, filtro, cálculo, pesos divergentes, isolamento por fazenda')
// WhatsApp: número sempre no mesmo formato, texto protegido e aviso de fazenda que ainda não grava.
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b)
same(['91 98888-7777','(91) 8888-7777','+55 91 98888-7777','55 98888-7777','98888-7777','91 3333-4444',''].map(v=>run('phoneKey('+JSON.stringify(v)+')')),['5591988887777','5591988887777','5591988887777','5555988887777','','',''])
run("team=[{numero:'5591988887777',nome:'Ana <b>',fazendas:['A','B'],pode:['Parto','Morte'],ativo:true},{numero:'5591977776666',nome:'Fora',fazendas:['A'],pode:['Parto'],ativo:false}];teamFree=['A'];teamEdit=null;waTab='people';drawTeam()")
const people=el('waBody').innerHTML
assert.match(people,/Ana &lt;b>/);assert.match(people,/\(91\) 98888-7777/);assert.match(people,/parto e morte/);assert.match(people,/Ainda não grava na B/);assert.doesNotMatch(people,/Fora/)
run("herdOptions=[{fazenda:'A'},{fazenda:'C'}];editTeam(0)")
same(run('teamFarms()'),['A','C','B']);assert.match(el('waBody').innerHTML,/readonly/)
console.log('OK · cadastro de quem lança pelo WhatsApp')
// Entradas: aviso com a contagem, texto protegido e o que ainda não foi confirmado separado do que já entrou.
const entry=(envio,situacao,o={})=>({envio,situacao,fazenda:'A',nome:'Zé <i>',origem:'texto',texto:'3083 morreu',resumo:'Causa: acidente\nData: 24/12/2026',evento:'Morte',animais:['3083'],confirmou:null,vista:false,criado:'2026-12-24T16:31:00Z',...o})
ctx.entries=[entry('1','aguarda',{origem:'audio'}),entry('2','duvida',{evento:null,animais:[],resumo:'Qual é o número?'}),entry('3','confirmada',{confirmou:'Zé'}),entry('4','confirmada',{vista:true})]
run("teamEdit=null;waItems=entries;waReady=true;deskPage='overview';paintWa()")
assert.match(el('waAlert').innerHTML,/3 entradas novas pelo WhatsApp/);assert.match(el('waAlert').innerHTML,/1 para confirmar · 1 não entendida/);assert.equal(el('waBadge').textContent,3)
run("deskPage='team';waTab='in';paintWa();drawWa()")
assert.equal(el('waAlert').innerHTML,'')
const box=el('waBody').innerHTML
assert.match(box,/Para confirmar <span>1</);assert.match(box,/Não entendidas <span>1</);assert.match(box,/Confirmadas agora <span>1</);assert.match(box,/Já recebidas <span>1</)
assert.match(box,/Ainda não entrou no rebanho/);assert.match(box,/<small>Áudio<\/small>/);assert.doesNotMatch(box,/Zé <i>/);assert.match(box,/Qual é o número\?/)
// Parto não aceito pelo tempo fisiológico: separado do que não foi entendido, com o motivo e o animal.
ctx.entries=[entry('5','duvida',{evento:'Parto',animais:['3088'],texto:'a 3088 pariu',resumo:'Pedido de edição: corrigir o parto de 14/09/2026 da 3088.\nA 3088 já pariu em 14/09/2026, 101 dias antes.'}),entry('2','duvida',{evento:null,animais:[],resumo:'Qual é o número?'})]
run('waItems=entries;drawWa()');const odd=el('waBody').innerHTML
assert.match(odd,/Precisam de edição <span>1</);assert.match(odd,/Não entendidas <span>1</);assert.match(odd,/Parto não aceito[\s\S]*Pedido de edição: corrigir o parto de 14\/09\/2026 da 3088/);assert.match(odd,/Corrija o cadastro ou fale com quem mandou/);assert.equal((odd.match(/Ver animal/g)||[]).length,1)
console.log('OK · aviso e entradas do WhatsApp')
