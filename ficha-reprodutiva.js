function frStamp(x){
 const v=String(x||'').trim(),s=v.includes('/')?v.split('/').reverse().join('-'):v
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null
 const d=Date.parse(s+'T00:00:00Z')
 return Number.isFinite(d)&&new Date(d).toISOString().slice(0,10)===s?d:null
}
// A cria que recebeu brinco depois do parto é lida pelo número de hoje.
function criaAtual(id,time,s){
 // O registro da matriz pode ter o mesmo horário da troca de brinco.
 // A identificação da cria começa no evento de nascimento da própria sessão.
 const p=inDesk()?inspected?.plan:plan
 if(!p)return id
 const origem=s?.ident?.filter(e=>e.tipo==='novo'&&e.motivo==='Nascimento'&&key(e.depois?.id)===key(id))
 const inicio=origem?.length===1&&origem[0].time||time
 return key(currentIdentity(p,id,null,inicio).id)
}
function frDia(d){return new Date(d).toISOString().slice(0,10).split('-').reverse().join('/')}
// O mesmo DG lançado duas vezes no dia conta uma vez, e o SDG cede para o resultado do mesmo dia.
// Resultados diferentes, ou ligados a coberturas diferentes, continuam para conferir.
function umDGPorDia(eventos){
 const porDia=new Map()
 for(const e of eventos)if(e.tipo==='DG'){if(!porDia.has(e.d))porDia.set(e.d,[]);porDia.get(e.d).push(e)}
 for(const lista of porDia.values()){
  if(lista.length<2)continue
  const certos=lista.filter(e=>e.dg!=='Sem DG'),a=certos.length?certos:lista,igual=e=>e.dg===a[0].dg&&(e.ref||'')===(a[0].ref||'')
  if(!a.every(igual))continue
  const fica=a.reduce((x,e)=>String(e.time||'')>=String(x.time||'')?e:x)
  for(const e of lista)if(e!==fica)eventos.splice(eventos.indexOf(e),1)
 }
}
// Somente leitura. A data da ficha é da IA. Nunca inventar uma data de DG.
function resumoMatriz(r,pool,hoje,partial,crias=[]){
 const dia=86400000, limite=frStamp(hoje), eventos=[], avisos=new Set()
 const add=(d,tipo,campos={})=>{
  if(d==null||d>limite){avisos.add('Conferir data do manejo');return}
  eventos.push({d,tipo,...campos})
 }
 const resultado=dgSituacao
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
   if(validReproReview(v))add(d,'Retificação reprodutiva',{dg:'Vazia',reason:v[reproReviewKeys[1]],time:z.time||'',ref:t.envio})
   if(t.ops.includes('IATF')){
    const nome=String(v.Touro||'').trim()
    const touro=/^(-+|0|N\/A|NI|MN|MC|REPASSE|MONTA NATURAL|PENDENTE|SEM TOURO|NÃO INFORMADO|A DEFINIR)$/i.test(nome)?'':nome
    add(d,'IATF',{time:z.time||'',ref:t.envio,touro,tecnico:v.Inseminador,dg:resultado(z.importDG),ficha:t.base==='ficha'})
   }
   if(isDiagnosis(t.ops))add(d,'DG',{time:z.time||'',ref:z.iaRef,dg:resultado(v.Resultado),natural:z.iaRef==='natural'||/REPASSE|MONTA NATURAL/.test(key(v['Origem da prenhez'])),snap:z.iaSnapshot,unknown:z.iaRef==='unknown',values:v})
   if(hasD0(t,z))add(d,'D0',{protocolo:v.Protocolo})
   for(const op of ['Parto','Aborto'])if(t.ops.includes(op))add(d,op,op==='Parto'?{crias:criasDoParto(v).map(c=>({...c,id:c.id?criaAtual(c.id,z.time||t.end||'',t):''})),parto:v['Tipo de parto']}:{} )
  }
 }
 // Gêmeos lançados em duas vezes são um parto só, com as duas crias.
 const partos=juntaPartos(eventos.filter(e=>e.tipo==='Parto'))
 eventos.splice(0,eventos.length,...eventos.filter(e=>e.tipo!=='Parto'),...partos)
 for(const x of [r[69],...crias].filter(x=>data(x)!=null||x).sort((a,b)=>(data(b)??0)-(data(a)??0)))if(x&&!eventos.some(e=>e.tipo==='Parto'&&data(x)!=null&&Math.abs(e.d-data(x))<=sameBirth))add(data(x),'Parto')
 // "SEM DG" no cadastro é campo vazio: não diverge de um diagnóstico lançado.
 const cobertura=data(r[61]),res=resultado(r[65]),temDG=res!=='Sem DG',cad=temDG?data(r[67]):null
 if(temDG&&cad!=null&&!eventos.some(e=>e.tipo==='DG'&&e.d===cad&&e.dg===res))add(cad,'DG do cadastro',{dg:res})
 if(temDG&&cad==null)avisos.add('DG do cadastro sem data válida')
 if(partial)avisos.add('Histórico parcial. Atualize a fazenda com internet.')
 umDGPorDia(eventos)
 eventos.sort((a,b)=>b.d-a.d)
 const ias=eventos.filter(e=>e.tipo==='IATF')
 const ult=eventos[0],ia=ias[0],dg=eventos.find(e=>e.tipo==='DG')
 const fim=eventos.find(e=>['Parto','Aborto'].includes(e.tipo))
 const out={eventos,avisos,estado:'Sem vínculo confirmado',ia,fim}
 if(!ult){if(temDG)out.estado=res+' · cadastro';return out}
 if(fim&&fim.d===ult.d){out.estado=fim.tipo+' registrado';out.ia=null;return out}
 const corte=fim?.d??-Infinity
 const falha=msg=>{avisos.add(msg);out.estado='A conferir';out.ia=null;return out}
 if(eventos.some(e=>e.tipo==='Fichas duplicadas'&&e.d>=corte))return falha('Fichas duplicadas. Confira a origem da prenhez.')
 if(ia&&ias.some(x=>x!==ia&&x.d===ia.d))return falha('Mais de uma IA na mesma data')
 if(ia&&ia.d<=corte)out.ia=null
 const exame=dg&&dg.d>corte&&(!ia||dg.d>=ia.d)?dg:null
 if(exame&&eventos.filter(e=>e.tipo==='DG'&&e.d===exame.d).length>1)return falha('Mais de um diagnóstico no mesmo dia')
 if(exame?.natural||exame?.unknown){
  if(cad!=null&&cad>=exame.d&&res!==exame.dg)return falha('DG do cadastro diverge do exame')
  out.origem=exame.natural?'Monta natural':'Origem desconhecida';out.estado=exame.dg+' · '+out.origem.toLowerCase();out.ia=null;out.dg=exame
  if(exame.dg==='Prenha'){
   const v=exame.values||{},g=gestEstimate(new Date(exame.d).toISOString().slice(0,10),v[gestKeys[0]],v[gestKeys[1]],v[gestKeys[2]])
   if(g){out.concepcao=g.conception;out.previsao=g.due;out.dias=Math.floor((limite-g.conception)/dia);out.duracao=g.length;out.estimada=true
    if(limite>g.due)avisos.add('Previsão ultrapassada. Confira os lançamentos.')
   }else if(v[gestKeys[0]])avisos.add('Idade gestacional a confirmar')
   out.reprodutor=exame.natural?v[gestKeys[3]]||'':''
  }
  return out
 }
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
   out.concepcao=ia.d;out.origem='IA / IATF';const length=Number(exame?.values?.[gestKeys[2]]);out.duracao=Number.isInteger(length)&&length>=200&&length<=400?length:290;out.previsao=ia.d+out.duracao*dia
   if(out.dias>out.duracao){out.estado='Parto a conferir';avisos.add('Previsão ultrapassada. Confira os lançamentos.')}
  }
  out.vinculo=!avisos.size
 }
 return out
}
// Resumo comum: último evento histórico é distinto da origem da gestação atual.
function reproSnapshot(r,pool,hoje,partial=false,crias=[],mostrarCrias=false){
 const m=resumoMatriz(r,pool,hoje,partial,crias),lastIA=m.eventos.find(e=>e.tipo==='IATF'),lastDG=m.eventos.find(e=>e.tipo==='DG'||e.tipo==='DG do cadastro')
 const rumo=destinoAtual(m),state=reproState(r,pool,hoje,crias,m),sinceIA=lastIA&&Math.floor((frStamp(hoje)-lastIA.d)/864e5),positive=state.status==='Prenha'
 const date=e=>e?frDia(e.d):'—',dia=m.dias!=null&&positive?m.dias+' dias':state.status==='Aguardando DG'&&state.coverage!=null?Math.floor((frStamp(hoje)-state.coverage)/864e5)+(lastIA&&lastIA.d===state.coverage?' dias desde a IA':' dias desde a cobertura'):'—'
 const line=e=>'<div class="frItem"><b>'+frDia(e.d)+' · '+esc(e.tipo)+'</b><div>'+esc(e.tipo==='IATF'?[e.touro||'Touro a confirmar',e.tecnico,e.ficha?'DG da ficha · '+e.dg:''].filter(Boolean).join(' · '):[e.dg,e.natural?'Monta natural':e.unknown?'Origem desconhecida':'',e.values?.[gestKeys[0]]?[e.values[gestKeys[0]],e.values[gestKeys[1]]].join(' '):'',e.values?.[gestKeys[3]],e.protocolo,e.reason,e.tipo==='DG'&&destinoDe(e.values)&&'Destino · '+destinoDe(e.values),(e.crias||[]).map(criaTexto).filter(Boolean).join(' + '),e.parto].filter(Boolean).join(' · '))+'</div></div>'
 const history=(title,events)=>'<details><summary>'+title+' · '+events.length+'</summary>'+ (events.map(line).join('')||'<p>Sem registros disponíveis.</p>')+'</details>'
 return '<section class="fr reproSnapshot"><small class="gold">REPRODUÇÃO</small><div class="frState">'+esc(state.status+(positive&&m.origem?' · '+m.origem.toLowerCase():''))+'</div><div class="grid">'+fact('Última IA',date(lastIA))+fact('Touro da última IA',lastIA?.touro||'—')+fact('Último DG',date(lastDG))+fact('Resultado DG',lastDG?.dg||lastIA?.dg||'—')+fact(positive?'Idade gestacional':'Dias',positive&&m.dias==null?'Não informada':dia)+fact('Parto previsto',positive&&m.previsao?frDia(m.previsao):positive?'Sem previsão':'—')+'</div>'+
 (rumo?fact('Destino · '+frDia(rumo.d),destinoTexto(rumo)):'')+(state.divergent?'<p class="gold">Há cobertura posterior à prenhez sem retificação. Avalie o histórico.</p>':'')+(m.estimada?fact('Concepção estimada',frDia(m.concepcao)):'')+(m.origem==='Monta natural'?fact('Reprodutor natural',m.reprodutor||'Não informado'):'')+(m.fim?fact('Último '+m.fim.tipo,date(m.fim)):'')+
 (mostrarCrias?criasDaMatriz(r,m.eventos,hoje):'')+
 [...m.avisos].map(a=>'<p class="gold">'+esc(a)+'</p>').join('')+
 '<details><summary>Histórico reprodutivo · '+m.eventos.length+'</summary>'+history('Inseminações',m.eventos.filter(e=>e.tipo==='IATF'))+history('Partos',m.eventos.filter(e=>e.tipo==='Parto'))+history('Demais eventos',m.eventos.filter(e=>!['IATF','Parto'].includes(e.tipo)))+'</details></section>'
}
function fichaMatriz(r){
 if(!/^F/.test(key(r[1])))return ''
 return reproSnapshot(r,cycles(),localDay(),/parcial/i.test(historyStatus),rows.filter(c=>c[0]===r[0]&&c[28]&&key(c[28])===key(r[8])).map(c=>c[10]),true)+'<small>'+esc(historyStatus)+'</small>'
}

