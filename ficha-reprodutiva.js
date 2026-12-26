function frStamp(x){
 const v=String(x||'').trim(),s=v.includes('/')?v.split('/').reverse().join('-'):v
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null
 const d=Date.parse(s+'T00:00:00Z')
 return Number.isFinite(d)&&new Date(d).toISOString().slice(0,10)===s?d:null
}
function frDia(d){return new Date(d).toISOString().slice(0,10).split('-').reverse().join('/')}
// Somente leitura. A data da ficha é da IA. Nunca inventar uma data de DG.
function resumoMatriz(r,pool,hoje,partial,crias=[]){
 const dia=86400000, limite=frStamp(hoje), eventos=[], avisos=new Set()
 const add=(d,tipo,campos={})=>{
  if(d==null||d>limite){avisos.add('Conferir data do manejo');return}
  eventos.push({d,tipo,...campos})
 }
 const resultado=x=>{
  const v=key(String(x??''))
  if(/^(1\b|PRENH[AE]\b|POSITIV[OA]\b|PERMANECE PRENH[AE]\b)/.test(v))return 'Prenha'
  if(/^(0\b|VAZIA\b|NEGATIV[OA]\b)/.test(v))return 'Vazia'
  return v&&v!=='-'?'A conferir':'Sem DG'
 }
 const data=x=>frStamp(String(x||'').slice(0,10))
 for(const t of pool){
  if(t.farm!==r[0])continue
  const d=data(t.date)
  if(t.duplicadas?.some(id=>key(id)===key(r[8])))add(d,'Fichas duplicadas')
  for(const z of t.records||[]){
   if(key(z.id)!==key(r[8]))continue
   if(!t.end){avisos.add('Sessão aberta fora do resumo');continue}
   if(z.rfid&&r[4]&&chipKey(z.rfid)!==chipKey(r[4])){avisos.add('Conferir chip');continue}
   const v=z.values||{}
   if(t.ops.includes('IATF')){
    const nome=String(v.Touro||'').trim()
    const touro=/^(-+|0|N\/A|NI|MN|MC|REPASSE|MONTA NATURAL|PENDENTE|SEM TOURO|NÃO INFORMADO|A DEFINIR)$/i.test(nome)?'':nome
    add(d,'IATF',{ref:t.envio,touro,tecnico:v.Inseminador,dg:resultado(z.importDG),ficha:t.base==='ficha'})
   }
   if(isDiagnosis(t.ops))add(d,'DG',{ref:z.iaRef,dg:resultado(v.Resultado),natural:z.iaRef==='natural'||/REPASSE|MONTA NATURAL/.test(key(v['Origem da prenhez'])),snap:z.iaSnapshot})
   if(hasD0(t,z))add(d,'D0',{protocolo:v.Protocolo})
   for(const op of ['Parto','Aborto'])if(t.ops.includes(op))add(d,op)
  }
 }
 for(const x of [r[69],...crias])if(x&&!eventos.some(e=>e.tipo==='Parto'&&e.d===data(x)))add(data(x),'Parto')
 const cobertura=data(r[61]),cad=data(r[67]),res=resultado(r[65])
 if(r[65]&&cad!=null&&!eventos.some(e=>e.tipo==='DG'&&e.d===cad&&e.dg===res))add(cad,'DG do cadastro',{dg:res})
 if(r[65]&&cad==null)avisos.add('DG do cadastro sem data válida')
 if(partial)avisos.add('Histórico parcial. Atualize a fazenda com internet.')
 eventos.sort((a,b)=>b.d-a.d)
 const ias=eventos.filter(e=>e.tipo==='IATF')
 const ult=eventos[0],ia=ias[0],dg=eventos.find(e=>e.tipo==='DG')
 const fim=eventos.find(e=>['Parto','Aborto'].includes(e.tipo))
 const out={eventos,avisos,estado:'Sem vínculo confirmado',ia,fim}
 if(!ult){if(r[65])out.estado=res+' · cadastro';return out}
 if(fim&&fim.d===ult.d){out.estado=fim.tipo+' registrado';out.ia=null;return out}
 const corte=fim?.d??-Infinity
 const falha=msg=>{avisos.add(msg);out.estado='A conferir';out.ia=null;return out}
 if(eventos.some(e=>e.tipo==='Fichas duplicadas'&&e.d>=corte))return falha('Fichas duplicadas. Confira a origem da prenhez.')
 if(ia&&ias.some(x=>x!==ia&&x.d===ia.d))return falha('Mais de uma IA na mesma data')
 if(ia&&ia.d<=corte)out.ia=null
 const exame=dg&&dg.d>corte&&(!ia||dg.d>=ia.d)?dg:null
 if(exame&&eventos.filter(e=>e.tipo==='DG'&&e.d===exame.d).length>1)return falha('Mais de um diagnóstico no mesmo dia')
 if(exame?.natural){out.estado=exame.dg+' · monta natural';out.ia=null;return out}
 if(exame&&(!exame.ref||!out.ia||exame.ref!==ia.ref))return falha('DG sem vínculo único com a última IA')
 if(exame?.snap&&(data(exame.snap.date)!==ia.d||key(exame.snap.values?.Touro)!==key(ia.touro)))return falha('Ficha alterada desde o DG')
 if(!out.ia){if(ult.tipo==='DG do cadastro')out.estado=res+' · cadastro';return out}
 if(cobertura>ia.d||eventos.some(e=>e.tipo==='D0'&&e.d>=ia.d))return falha('Há cobertura ou novo protocolo a conferir')
 const status=exame?.dg||ia.dg
 if(cad!=null&&cad>=ia.d&&cad>=(exame?.d??ia.d)&&res!==status)return falha('DG do cadastro diverge da ficha')
 if(exame&&ia.dg==='Vazia'&&status==='Prenha')return falha('Resultados divergentes para a mesma IA')
 out.estado=status==='Sem DG'?'Aguardando DG':status
 out.dg=exame
 if(!ia.touro)avisos.add('Touro a confirmar')
 if(status==='Prenha'&&avisos.size)out.estado='DG positivo · conferir vínculo'
 if(status==='Prenha'&&!avisos.size){
  out.dias=Math.floor((limite-ia.d)/dia)
  if(!/B[UÚ]FAL|BUBAL|MURRAH|JAFARABADI|MEDITERR|CARABAO/.test(key(r[14]))){
   out.previsao=ia.d+290*dia
   if(out.dias>290){out.estado='Parto a conferir';avisos.add('Previsão ultrapassada. Confira os lançamentos.')}
  }
  out.vinculo=!avisos.size
 }
 return out
}
function fichaMatriz(r){
 if(!/^F/.test(key(r[1])))return ''
 const m=resumoMatriz(r,cycles(),localDay(),/parcial/i.test(historyStatus),rows.filter(c=>c[28]&&key(c[28])===key(r[8])).map(c=>c[10]))
 const linhas=m.eventos.map(e=>{
  const nome=e.tipo==='IATF'?[e.touro||'Touro a confirmar',e.tecnico,e.ficha?'DG da ficha · '+e.dg:''].filter(Boolean).join(' · '):e.dg||e.protocolo||''
  return '<div class="frItem"><b>'+frDia(e.d)+' · '+esc(e.tipo)+'</b><div>'+esc(nome)+'</div></div>'
 }).join('')
 return '<section class="fr"><small class="gold">REPRODUÇÃO · ÚLTIMO REGISTRO</small><div class="frState">'+esc(m.estado)+'</div>'+
 (m.ia?fact(m.vinculo?'Touro da IA com DG positivo':'Touro usado na IA',m.ia.touro||'A confirmar')+fact('Inseminação',frDia(m.ia.d)):'')+
 (m.dg?fact('Diagnóstico',frDia(m.dg.d)):'')+
 (m.vinculo&&m.previsao?fact('Gestação estimada',m.dias+' dias')+fact('Parto previsto',frDia(m.previsao)):'')+
 (m.fim?fact('Último evento · '+m.fim.tipo,frDia(m.fim.d)):'')+
 [...m.avisos].map(a=>'<p class="gold">'+esc(a)+'</p>').join('')+
 (linhas?'<details><summary>Histórico reprodutivo · '+m.eventos.length+'</summary>'+linhas+'</details>':'<p>Sem eventos disponíveis neste aparelho.</p>')+
 '<small>'+esc(historyStatus)+'</small></section>'
}
