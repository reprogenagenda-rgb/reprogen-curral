// Destino da matriz. É decisão de manejo, separada do diagnóstico: a situação reprodutiva não muda com ele,
// e o destino não muda o cadastro, não tira a vaca do rebanho e não conta como cobertura.
const destinoKey='Destino da matriz',destinos=['Permanece no rebanho','Monta natural','Descarte']
// Descarte sem DG: a vaca vai para descarte sem receber diagnóstico. É descarte como o da vazia, na mesma lista.
function semDG(v){return key(v?.Resultado)==='DESCARTE'}
// Fichas antigas trazem o destino junto do resultado: 0D é descarte e 0B é a vazia que foi para o touro.
function destinoDe(v={}){
 if(semDG(v))return 'Descarte'
 const r=String(v?.Resultado||'');if(!/^0/.test(r))return ''
 return destinos.includes(v[destinoKey])?v[destinoKey]:/^0D/.test(r)?'Descarte':/^0B/.test(r)?'Monta natural':''
}
// O último destino vale até o próximo diagnóstico, protocolo, inseminação, parto ou aborto.
function destinoAtual(m){
 const list=m.eventos.filter(e=>['DG','DG do cadastro','D0','IATF','Parto','Aborto','Retificação reprodutiva'].includes(e.tipo)),d=list[0]?.d
 const day=list.filter(e=>e.d===d).sort((a,b)=>String(b.time||'').localeCompare(String(a.time||'')))
 if(!day.length||day.some(e=>e.tipo!=='DG'))return null
 const destino=destinoDe(day[0].values)
 return destino?{destino,d,semDG:semDG(day[0].values)}:null
}
function destinoTexto(x){return x.destino==='Permanece no rebanho'?'Permanece no rebanho':x.destino==='Descarte'?'Marcada para descarte'+(x.semDG?', sem DG':''):'Encaminhada para monta natural'}
function destinoPick(v){
 const now=semDG(v)?'':destinoDe(v)
 return '<div class="brAsk" id="destBox" data-k="'+destinoKey+'" hidden><span class="brLab">Destino da matriz</span><div class="brPicks c3">'+destinos.map((x,i)=>'<button type="button" data-dest="'+i+'" aria-pressed="'+(x===now)+'" onclick="setDestino('+i+')">'+['Fica no rebanho','Monta natural','Descarte'][i]+'</button>').join('')+'</div><input type="hidden" id="destV" value="'+esc(now)+'"></div>'
}
function setDestino(i){
 const e=$('destV');e.value=e.value===destinos[i]?'':destinos[i];dirty=true
 $('destBox').querySelectorAll('[data-dest]').forEach((b,j)=>b.setAttribute('aria-pressed',String(e.value===destinos[j])))
 paintOk()
}
function destinoCapture(values,skip){
 delete values[destinoKey]
 const v=$('destV')?.value||''
 if(!skip&&/^0/.test(values.Resultado||'')&&destinos.includes(v))values[destinoKey]=v
}
// Entram as vazias que não receberam um protocolo novo na mesma passagem e as descartadas sem DG.
function destinoConta(s,list=s.records){
 const sem=list.filter(z=>semDG(z.values)&&!hasD0(s,z)).length,vazias=list.filter(z=>/^0/.test(z.values?.Resultado||'')&&!hasD0(s,z)),n=x=>vazias.filter(z=>destinoDe(z.values)===x).length
 return {total:vazias.length+sem,rebanho:n(destinos[0]),monta:n(destinos[1]),descarte:n(destinos[2])+sem,semDG:sem,aberto:n('')}
}
function destinoFacts(s){
 const n=isDiagnosis(s.ops)&&destinoConta(s)
 if(!n||!n.total)return ''
 return fact('Destino das matrizes',[[n.rebanho,'no rebanho'],[n.monta,'para monta natural'],[n.descarte,'para descarte'+(n.semDG?' ('+num(n.semDG)+' sem DG)':'')],[n.aberto,'sem destino definido']].filter(x=>x[0]).map(([q,t])=>num(q)+' '+t).join(' · '))
}
// Fêmeas com o touro e ainda sem diagnóstico. Monta natural não entra na concepção, mas também precisa de DG.
// Vale o lote com nome de entourada e a data de entrada, o lote de monta do cadastro ou a vazia que foi para o touro.
function comTouro(animals,pool,hoje){
 const candidatas=new Map(),born=new Map(),id=x=>key(x)
 for(const r of animals){
  if(!/^F/.test(key(r[1]))||goneOf(r))continue
  const lote=semAcento(r[21]),saiu=/P\.? ?P\b|PRENH|DESCART/.test(lote),m=!saiu&&/ENTOURAD|COM TOURO|REPASSE|MONTA NATURAL/.test(lote)&&lote.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/)
  const desde=m?frStamp(diaExcel(m[0])):!saiu&&r[60]?frStamp(r[61]):null
  if(desde!=null)candidatas.set(id(r[8]),{r,desde,records:[]})
 }
 const vazia=(r,apos)=>{const k=id(r[8]);if(!candidatas.has(k)&&!/P\.? ?P\b|PRENH|DESCART|IATF|INDUZID/.test(semAcento(r[21])))candidatas.set(k,{r,desde:null,apos,records:[]})}
 for(const x of destinoLista(animals,pool,hoje))if(x.destino==='Monta natural')vazia(x.r,x.d)
 // 0B anotado na ficha da IATF, sem DG lançado no Curral.
 const zeroB=new Map();for(const t of pool)for(const z of t.records||[])if(/^0\s*B\b/i.test(String(z.importDG??'').trim())){const k=id(z.id);zeroB.set(k,Math.max(frStamp(t.date),zeroB.get(k)??0))}
 if(zeroB.size)for(const r of animals)if(/^F/.test(key(r[1]))&&!goneOf(r)&&zeroB.has(id(r[8])))vazia(r,zeroB.get(id(r[8])))
 for(const t of pool)for(const z of t.records||[]){const c=candidatas.get(id(z.id));if(c)c.records.push({...t,records:[z]})}
 for(const c of animals)if(c[28]&&candidatas.has(id(c[28]))){const k=id(c[28]);if(!born.has(k))born.set(k,[]);born.get(k).push(c[10])}
 const limite=frStamp(hoje)
 return [...candidatas].flatMap(([k,{r,desde,apos,records}])=>{
  if(desde>limite)return []
  const depois=resumoMatriz(r,records,hoje,false,born.get(k)||[]).eventos.some(e=>e.d>(desde??apos)&&(['Parto','Aborto','D0','IATF'].includes(e.tipo)||/^DG/.test(e.tipo)&&['Prenha','Vazia'].includes(e.dg)))
  return depois?[]:[{r,desde,dias:desde==null?null:Math.floor((limite-desde)/864e5)}]
 })
}
// Matrizes com destino em vigor, para o filtro da consulta e para a Central.
function destinoLista(animals,pool,hoje){
 const by=new Map(),born=new Map(),id=(f,x)=>f+'|'+key(x)
 for(const t of pool)if(t.end&&isDiagnosis(t.ops||[]))for(const z of t.records||[])if(destinoDe(z.values))by.set(id(t.farm,z.id),[])
 if(!by.size)return []
 for(const t of pool){
  const mine=new Map()
  for(const z of t.records||[]){const k=id(t.farm,z.id);if(by.has(k)){if(!mine.has(k))mine.set(k,[]);mine.get(k).push(z)}}
  for(const [k,records] of mine)by.get(k).push({...t,records})
 }
 for(const c of animals)if(c[28]){const k=id(c[0],c[28]);if(by.has(k)){if(!born.has(k))born.set(k,[]);born.get(k).push(c[10])}}
 return animals.flatMap(r=>{
  const k=id(r[0],r[8]);if(!by.has(k)||goneOf(r))return []
  const x=destinoAtual(resumoMatriz(r,by.get(k),hoje,false,born.get(k)||[]));return x?[{r,...x}]:[]
 })
}
