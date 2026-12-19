const vm=require('vm'),assert=require('assert'),src=require('fs').readFileSync(__dirname+'/dist/campo.js','utf8')
let val,el={},node=id=>el[id]??={value:'',classList:{toggle(){}},close(){},focus(){},querySelector(){return {}},showModal(){},firstChild:{}}
const ctx=()=>vm.createContext({structuredClone,document:{getElementById:node},window:{scrollTo(){}},localStorage:{getItem(){return val},setItem(k,v){val=v}},setTimeout(){},clearTimeout(){}})
let c=ctx(),run=s=>vm.runInContext(s,c);run(src);assert.match(el.nav.innerHTML,/Lotes/)
function submit(name,ids,idx=-1,type='Matrizes'){run('lotForm('+idx+')');for(const [k,v] of Object.entries({groupName:name,breed:'Nelore',cat:'Novilha',type,ids}))node(k).value=v;run('submitGroup('+idx+')')}
submit('Norte','0001 0001');assert(!val);submit('Norte','0001 0248');assert(!val)
submit('Norte','0001\n0002,0003;0004');assert.equal(run('animals().length'),4);assert.equal(el.tag.value,'0001');assert(!el.profile.innerHTML.includes('08/12'))
let back=val;submit(' norte ','12');assert.equal(val,back)
submit('','0050',3);assert.equal(run('animals().length'),5)
c=ctx();run(src);assert.equal(run('animals().length'),5);run('setup()');assert(el.modal.innerHTML.includes('Norte'))
submit('Vazio','');assert.equal(run('animals().length'),0)
submit('Bezerros','0012',-1,'Cria');assert.equal(run('mode'),'Desmama');run("change('Pesagem')");assert.equal(el.tag.value,'0012');run("change('IATF')");assert.equal(el.tag.value,'0248');console.log('OK')
submit('Sul','a001 001B rp-03 AB 0033')
assert.equal(run('animals().map(a=>a.id).join(",")'),'A001,001B,RP-03,AB,0033')
const saved=val
for(const pair of ['b201 B201','0022 A001','123456789012345','A#4','-']){submit('Teste',pair);assert.equal(val,saved)}
function scan(id){el.tag.value=id;run('identify()')}
scan('rp-03');assert.equal(run('current().id'),'RP-03')
scan('0248');assert.match(el.profile.innerHTML,/Matrizes 01/);assert(!el.profile.innerHTML.includes('quickAdd'))
scan('z002');assert.match(el.profile.innerHTML,/quickAdd/);run('quickAdd()');assert.equal(el.ids.value,'Z002')
node('breed').value='Nelore';node('cat').value='Novilha';run('submitGroup(activeIndex())');assert.equal(run('current().id'),'Z002')
run("change('Parto')");scan('a001');run("answer.sex='Macho'");node('kg').value='30';node('baby').value='rp-03';run('save()');assert.match(el.msg.textContent,/já pertence/)
el.baby.value='bz-001';run('save()');assert.equal(run('data.added.at(-1).mother'),'A001')
c=ctx();run(src);run("change('Desmama')");scan('bz-001');assert.equal(run('current().id'),'BZ-001')
assert.match(el.profile.innerHTML,/Mãe A001/)
console.log('OK • alfanuméricos, duplicidade, ficha, cadastro direto, cria e recarga')
