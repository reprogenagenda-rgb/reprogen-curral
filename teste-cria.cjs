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
// Matriz e duas crias do mesmo parto, sem sessão de nascimento importada.
ctx.localDay=()=> '2026-12-29'
const animais=run("rows"),m=animais[0],c=animais[1],g=animais[2]
Object.assign(m,{10:'01/01/2020',69:'28/11/2026'})
Object.assign(c,{28:m[8],10:m[69],27:'Pai <A>',14:'Nelore',49:'999'})
Object.assign(g,{28:m[8],10:m[69],27:'Pai B'})
const snap=JSON.stringify(animais),ini=writes
const ficha=ctx.resumoConsulta(m)
assert.ok(ficha.includes('Última cria')||ficha.includes('Crias do último parto'),'Dados das crias ausentes na ficha da mãe')
assert.ok(ficha.includes('Pai &lt;A>')&&ficha.includes('Pai B'))
assert.ok(!ficha.includes('999 kg'))
assert.equal(JSON.stringify(animais),snap);assert.equal(ini,writes)
g[0]='Outra';assert.ok(!ctx.resumoConsulta(m).includes('Pai B'))
c[10]='';assert.ok(!ctx.resumoConsulta(m).includes('Pai &lt;A>'))
c[10]=m[69];c[28]='OUTRA';assert.ok(!ctx.resumoConsulta(m).includes('Pai &lt;A>'))
c[28]=m[8]
const events=[{tipo:'Parto',d:ctx.frStamp(c[10]),cria:c[8],peso:'32 kg',parto:'Normal'}]
const cartao=ctx.criasDaMatriz(m,events,'2026-12-29')
for(const label of ['31 dias','32 kg','Normal','Nelore'])assert.ok(cartao.includes(label),label)
assert.ok(!ctx.criasDaMatriz(m,[{...events[0],cria:'INCOMPATIVEL'}],'2026-12-29').includes('32 kg'))
assert.ok(!ctx.criasDaMatriz(m,events,'2026-11-01').includes('Pai &lt;A>'))
