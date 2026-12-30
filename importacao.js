// Conferência das fichas de IATF antes de entrar na nuvem. Só avisa: quem decide é a pessoa.
// Ficha nova com o DG em branco não apaga o DG que já estava lançado para a mesma inseminação.
function mantemDG(e,antes){
 if(!antes?.length||dgLeitura(e.dg)||!inseminadaNaFicha(e))return e
 const lidos=[...new Set(antes.map(x=>dgLeitura(x.dg)))]
 return lidos.length===1&&lidos[0]?{...e,dg:antes[0].dg}:e
}
// Data como o Excel guarda (número de série) ou escrita por extenso.
function diaExcel(v){
 const s=String(v??'').trim()
 if(/^\d{5}(\.\d+)?$/.test(s))return new Date(Date.UTC(1899,11,30)+Math.floor(+s)*864e5).toISOString().slice(0,10)
 const m=s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/)
 return m?'20'+m[3].slice(-2)+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):/^\d{4}-\d\d-\d\d/.test(s)?s.slice(0,10):''
}
function brDia(iso){return iso.split('-').reverse().join('/')}
// Nome da aba diferente do cabeçalho, e a mesma IATF já importada com outra data.
function avisosImportacao(d,salvas=[]){
 const out=[],porData=new Map(),dia=x=>Date.parse(x+'T00:00:00Z')
 for(const e of salvas)if(inseminadaNaFicha(e)){if(!porData.has(e.date))porData.set(e.date,new Set());porData.get(e.date).add(key(e.id))}
 for(const t of d.tabs){
  if(t.cabecalho&&t.cabecalho!==t.date)out.push(t.sheet+': o cabeçalho da ficha diz IATF em '+brDia(t.cabecalho)+'. Confira o nome da aba.')
  const ids=new Set(d.entries.filter(e=>e.sheet===t.sheet&&inseminadaNaFicha(e)).map(e=>key(e.id)))
  if(ids.size<5)continue
  for(const [data,outros] of porData){
   const n=[...ids].filter(x=>outros.has(x)).length
   if(data!==t.date&&Math.abs(dia(data)-dia(t.date))<=7*864e5&&n>=.6*ids.size)out.push(t.sheet+': '+n+' destas fêmeas já estão na IATF de '+brDia(data)+'. Pode ser a mesma IATF com outra data.')
  }
 }
 return out
}
