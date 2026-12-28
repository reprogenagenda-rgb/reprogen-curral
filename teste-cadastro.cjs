const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{test}=require('node:test'),{randomUUID}=require('node:crypto')
const [animals,script]=fs.readFileSync('dist/index.html','utf8').split('application/json">')[1].split('</script><script>')
const cloud=['config','nuvem'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8'))
const herdID='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',slot='rp.curral.conta-modelo'
const types=['Morte','Venda','Pesagem','Desmama','Vacina','Vermífugo','Aborto','ECC']
function application(storage=new Map()){
 const nodes=new Map(),prompts=[],el=id=>{if(!nodes.has(id))nodes.set(id,{value:'',innerHTML:'',textContent:'',disabled:false,dataset:{},firstChild:{},setAttribute(){},focus(){},select(){},querySelectorAll(){return []}});return nodes.get(id)}
 el('db').textContent=animals
 const c=vm.createContext({crypto:{randomUUID},AbortSignal,URL,Blob,console,setTimeout,clearTimeout,setInterval,clearInterval,document:{getElementById:el,querySelector:s=>s==='.brand small'?el(s):null,body:{classList:{toggle(){}}}},window:{scrollTo(){}},location:{pathname:'/'},navigator:{onLine:false},addEventListener(){},confirm:m=>(prompts.push(m),true),alert(){},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)}})
 const run=s=>vm.runInContext(s,c)
 run(script.split('</script>')[0]);c.window=c;c.scrollTo=()=>{};cloud.forEach(run)
 storage.set('rp.auth.1',JSON.stringify({user:{id:'conta-modelo'},access_token:'simulado',expires_at:9999999999}))
 run("profile=JSON.parse(localStorage.getItem(authKey));storeKey='"+slot+"'")
 run("activate({envio:'"+herdID+"',dados:db,titular:'conta-modelo'});home()")
 const click=name=>{const text=el('app').innerHTML;const m=[...text.matchAll(/onclick="([^"]+)">([^<]+)<\/button>/g)].find(x=>x[2]===name);assert.ok(m,'Botão não encontrado: '+name);run(m[1].replaceAll('&quot;','"'))}
 return {el,run,click,c,storage,prompts}
}
const normal=(x)=>JSON.parse(JSON.stringify(x))
function enter(a,mode='quick',tag='0007-A'){
 a.run(mode==='quick'?'quickMenu()':'setup()')
 assert.match(a.el('app').innerHTML,/Cadastr(ar animal|o de animais)/)
 a.run('cadastroOpen('+JSON.stringify(mode)+')')
 assert.equal(a.run('page'),'cadastro')
 for(const [k,v] of Object.entries({caTag:tag,caChip:'',caSex:'FÊMEA',caPurpose:'REPRODUÇÃO',caLot:'LOTE NOVO',caLocal:'PASTO 1',caRace:'NELORE',caOrigin:'Compra',caSource:'Fazenda Fictícia',caDate:a.run('localDay()'),caBirth:'',caWeight:'',caDam:'',caSire:''}))a.el(k).value=v
}
test('dois atalhos, ficha explícita e cadastro fechado local preservando a identidade',()=>{
 for(const mode of ['quick','batch']){
  const a=application();const n=a.run('rows.length');enter(a,mode);a.el('caChip').value='000000000000099'
  a.run('cadastroSave()')
  const [pack]=JSON.parse(a.storage.get(slot));assert.equal(pack.ops[0],'Cadastro');assert.ok(pack.end);assert.equal(pack.records.length,0);assert.equal(pack.ident.length,1);assert.equal(pack.ident[0].tipo,'novo');assert.equal(pack.ident[0].depois.id,'0007-A')
  const r=pack.ident[0].ficha;assert.equal(r.length,72);assert.equal(r[4],'000000000000099');assert.equal(r[24],'REPRODUÇÃO');assert.equal(r[44],'LOTE NOVO');assert.equal(r[46],'Fazenda Fictícia');assert.equal(r[21],'PASTO 1');assert.equal(r[10],null);assert.equal(r[49],null)
  assert.equal(a.run('rows.length'),n+1);assert.equal(a.run('queue().length'),1)
  a.run('cadastroSave()');assert.equal(a.run('sessions.length'),1)
  const b=application(a.storage);assert.equal(b.run('find("0007-A")'),n)
 }
})
test('cadastro em sequência não repete dados individuais',()=>{
 const a=application();enter(a,'batch');a.el('caChip').value='000000000000099';a.el('caRepeat').checked=true;a.el('caWeight').value='450';a.run('cadastroSave();cadastroNext()')
 assert.match(a.el('app').innerHTML,/value="LOTE NOVO"/)
 assert.match(a.el('app').innerHTML,/value="NELORE"/)
 assert.match(a.el('app').innerHTML,/id="caTag"[^>]*value=""/)
 assert.match(a.el('app').innerHTML,/id="caChip"[^>]*value=""/)
 assert.match(a.el('app').innerHTML,/id="caWeight"[^>]*value=""/)
})
test('manejo aberto de Morte e fila anterior exatamente preservados, cadastro independente',async()=>{
 const a=application();a.run(`put([{envio:'m-aberto',base:activeBase,farm:rows[0][0],date:localDay(),ops:['Morte'],start:new Date().toISOString(),filters:{},expected:2,records:[{id:'0023',rfid:'000000000000003',values:{'Causa da morte':'Doença'},issues:[],time:new Date().toISOString()}]},{envio:'antigo',base:activeBase,farm:rows[0][0],date:localDay(),ops:['Pesagem'],start:'a',end:'b',filters:{},expected:1,records:[{id:'0024',values:{'Peso (kg)':'350'},issues:[],time:new Date().toISOString()}]}]);rebuild()`)
 const before=normal(a.run('sessions'));enter(a);a.run('cadastroSave()');const after=normal(a.run('sessions'));assert.deepEqual(after[0],before[0]);assert.deepEqual(after[2],before[1]);assert.equal(after[1].ops[0],'Cadastro');assert.equal(a.run('queue().length'),2)
 const b=application(a.storage);assert.deepEqual(normal(b.run('sessions[0]')),before[0]);assert.ok(b.run('find("0007-A")')!==undefined)
 await new Promise(r=>setTimeout(r,0));b.run('var sentCadastro=[];cloud=async(q,body)=>{sentCadastro.push(body.dados)}');await b.run('sendPending()');assert.equal(b.run('sentCadastro.length'),2);await b.run('sendPending()');assert.equal(b.run('sentCadastro.length'),2);assert.equal(b.run('queue().length'),0)
 // O mesmo contrato de ident já aplicado nas Centrais: novo animal, peso, origem e reenvio.
 b.run('var pCadastro=identityPlan(baseRows,sentCadastro.concat(sentCadastro).flatMap(t=>t.ident||[]))')
 assert.equal(b.run('pCadastro.rows.filter(r=>r[8]==="0007-A").length'),1)
 assert.equal(b.run('pCadastro.rows.find(r=>r[8]==="0007-A")[46]'),'Fazenda Fictícia')
})
test('recusa cadastro duplicado, chip repetido, futuro, sexo ausente e perfil somente consulta',()=>{
 for(const [k,v] of [['caTag','0023'],['caChip','000000000000003'],['caDate','9999-12-31'],['caSex',''],['caWeight','000000000000003']]){
  const a=application();enter(a);a.el(k).value=v;a.run('cadastroSave()');assert.equal(a.run('sessions.length'),0,k)
 }
 const a=application();a.run("activeHerd.titular='outra-conta';quickMenu()");assert.doesNotMatch(a.el('app').innerHTML,/Cadastrar animal/);a.run('cadastroOpen("quick")');assert.notEqual(a.run('page'),'cadastro')
})
test('troca de titular, conta ou base, concorrência, falha de armazenamento e reenvio',()=>{
 for(const change of ["activeHerd.titular='outra-conta'","storeKey='outra'","activeBase='outra'","localStorage.setItem(storeKey,'[{}]')"]){
  const a=application();enter(a);a.run(change);a.run('cadastroSave()');assert.equal(a.run('sessions.length'),0,change)
 }
 const a=application();enter(a);const original=a.c.localStorage.setItem;a.c.localStorage.setItem=()=>{throw Error('disco')};a.run('cadastroSave()');assert.equal(a.run('sessions.length'),0);a.c.localStorage.setItem=original;a.run('cadastroSave()');assert.equal(a.run('sessions.length'),1)
})
test('cancelar não grava, mantém zeros e registra motivo correto sem declarar nascimento',()=>{
 const a=application();enter(a);a.run('cadastroBack()');assert.equal(a.run('sessions.length'),0)
 enter(a);a.el('caTag').value='0008';a.el('caOrigin').value='Movimentação';a.el('caSex').value='MACHO';a.el('caPurpose').value='ENGORDA';a.el('caWeight').value='450,5';a.run('cadastroSave()')
 const r=a.run('rows[find("0008")]');assert.equal(r[47],'Fazenda Fictícia');assert.equal(r[46],null);assert.equal(r[10],null);assert.equal(r[49],450.5);assert.equal(r[59],null)
})
