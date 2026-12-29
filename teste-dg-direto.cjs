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
const s={ops:['DG 30–60'],date:'2026-12-29',filters:{},expected:0,records:[]}
assert.equal(ctx.countText(s),'0 examinadas')
s.records.push({issues:[],values:{Resultado:'SDG'}})
assert.equal(ctx.countText(s),'1 examinada')
assert.match(ctx.dgTotals(s),/SDG/)
assert.equal(ctx.countText({...s,ops:['Pesagem'],expected:4}),'1 de 4')
const r=run('rows[0].slice()')
r[1]='MACHO';assert.match(ctx.dgBlock(r,s),/Macho/)
r[1]='FÊMEA';r[10]='01/12/2026';r[13]='BEZERRA'
assert.match(ctx.dgBlock(r,s),/Bezerra/)
r[10]='01/01/2020';r[13]='REPRODUÇÃO';assert.equal(ctx.dgBlock(r,s),'')
assert.equal(ctx.dgDirect(['DG final']),true)
assert.equal(ctx.dgDirect(['DG final','D0']),false)
assert.equal(ctx.dgDirect(['Pesagem']),false)
assert.match(ctx.dgSituation(r,s,[],[]),/Histórico incompleto/)
const t={envio:'IA-1',farm:r[0],date:'2026-11-14',end:true,ops:['IATF'],records:[{id:r[8],values:{Touro:'Teste'}}]}
assert.match(ctx.dgSituation(r,s,[t],[]),/Aguardando DG/)
assert.match(ctx.dgSituation(r,s,[{...t,date:'2026-12-20'}],[]),/IA recente/)
assert.match(ctx.dgSituation(r,s,[t],['28/11/2026']),/Pós-parto/)
assert.match(ctx.dgSituation(r,s,[t,{...t,date:'2026-12-21',ops:['DG final'],records:[{id:r[8],iaRef:'IA-1',values:{Resultado:'1 · Prenhe'}}]}],[]),/Reconfirmação/)
r[24]='Engorda';assert.match(ctx.dgSituation(r,s,[],[]),/engorda/i)
s.records.push({issues:[],values:{Resultado:'Descarte'}})
assert.equal(ctx.countText(s),'1 examinada')
assert.match(ctx.dgTotals(s),/Descarte/)
