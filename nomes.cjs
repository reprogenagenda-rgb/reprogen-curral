// Procura função ou variável usada e nunca criada, na página já montada. Inclui os botões, que chamam a função por texto.
// Uso: node nomes.cjs dist/index.html dist/central.html previa/index.html
const fs=require('fs'),path=require('path'),{Linter}=require('eslint'),globals=require('globals'),espree=require(require.resolve('espree',{paths:[require.resolve('eslint')]}))
const base={...globals.browser,...globals.es2024}
// A página de teste não leva a Central. Estes nomes só são usados depois de inDesk() ou de um typeof.
const soCentral=['central','choice','cloud','deskData','filterHerd','herdOptions','indexWeights','inspected','packages','profile','received','renderFarmBoard','reproPanel','rpState','syncIdentity']
let falhas=0
for(const pagina of process.argv.slice(2)){
 const html=fs.readFileSync(pagina,'utf8'),dir=path.dirname(pagina),partes=[],conhecidos={...base}
 if(!/src="nuvem\.js/.test(html))for(const n of soCentral)conhecidos[n]=false
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){
  if(/type="application\/json"/.test(m[1]))continue
  const src=m[1].match(/src="([^"]+)"/)?.[1]
  if(!src)partes.push([pagina,m[2],html.slice(0,m.index+m[0].indexOf('>')+1).split('\n').length-1])
  else if(!/^https?:/.test(src)){const f=path.join(dir,src.split('?')[0]);fs.existsSync(f)?partes.push([f,fs.readFileSync(f,'utf8')]):(falhas++,console.log(`${pagina}: falta o arquivo ${src}`))}
 }
 const codigo=partes.map(p=>p[1]).join('\n;\n')
 for(const m of codigo.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g))conhecidos[m[1]]=false
 const onde=n=>{let i=0;for(const [f,t,l=0] of partes){const q=t.split('\n').length+1;if(n<=i+q)return f+':'+(n-i+l);i+=q}return pagina}
 const erros=new Linter().verify(codigo,{languageOptions:{ecmaVersion:'latest',sourceType:'script',globals:conhecidos},rules:{'no-undef':'error'},linterOptions:{reportUnusedDisableDirectives:'off'}})
 const vistos=new Set()
 for(const e of erros){const nome=e.message.match(/'([^']+)'/)?.[1]||e.message;if(vistos.has(nome))continue;vistos.add(nome);falhas++;console.log(`${pagina}: ${e.ruleId?nome+' é usado e não existe':'erro de escrita, '+e.message} (${onde(e.line)})`)}
 if(erros.some(e=>e.fatal))continue
 // Botões: btn('texto','funcao(1)') e onclick="funcao(1)"
 const ast=espree.parse(codigo,{ecmaVersion:'latest',sourceType:'script',loc:true}),criados=new Set(Object.keys(conhecidos)),proprios=criados.size,chamados=new Map()
 for(const n of ast.body){if(n.id?.name)criados.add(n.id.name);for(const d of n.declarations||[])(function nomes(p){if(!p)return;if(p.name)criados.add(p.name);for(const x of p.elements||[])nomes(x);for(const x of p.properties||[])nomes(x.value||x.argument);if(p.left)nomes(p.left)})(d.id)}
 const texto=n=>n?.type==='Literal'&&typeof n.value==='string'?n.value:n?.type==='TemplateLiteral'?n.quasis.map(q=>q.value.cooked).join('0'):n?.type==='BinaryExpression'&&n.operator==='+'?texto(n.left)+texto(n.right):'0'
 const anota=(t,l)=>{for(const m of t.replace(/&quot;|&#39;/g,'"').matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\s*\(/g))if(!/^(if|for|while|switch|return|function|typeof|catch)$/.test(m[1])&&!chamados.has(m[1]))chamados.set(m[1],l)}
 ;(function anda(n){
  if(!n||typeof n!=='object')return
  if(Array.isArray(n))return n.forEach(anda)
  if(n.type==='CallExpression'&&n.callee.name==='btn'&&n.arguments[1])anota(texto(n.arguments[1]),n.loc.start.line)
  if(n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateLiteral'||n.type==='BinaryExpression'&&n.operator==='+')for(const m of texto(n).matchAll(/\bon[a-z]+="([^"]*)"/g))anota(m[1],n.loc.start.line)
  for(const k in n)if(k!=='loc'&&k!=='parent')anda(n[k])
 })(ast.body)
 for(const m of html.replace(/<script\b[\s\S]*?<\/script>/g,'').matchAll(/\bon[a-z]+="([^"]*)"/g))anota(m[1],1)
 for(const [f,l] of chamados)if(!criados.has(f)){falhas++;console.log(`${pagina}: um botão chama ${f}(), que não existe (${onde(l)})`)}
 console.log(`${pagina}: ${criados.size-proprios} nomes criados, ${chamados.size} chamados por botão`)
}
process.exit(falhas?1:0)