// Os dados do exame ficam no próprio registro DG (JSON já sincronizado), não em uma IA fictícia.
const gestKeys=['Idade gestacional','Unidade gestacional','Duração gestacional','Reprodutor natural']
function gestEstimate(date,age,unit,duration='290'){
 const d=frStamp(date),n=Number(String(age??'').replace(',','.')),length=Number(duration)
 const days=Math.round(n*(unit==='meses'?30:1)),day=86400000
 if(d==null||!String(age??'').trim()||!['dias','meses'].includes(unit)||!Number.isFinite(n)||n<=0||days<1||!Number.isInteger(length)||length<200||length>400||days>length)return null
 return {conception:d-days*day,due:d+(length-days)*day,days,length,estimated:true}
}
function gestPanel(v={},prefix='gest'){
 return '<section id="'+prefix+'Box" class="panel" hidden><h3>Controle gestacional</h3><div class="grid">'+
 '<label id="'+prefix+'AgeLabel">Idade no diagnóstico<input id="'+prefix+'Age" inputmode="decimal" value="'+esc(v[gestKeys[0]]||'')+'" placeholder="Ex.: 90"></label>'+
 '<label id="'+prefix+'UnitLabel">Unidade<select id="'+prefix+'Unit">'+['dias','meses'].map(x=>option(x,x,v[gestKeys[1]]||'dias')).join('')+'</select></label>'+
 '<label>Gestação de referência (dias)<input id="'+prefix+'Duration" inputmode="numeric" value="'+esc(v[gestKeys[2]]||'290')+'"></label>'+
 '<label id="'+prefix+'BullLabel">Reprodutor, se conhecido<input id="'+prefix+'Bull" value="'+esc(v[gestKeys[3]]||'')+'" autocomplete="off"></label></div><p id="'+prefix+'Preview"></p><label id="'+prefix+'ConfirmLabel" hidden><input type="checkbox" id="'+prefix+'Confirm"> Avaliei a diferença e confirmo que a gestação corresponde a esta IA</label></section>'
}
function gestRead(prefix='gest'){
 return Object.fromEntries(gestKeys.map((k,i)=>[k,String($([prefix+'Age',prefix+'Unit',prefix+'Duration',prefix+'Bull'][i])?.value||'').trim()]))
}
function gestRefresh(date,positive,ref,prefix='gest'){
 const box=$(prefix+'Box');if(!box)return
 const natural=['natural','unknown'].includes(ref)
 box.hidden=!positive||!ref
 if(box.hidden)return
 $(prefix+'AgeLabel').hidden=false;$(prefix+'UnitLabel').hidden=false;$(prefix+'BullLabel').hidden=ref!=='natural'
 $(prefix+'Bull').disabled=ref!=='natural'
 const v=gestRead(prefix),g=gestEstimate(date,v[gestKeys[0]],v[gestKeys[1]],v[gestKeys[2]])
 if(!natural){
  const farm=prefix==='qgest'?quickDraft?.farm:sessions[0]?.farm
  const t=cycles().find(t=>t.envio===ref&&t.farm===farm&&t.ops.includes('IATF')),d=frStamp(t?.date),days=Number(v[gestKeys[2]])
  const dif=g&&d!=null?Math.round((g.conception-d)/864e5):null,c=$(prefix+'Confirm'),sig=[date,ref,v[gestKeys[0]],v[gestKeys[1]],v[gestKeys[2]]].join('|')
  if(c?.dataset&&c.dataset.sig!==sig){c.checked=false;c.dataset.sig=sig}
  if($(prefix+'ConfirmLabel'))$(prefix+'ConfirmLabel').hidden=!dif
  $(prefix+'Preview').textContent=(d!=null&&d<=frStamp(date)&&Number.isInteger(days)&&days>=200&&days<=400?'IA: '+frDia(d)+' · Parto: '+frDia(d+days*86400000):'Confira a IA vinculada e a duração.')+(dif?' · Idade informada indica concepção '+Math.abs(dif)+' dias '+(dif>0?'depois':'antes')+' da IA. Confirme a compatibilidade ou altere a origem.':v[gestKeys[0]]&&!g?' · Confira a idade informada.':'')
  return
 }
 if($(prefix+'ConfirmLabel'))$(prefix+'ConfirmLabel').hidden=true
 $(prefix+'Preview').textContent=g?'Concepção estimada: '+frDia(g.conception)+' · Parto previsto: '+frDia(g.due):v[gestKeys[0]]?'Confira idade e duração informadas.':'Sem data de concepção registrada (idade opcional).'
}
function gestCanSave(date,result,ref,prefix='gest'){
 if(!/^1/.test(result)||!ref)return true
 const v=gestRead(prefix)
 if(!v[gestKeys[0]])return true
 const g=gestEstimate(date,v[gestKeys[0]],v[gestKeys[1]],v[gestKeys[2]])
 if(!g)return false
 if(['natural','unknown'].includes(ref))return true
 const farm=prefix==='qgest'?quickDraft?.farm:sessions[0]?.farm,t=cycles().find(t=>t.envio===ref&&t.farm===farm&&t.ops.includes('IATF')),d=frStamp(t?.date)
 return d!=null&&(g.conception===d||!!$(prefix+'Confirm')?.checked)
}
function gestCapture(values,issues,date,ref,prefix='gest'){
 if(!/^1/.test(values.Resultado)||!ref)return
 const v=gestRead(prefix)
 if(!['natural','unknown'].includes(ref)){
  if(v[gestKeys[0]]){values[gestKeys[0]]=v[gestKeys[0]];values[gestKeys[1]]=v[gestKeys[1]];if($(prefix+'Confirm')?.checked)values['Compatibilidade da idade confirmada']='SIM'}
  const n=Number(v[gestKeys[2]])
  if(v[gestKeys[2]]&&Number.isInteger(n)&&n>=200&&n<=400)values[gestKeys[2]]=String(n)
  else if(v[gestKeys[2]])issues.push('Conferir duração gestacional')
  return
 }
 if(ref==='unknown')v[gestKeys[3]]=''
 Object.assign(values,v)
 if(v[gestKeys[0]]&&!gestEstimate(date,v[gestKeys[0]],v[gestKeys[1]],v[gestKeys[2]]))issues.push('Conferir idade gestacional')
}

