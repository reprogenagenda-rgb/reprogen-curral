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
// Vazia: uma decisão só. O novo protocolo aparece quando o manejo também tem D0.
const destinoBotoes=[[1,'Vai para o touro'],[2,'Descarte'],[0,'Fica no rebanho']]
function destinoPick(v,d0){
 const now=semDG(v)?'':destinoDe(v)
 return '<div class="brAsk" id="destBox" data-k="'+destinoKey+'" hidden><span class="brLab">Para onde ela vai?</span><div class="brPicks '+(d0?'c2':'c3')+'">'+(d0?'<button type="button" id="destD0" aria-pressed="false" onclick="implantMode(true)">Novo protocolo</button>':'')+destinoBotoes.map(([i,t])=>'<button type="button" data-dest="'+i+'" aria-pressed="'+(destinos[i]===now)+'" onclick="setDestino('+i+')">'+t+'</button>').join('')+'</div><input type="hidden" id="destV" value="'+esc(now)+'"></div>'
}
function setDestino(i){
 const e=$('destV');e.value=e.value===destinos[i]?'':destinos[i]
 implantMode(false)
}
function paintDestino(implant){
 const v=$('destV').value
 $('destD0')?.setAttribute('aria-pressed',String(implant))
 $('destBox').querySelectorAll?.('[data-dest]').forEach(b=>b.setAttribute('aria-pressed',String(!implant&&v===destinos[b.dataset.dest])))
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
