// Destino da matriz vazia. É decisão de manejo, separada do diagnóstico: a situação reprodutiva continua Vazia
// e o destino não muda o cadastro, não tira a vaca do rebanho e não conta como cobertura.
const destinoKey='Destino da matriz',destinos=['Permanece no rebanho','Monta natural','Descarte']
// Fichas antigas trazem o descarte junto do resultado, no código 0D.
function destinoDe(v={}){
 const r=String(v?.Resultado||'');if(!/^0/.test(r))return ''
 return destinos.includes(v[destinoKey])?v[destinoKey]:/^0D/.test(r)?'Descarte':''
}
// O último destino vale até o próximo diagnóstico, protocolo, inseminação, parto ou aborto.
function destinoAtual(m){
 const list=m.eventos.filter(e=>['DG','DG do cadastro','D0','IATF','Parto','Aborto','Retificação reprodutiva'].includes(e.tipo)),d=list[0]?.d
 const day=list.filter(e=>e.d===d).sort((a,b)=>String(b.time||'').localeCompare(String(a.time||'')))
 if(!day.length||day.some(e=>e.tipo!=='DG'))return null
 const destino=destinoDe(day[0].values)
 return destino?{destino,d}:null
}
function destinoTexto(x){return x.destino==='Permanece no rebanho'?'Permanece no rebanho':x.destino==='Descarte'?'Marcada para descarte':'Encaminhada para monta natural'}
function destinoPick(v){
 const now=destinoDe(v)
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
// Só entram as vazias que não receberam um protocolo novo na mesma passagem.
function destinoConta(s,list=s.records){
 const vazias=list.filter(z=>/^0/.test(z.values?.Resultado||'')&&!hasD0(s,z)),n=x=>vazias.filter(z=>destinoDe(z.values)===x).length
 return {total:vazias.length,rebanho:n(destinos[0]),monta:n(destinos[1]),descarte:n(destinos[2]),aberto:n('')}
}
function destinoFacts(s){
 const n=isDiagnosis(s.ops)&&destinoConta(s)
 if(!n||!n.total)return ''
 return fact('Destino das vazias',[[n.rebanho,'no rebanho'],[n.monta,'para monta natural'],[n.descarte,'para descarte'],[n.aberto,'sem destino definido']].filter(x=>x[0]).map(([q,t])=>num(q)+' '+t).join(' · '))
}
// Matrizes com destino em vigor, para o filtro da consulta e para a Central.
function destinoLista(animals,pool,hoje){
 const by=new Map(),out=[]
 for(const t of pool)if(t.end&&isDiagnosis(t.ops||[]))for(const z of t.records||[])if(destinoDe(z.values))by.set(t.farm+'|'+key(z.id),true)
 for(const r of animals)if(by.has(r[0]+'|'+key(r[8]))&&!goneOf(r)){
  const x=destinoAtual(resumoMatriz(r,pool.filter(t=>t.farm===r[0]).map(t=>({...t,records:(t.records||[]).filter(z=>key(z.id)===key(r[8]))})),hoje,false,animals.filter(c=>c[28]&&key(c[28])===key(r[8])&&c[0]===r[0]).map(c=>c[10])))
  if(x)out.push({r,...x})
 }
 return out
}