// Estado operacional independente da completude de data, origem ou touro.
function reproState(r,pool,hoje,crias=[],summary=null){
 const sex=key(r[1]),m=summary||resumoMatriz(r,pool,hoje,false,crias),at=frStamp(hoje),day=864e5,events=[]
 if(/^(M|MACHO)$/.test(sex))return {status:'Não se aplica',pending:false}
 const add=(d,status,rank,time='',ref='')=>{if(d!=null&&d<=at)events.push({d,status,rank,time,ref})}
 for(const e of m.eventos){
  if(e.tipo==='Retificação reprodutiva')add(e.d,'Vazia',0,e.time,e.ref)
  if(e.tipo==='IATF'){add(e.d,'Aguardando DG',1,e.time,e.ref);if(['Prenha','Vazia'].includes(e.dg))add(e.d,e.dg,2,e.time,e.ref)}
  if(['DG','DG do cadastro'].includes(e.tipo)&&['Prenha','Vazia'].includes(e.dg))add(e.d,e.dg,2,e.time,e.ref)
  if(['Parto','Aborto'].includes(e.tipo))add(e.d,'Vazia',3,e.time)
 }
 const cov=frStamp(r[61]);add(cov,'Aguardando DG',1)
 const cadastro=dgSituacao(r[65]),undated=['Prenha','Vazia'].includes(cadastro)?cadastro:'Sem informação'
 let status=frStamp(r[67])==null?undated:'Sem informação',coverage,divergent=false
 // Data e hora do manejo; retificação e IA na mesma passagem respeitam a ordem.
 for(const e of events.sort((a,b)=>a.d-b.d||String(a.time).localeCompare(String(b.time))||a.rank-b.rank)){
  if(e.status==='Aguardando DG'){
   if(status==='Prenha'){divergent=true;continue}
   coverage=e.d
  }
  if(e.rank===0||e.status==='Vazia')divergent=false
  status=e.status
 }
 return {status,pending:status==='Aguardando DG'&&coverage!=null&&at>=coverage+30*day,coverage,conflict:divergent||m.estado==='A conferir',divergent}
}
const reproReviewIssue='Retificação reprodutiva a revisar',reproReviewKeys=['DG na retificação','Motivo da retificação','Responsável pela retificação','Data da retificação']
const reproReviewReasons=['Novo DG confirmou vazia','Perda gestacional constatada; DG atual vazia','DG anterior incorreto; DG atual vazia']
function validReproReview(v){return !!v&&v[reproReviewKeys[0]]==='Vazia'&&reproReviewReasons.includes(v[reproReviewKeys[1]])&&!!String(v[reproReviewKeys[2]]||'').trim()&&frStamp(v[reproReviewKeys[3]])!=null}
function reproNeedsReview(s,r,pool,crias=[]){return (s.ops.includes('IATF')||(s.ops.includes('D0')||s.ops.includes('Ressinc'))&&!isDiagnosis(s.ops))&&reproState(r,pool,s.date,crias).status==='Prenha'}
function reproReviewPanel(){return '<section class="panel notice gold" role="alert"><b>Atenção: matriz prenha.</b><p>Confirme a identificação e registre o DG atual antes de continuar. Se houve parto, registre o parto primeiro. Não é permitido apenas ignorar a prenhez.</p><label>Retificação<select id="reproReason" onchange="paintOk()"><option value="">Selecione após avaliar</option>'+reproReviewReasons.map(x=>option(x,x)).join('')+'</select></label><label>Responsável<input id="reproTeam" value="'+esc(sessions[0].team||'')+'" oninput="paintOk()"></label><label><input type="checkbox" id="reproConfirmed" onchange="paintOk()"> Confirmo a identificação e o DG atual negativo</label><p>A informação anterior será mantida. A Central receberá uma pendência de revisão.</p></section>'}
function reproReviewReady(){return !!$('reproConfirmed')?.checked&&reproReviewReasons.includes($('reproReason')?.value)&&!!$('reproTeam')?.value.trim()}
function reproReviewData(s){return Object.fromEntries(reproReviewKeys.map((k,i)=>[k,['Vazia',$('reproReason').value,$('reproTeam').value.trim(),s.date][i]]))}
// Indexar uma vez por consulta; não cruzar propriedades nem alterar os registros.
function reproIndex(animals,pool,hoje){
 const history=new Map(),children=new Map(),id=(farm,tag)=>JSON.stringify([farm,key(tag)])
 for(const t of pool){
  const by=new Map()
  for(const z of t.records||[]){const k=key(z.id);if(!by.has(k))by.set(k,[]);by.get(k).push(z)}
  for(const tag of t.duplicadas||[])if(!by.has(key(tag)))by.set(key(tag),[])
  for(const [tag,records] of by){const k=id(t.farm,tag);if(!history.has(k))history.set(k,[]);history.get(k).push({...t,records})}
 }
 for(const r of animals)if(r[28]&&r[10]){const k=id(r[0],r[28]);if(!children.has(k))children.set(k,[]);children.get(k).push(r[10])}
 return new Map(animals.map(r=>{const k=id(r[0],r[8]);return [r,reproState(r,history.get(k)||[],hoje,children.get(k)||[])]}))
}
function reproFilter(state,filter){return !filter||filter==='DG pendente'&&state?.pending||state?.status===filter}
function reproOptions(){return ['Prenha','Vazia','Aguardando DG','DG pendente','Sem informação','Não se aplica']}
function d0ReproBlock(s,r,pool,crias=[]){
 if(!s.ops.includes('D0')||isDiagnosis(s.ops))return false
 return reproState(r,pool,s.date,crias).status==='Prenha'
}
