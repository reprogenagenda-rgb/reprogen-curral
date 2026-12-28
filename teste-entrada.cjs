const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const [json,code]=html.split('application/json">')[1].split('</script><script>')
const nodes={},el=id=>nodes[id]??={value:'',textContent:'',innerHTML:'',firstChild:{},setAttribute(){},focus(){}}
el('db').textContent=json
let writes=0,saved
const ctx=vm.createContext({toolsBar:()=>'',sendPending:()=>{},activeBase:null,crypto:require('node:crypto'),document:{getElementById:el},window:{scrollTo(){}},confirm(){return true},localStorage:{getItem(k){if(k.includes('sessoes'))return saved},setItem(k,v){writes++;saved=v}}})
const run=s=>vm.runInContext(s,ctx)
Object.defineProperty(ctx,"top",{value:ctx,configurable:false})
run(code.split('</script>')[0]+';home()')
assert.match(el('app').innerHTML,/Consultar animal/);assert.equal(run('rows.length'),8)
function consult(){
const before=writes;run('readOnly()')
el('q').value='A001';run('search()');assert.match(el('result').innerHTML,/Pasto A/);assert.doesNotMatch(el('result').innerHTML,/capture|saveRow|Salvar/);assert(run('rows.every((r,j)=>lookup[key(r[8])]===j&&(!r[4]||lookup[key(r[4])]===j))'))
el('q').value=run('rows.find(r=>r[4])[4]');run('search()');assert.equal(run('rows[active][4]'),el('q').value)
run('saveRow()');assert.equal(before,writes)
}
consult();run('home();setup();toggle(2);toggle(4);toggle(5)');el('date').value='2026-12-18';el('team').value='Equipe A';run('start()');el('q').value='A001';run('search()');el('v0').value='';el('iaRef').value='natural';el('v2').value='440';el('v3').value='3';run('saveRow()')
assert.equal(run('sessions[0].records[0].values.Resultado'),'SDG')
assert.equal(run('pending(sessions[0]).length'),1);run('home()');consult();run('home();work()');el('q').value='A001';run('search()');assert.match(el('brNotes').innerHTML,/Já passou/);el('v0').value='1 · Prenhe';el('iaRef').value='natural';el('gestAge').value='90';el('gestUnit').value='dias';el('gestDuration').value='290';run('saveRow()');assert.equal(run('sessions[0].records.length'),1);assert.equal(run('pending(sessions[0]).length'),0);assert.equal(run("sessions[0].records[0].values['Idade gestacional']"),'90');run('summary(0);finish();home()');assert(run('sessions[0].end'));console.log('OK · consulta sem gravação, RFID, três manejos, SDG, pendência, retomada, duplicidade, encerramento')
run('home();setup();toggle(1)');el('team').value='Teste';run('start()');assert.match(el('app').innerHTML,/Como vai identificar/);run('beginWork()');assert.match(el('app').innerHTML,/brBig/);el('q').value='A001';run('search()')
assert.match(el('result').innerHTML,/brCard" open><summary>.*Touro, inseminador e partida/)
el('v0').value='Touro A';el('v1').value='Equipe B';el('v2').value='001';run('saveRow()');assert.equal(run('sessions[0].records.length'),0);el('reproReason').value='Novo DG confirmou vazia';el('reproTeam').value='Teste';el('reproConfirmed').checked=true;run('saveRow()');assert.equal(run('sessions[0].records.length'),1);assert(run("sessions[0].records[0].issues.includes('Retificação reprodutiva a revisar')"));run('openRow(1)')
assert.match(el('result').innerHTML,/brCard"><summary>.*Touro A · Equipe B · 001/)
assert.match(el('result').innerHTML,/value="001"/)
console.log('OK · grupo recolhido conserva touro, equipe e partida')
