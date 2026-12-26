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
function perfil(sexo,tipo,nasc,extras={},pool=[],crias=[]){
 const r=Object.assign({0:'Modelo',1:sexo,8:'001',13:tipo,10:nasc},extras)
 const antes=JSON.stringify(r)
 const p=ctx.perfilConsulta(r,pool,crias,'2026-12-26')
 assert.equal(JSON.stringify(r),antes);return p.grupo
}
const f='FÊMEA',m='MACHO',b='26/07/2026',d='01/01/2022'
const ia={end:true,date:'2026-10-01',farm:'Modelo',ops:['IATF'],records:[{id:'001',values:{}}]}
assert.equal(perfil(f,'REPRODUÇÃO',b),'cria')
assert.equal(perfil(m,'ENGORDA',b),'cria')
assert.equal(perfil(m,'REPRODUTOR',d),'touro')
assert.equal(perfil(m,'ENGORDA',d),'peso')
assert.equal(perfil(f,'ENGORDA',d),'peso')
assert.equal(perfil(f,null,null),'repro')
assert.equal(perfil('',null,null),'geral')
assert.equal(perfil(f,null,null,{},[ia]),'repro')
assert.equal(perfil(f,null,null,{},[{...ia,farm:'Outra'}]),'repro')
assert.equal(perfil(f,null,null,{},[{...ia,end:false}]),'repro')
assert.equal(perfil(f,'ENGORDA',d,{69:d}),'peso')
assert.equal(perfil(m,'ENGORDA',d,{54:38}),'peso')
assert.equal(perfil(f,null,b,{19:'20/12/2026'}),'peso')
assert.equal(perfil(f,null,null,{},[],[{}]),'repro')
assert.equal(perfil(f,'REPRODUÇÃO',d,{19:d}),'repro')
assert.equal(writes,0)

const regra=(sexo,tipo,nasc=d,pool=[])=>ctx.perfilConsulta({0:'Modelo',8:'001',1:sexo,13:tipo,10:nasc},pool,[],'2026-12-26')
assert.equal(regra(f,null).finalidade,'Reprodução')
assert.equal(regra(f,null,b).finalidade,'Reprodução')
assert.equal(regra(m,null,b).finalidade,'Engorda')
assert.equal(regra(m,'REPRODUÇÃO').grupo,'touro')
assert.equal(regra(m,null).grupo,'peso')
assert.equal(regra(f,'Engorda',d,[ia]).finalidade,'Engorda')
assert.equal(regra(f,'Engorda',d,[ia]).grupo,'peso')
assert.equal(regra(f,null,d,[{...ia,end:false}]).eventos.length,0)
assert.equal(regra(f,null,d,[{...ia,farm:'Outra'}]).eventos.length,0)
assert.equal(regra(f,null,null,[{...ia,records:[],duplicadas:['001']}]).duplicada,true)
